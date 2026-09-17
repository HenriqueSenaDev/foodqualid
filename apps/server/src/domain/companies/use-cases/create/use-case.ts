import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import { PrismaService } from '../../../../prisma/prisma.service';
import { MailerService } from '../../../../shared/mailer/service';
import { platformInviteTemplate } from '../../../../shared/mailer/templates/platform-invite';
import { CreateCompanyDto } from './dto';

const UPPERCASE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE_CHARS = 'abcdefghijklmnopqrstuvwxyz';
const DIGIT_CHARS = '0123456789';
const SPECIAL_CHARS = '!@#$%&*?-_';
const TEMPORARY_PASSWORD_LENGTH = 12;
const BCRYPT_ROUNDS = 10;

export interface CreateCompanyResponse {
  id: string;
  name: string;
  cnpj: string;
  address: string | null;
  ownerId: string;
  createdAt: Date;
}

@Injectable()
export class CreateCompanyUseCase {
  private readonly logger = new Logger(CreateCompanyUseCase.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
  ) {}

  async execute(
    dto: CreateCompanyDto,
    consultantId: string,
  ): Promise<CreateCompanyResponse> {
    const existingCompany = await this.prisma.company.findUnique({
      where: { cnpj: dto.cnpj },
    });
    if (existingCompany) {
      throw new ConflictException('CNPJ já cadastrado');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.ownerEmail },
    });
    if (existingUser) {
      throw new ConflictException('E-mail já cadastrado');
    }

    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);

    const company = await this.prisma.$transaction(async (tx) => {
      const owner = await tx.user.create({
        data: {
          name: dto.ownerName,
          email: dto.ownerEmail,
          password: passwordHash,
          role: Role.PROPRIETARIO,
        },
      });

      const created = await tx.company.create({
        data: {
          name: dto.name,
          cnpj: dto.cnpj,
          address: dto.address ?? null,
          consultantId,
          ownerId: owner.id,
        },
      });

      await tx.user.update({
        where: { id: owner.id },
        data: { companyId: created.id },
      });

      return created;
    });

    await this.sendInvite(dto, company.name, temporaryPassword);

    return {
      id: company.id,
      name: company.name,
      cnpj: company.cnpj,
      address: company.address,
      ownerId: company.ownerId,
      createdAt: company.createdAt,
    };
  }

  private async sendInvite(
    dto: CreateCompanyDto,
    companyName: string,
    temporaryPassword: string,
  ): Promise<void> {
    try {
      const { subject, html } = platformInviteTemplate({
        ownerName: dto.ownerName,
        ownerEmail: dto.ownerEmail,
        temporaryPassword,
        companyName,
      });

      await this.mailer.sendMail({ to: dto.ownerEmail, subject, html });
    } catch (error) {
      this.logger.error(
        `Failed to send the platform invite to ${dto.ownerEmail}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  private generateTemporaryPassword(): string {
    const pools = [
      UPPERCASE_CHARS,
      LOWERCASE_CHARS,
      DIGIT_CHARS,
      SPECIAL_CHARS,
    ];
    const allChars = pools.join('');

    const chars = pools.map((pool) => this.pickChar(pool));
    while (chars.length < TEMPORARY_PASSWORD_LENGTH) {
      chars.push(this.pickChar(allChars));
    }

    for (let i = chars.length - 1; i > 0; i -= 1) {
      const j = randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join('');
  }

  private pickChar(pool: string): string {
    return pool[randomInt(pool.length)];
  }
}
