import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductGroup } from '@prisma/client';
import { PrismaService } from '../../../../common/database/prisma.service';
import { CreateProductDto } from './dto';

export interface CreateProductResponse {
  id: string;
  name: string;
  group: ProductGroup;
  unitOfMeasure: string;
  observations: string | null;
  companyId: string;
  createdAt: Date;
}

@Injectable()
export class CreateProductUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    dto: CreateProductDto,
  ): Promise<CreateProductResponse> {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, deletedAt: null },
    });
    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        group: dto.group,
        unitOfMeasure: dto.unitOfMeasure,
        observations: dto.observations ?? null,
        companyId,
      },
    });

    return {
      id: product.id,
      name: product.name,
      group: product.group,
      unitOfMeasure: product.unitOfMeasure,
      observations: product.observations,
      companyId: product.companyId,
      createdAt: product.createdAt,
    };
  }
}
