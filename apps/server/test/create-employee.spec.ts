import 'reflect-metadata';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateEmployeeController } from '../src/domain/employees/create/controller';
import { CreateEmployeeDto } from '../src/domain/employees/create/dto';
import { CreateEmployeeUseCase } from '../src/domain/employees/create/use-case';
import { PrismaService } from '../src/common/database/prisma.service';
import { MailerService } from '../src/shared/mailer/service';

const company = { id: 'company-id', name: 'Cozinha Central' };
const employee = {
  id: 'employee-id',
  fullName: 'Ana Júlia',
  email: 'ana@empresa.com',
  jobTitle: 'Cozinheiro',
  companyId: company.id,
  createdAt: new Date(),
};

function setup() {
  const prisma = {
    company: { findFirst: jest.fn().mockResolvedValue(company) },
    user: {
      findUnique: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue(employee),
    },
  };
  const mailer = { sendMail: jest.fn().mockResolvedValue(undefined) };
  const useCase = new CreateEmployeeUseCase(
    prisma as unknown as PrismaService,
    mailer as unknown as MailerService,
  );
  return { prisma, mailer, useCase };
}

describe('E6.1 cadastro de funcionário', () => {
  it('normaliza os dados e rejeita nome ou e-mail inválidos', async () => {
    const valid = plainToInstance(CreateEmployeeDto, {
      name: ' Ana Júlia ',
      email: ' ANA@EMPRESA.COM ',
      jobTitle: ' Cozinheiro ',
    });
    expect(await validate(valid)).toHaveLength(0);
    expect(valid).toEqual({
      name: 'Ana Júlia',
      email: 'ana@empresa.com',
      jobTitle: 'Cozinheiro',
    });

    const invalid = plainToInstance(CreateEmployeeDto, {
      name: ' ',
      email: 'invalido',
    });
    expect(await validate(invalid)).toHaveLength(3);
  });

  it('permite apenas proprietário no endpoint', () => {
    const { useCase } = setup();
    const controller = new CreateEmployeeController(useCase);
    expect(() =>
      controller.handle(
        { name: 'Ana Júlia', email: 'ana@empresa.com', jobTitle: 'Cozinheiro' },
        {
          user: { sub: 'consultant-id', role: UserRole.CONSULTANT },
        } as never,
      ),
    ).toThrow(ForbiddenException);
  });

  it('impede cadastro sem empresa ativa', async () => {
    const { prisma, mailer, useCase } = setup();
    prisma.company.findFirst.mockResolvedValueOnce(null);
    await expect(
      useCase.execute(
        { name: 'Ana Júlia', email: 'ana@empresa.com', jobTitle: 'Cozinheiro' },
        'owner-id',
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.user.create).not.toHaveBeenCalled();
    expect(mailer.sendMail).not.toHaveBeenCalled();
  });

  it('impede e-mail já cadastrado no sistema', async () => {
    const { prisma, mailer, useCase } = setup();
    prisma.user.findUnique.mockResolvedValueOnce(employee);
    await expect(
      useCase.execute(
        { name: 'Ana Júlia', email: 'ana@empresa.com', jobTitle: 'Cozinheiro' },
        'owner-id',
      ),
    ).rejects.toThrow(ConflictException);
    expect(prisma.user.create).not.toHaveBeenCalled();
    expect(mailer.sendMail).not.toHaveBeenCalled();
  });

  it('vincula o funcionário à empresa e envia acesso por e-mail', async () => {
    const { prisma, mailer, useCase } = setup();
    const result = await useCase.execute(
      { name: 'Ana Júlia', email: 'ana@empresa.com', jobTitle: 'Cozinheiro' },
      'owner-id',
    );

    expect(prisma.company.findFirst).toHaveBeenCalledWith({
      where: {
        ownerId: 'owner-id',
        deletedAt: null,
        owner: { deletedAt: null },
      },
      select: { id: true, name: true },
    });
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        role: UserRole.EMPLOYEE,
        companyId: company.id,
        email: employee.email,
        jobTitle: 'Cozinheiro',
        password: expect.any(String),
      }),
    });
    const passwordHash = prisma.user.create.mock.calls[0][0].data
      .password as string;
    const html = mailer.sendMail.mock.calls[0][0].html as string;
    const temporaryPassword = /Senha tempor(?:á|&aacute;)ria:<\/strong> ([^<]+)/
      .exec(html)?.[1]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();
    expect(temporaryPassword).toBeDefined();
    expect(await bcrypt.compare(temporaryPassword!, passwordHash)).toBe(true);
    expect(mailer.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: employee.email }),
    );
    expect(result).not.toHaveProperty('password');
  });
});
