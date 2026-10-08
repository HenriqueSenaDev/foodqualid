import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../../common/database/prisma.service';
import { generateTemporaryPassword } from '../../../../shared/auth/temporary-password';
import { MailerService } from '../../../../shared/mailer/service';
import { platformInviteTemplate } from '../../../../shared/mailer/templates/platform-invite';
import { CreateCompanyDto } from './dto';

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

    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);

    const company = await this.prisma.$transaction(async (tx) => {
      const owner = await tx.user.create({
        data: {
          fullName: dto.ownerName,
          email: dto.ownerEmail,
          password: passwordHash,
          role: UserRole.OWNER,
        },
      });

      return tx.company.create({
        data: {
          name: dto.name,
          cnpj: dto.cnpj,
          address: dto.address ?? null,
          consultantId,
          ownerId: owner.id,
        },
      });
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
        recipientName: dto.ownerName,
        recipientEmail: dto.ownerEmail,
        temporaryPassword,
        companyName,
        role: UserRole.OWNER,
      });

      await this.mailer.sendMail({ to: dto.ownerEmail, subject, html });
    } catch (error) {
      this.logger.error(
        `Failed to send the platform invite to ${dto.ownerEmail}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
