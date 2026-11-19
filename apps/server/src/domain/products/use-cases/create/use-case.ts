import { Injectable } from '@nestjs/common';
import { ProductGroup } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureProductCompanyAccess } from '../../access';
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
    actor: TokenPayload,
  ): Promise<CreateProductResponse> {
    await ensureProductCompanyAccess(this.prisma, companyId, actor);

    const product = await this.prisma.product.create({
      data: {
        name: dto.name.trim(),
        group: dto.group,
        unitOfMeasure: dto.unitOfMeasure.trim(),
        observations: dto.observations?.trim() || null,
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
