import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../common/database/prisma.service';
import { generateTemporaryPassword } from '../../../shared/auth/temporary-password';
import { MailerService } from '../../../shared/mailer/service';
import { platformInviteTemplate } from '../../../shared/mailer/templates/platform-invite';
import { CreateEmployeeDto } from './dto';

export interface CreateEmployeeResponse {
  id: string;
  name: string;
  email: string;
  jobTitle: string | null;
  companyId: string;
  createdAt: Date;
}

@Injectable()
export class CreateEmployeeUseCase {
  private readonly logger = new Logger(CreateEmployeeUseCase.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
  ) {}

  async execute(
    dto: CreateEmployeeDto,
    ownerId: string,
  ): Promise<CreateEmployeeResponse> {
    const company = await this.prisma.company.findFirst({
      where: {
        ...(dto.companyId ? { id: dto.companyId } : {}),
        ownerId,
        deletedAt: null,
        owner: { deletedAt: null },
      },
      select: { id: true, name: true },
    });
    if (!company) {
      throw new ForbiddenException('Proprietário sem empresa ativa');
    }

    if (await this.prisma.user.findUnique({ where: { email: dto.email } })) {
      throw new ConflictException('E-mail já cadastrado');
    }

    const temporaryPassword = generateTemporaryPassword();
    let employee;
    try {
      employee = await this.prisma.user.create({
        data: {
          fullName: dto.name,
          jobTitle: dto.jobTitle,
          email: dto.email,
          password: await bcrypt.hash(temporaryPassword, 10),
          role: UserRole.EMPLOYEE,
          companyId: company.id,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('E-mail já cadastrado');
      }
      throw error;
    }

    try {
      const { subject, html } = platformInviteTemplate({
        recipientName: employee.fullName,
        recipientEmail: employee.email,
        companyName: company.name,
        temporaryPassword,
        role: UserRole.EMPLOYEE,
      });
      await this.mailer.sendMail({ to: employee.email, subject, html });
    } catch (error) {
      this.logger.error(
        `Failed to send the employee invite to ${employee.email}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return {
      id: employee.id,
      name: employee.fullName,
      email: employee.email,
      jobTitle: employee.jobTitle,
      companyId: company.id,
      createdAt: employee.createdAt,
    };
  }
}