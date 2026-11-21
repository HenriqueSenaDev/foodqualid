import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../src/common/database/prisma.service';
import { CreateProductDto } from '../src/domain/products/use-cases/create/dto';
import { UpdateProductUseCase } from '../src/domain/products/use-cases/update/use-case';
import { INVALID_UNIT_OF_MEASURE_MESSAGE } from '../src/domain/products/units';

const companyId = 'company-id';
const productId = 'product-id';
const actor = { sub: 'employee-id', role: UserRole.EMPLOYEE } as never;

async function messages(dto: object) {
  return (await validate(dto)).flatMap((error) => Object.values(error.constraints ?? {}));
}

function createDto(unitOfMeasure: string) {
  return plainToInstance(CreateProductDto, { name: 'Requeijão', group: 'DAIRY', unitOfMeasure });
}

function prismaWithProduct(unitOfMeasure: string) {
  return {
    company: { findFirst: jest.fn().mockResolvedValue({ id: companyId, name: 'Cozinha' }) },
    product: {
      findFirst: jest.fn().mockResolvedValue({ id: productId, unitOfMeasure }),
      update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: productId, ...data })),
    },
  };
}

describe('unidade de medida do produto', () => {
  it('aceita no cadastro apenas kg, g e L', async () => {
    for (const unit of ['kg', 'g', 'L']) {
      expect(await messages(createDto(unit))).toEqual([]);
    }
    for (const unit of ['unidade', 'KG', 'l', '']) {
      expect(await messages(createDto(unit))).toEqual([INVALID_UNIT_OF_MEASURE_MESSAGE]);
    }
  });

  it('troca a unidade de um produto existente por uma opção válida', async () => {
    const prisma = prismaWithProduct('unidade');
    const useCase = new UpdateProductUseCase(prisma as unknown as PrismaService);

    await useCase.execute(companyId, productId, { unitOfMeasure: 'g' }, actor);

    expect(prisma.product.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { unitOfMeasure: 'g' } }),
    );
  });

  it('mantém a unidade antiga de um produto ao editar os outros campos', async () => {
    const prisma = prismaWithProduct('unidade');
    const useCase = new UpdateProductUseCase(prisma as unknown as PrismaService);

    await useCase.execute(
      companyId,
      productId,
      { name: 'Requeijão cremoso', unitOfMeasure: 'unidade' },
      actor,
    );

    expect(prisma.product.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { name: 'Requeijão cremoso', unitOfMeasure: 'unidade' } }),
    );
  });

  it('recusa trocar a unidade por um valor fora das opções', async () => {
    const prisma = prismaWithProduct('kg');
    const useCase = new UpdateProductUseCase(prisma as unknown as PrismaService);

    await expect(
      useCase.execute(companyId, productId, { unitOfMeasure: 'caixa' }, actor),
    ).rejects.toThrow(new BadRequestException(INVALID_UNIT_OF_MEASURE_MESSAGE));
    expect(prisma.product.update).not.toHaveBeenCalled();
  });
});
