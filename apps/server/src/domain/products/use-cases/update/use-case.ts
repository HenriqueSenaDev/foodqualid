import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ProductGroup, Prisma } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureProductCompanyAccess } from '../../access';
import { INVALID_UNIT_OF_MEASURE_MESSAGE, isProductUnitOfMeasure } from '../../units';
import { UpdateProductDto } from './dto';

export type UpdatedProduct = {
  id: string;
  name: string;
  group: ProductGroup;
  unitOfMeasure: string;
  observations: string | null;
  companyId: string;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class UpdateProductUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    productId: string,
    dto: UpdateProductDto,
    actor: TokenPayload,
  ): Promise<UpdatedProduct> {
    await ensureProductCompanyAccess(this.prisma, companyId, actor);

    const current = await this.prisma.product.findFirst({
      where: { id: productId, companyId, deletedAt: null },
    });

    if (!current) {
      throw new NotFoundException('Produto não encontrado');
    }

    const data: Prisma.ProductUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.group !== undefined) data.group = dto.group;
    if (dto.unitOfMeasure !== undefined) {
      const unitOfMeasure = dto.unitOfMeasure.trim();
      const keepsCurrentUnit = unitOfMeasure === current.unitOfMeasure;
      if (!isProductUnitOfMeasure(unitOfMeasure) && !keepsCurrentUnit) {
        throw new BadRequestException(INVALID_UNIT_OF_MEASURE_MESSAGE);
      }
      data.unitOfMeasure = unitOfMeasure;
    }
    if (dto.observations !== undefined) {
      data.observations = dto.observations?.trim() || null;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Informe ao menos um campo para atualizar');
    }

    return this.prisma.product.update({
      where: { id: current.id },
      data,
      select: {
        id: true,
        name: true,
        group: true,
        unitOfMeasure: true,
        observations: true,
        companyId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
