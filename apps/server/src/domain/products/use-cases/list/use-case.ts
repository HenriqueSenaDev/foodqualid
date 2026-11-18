import { Injectable } from '@nestjs/common';
import { ProductGroup } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureProductCompanyAccess } from '../../access';

export interface ProductListItem {
  id: string;
  name: string;
  group: ProductGroup;
  unitOfMeasure: string;
  observations: string | null;
}

@Injectable()
export class ListProductsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(companyId: string, actor: TokenPayload): Promise<ProductListItem[]> {
    await ensureProductCompanyAccess(this.prisma, companyId, actor);

    return this.prisma.product.findMany({
      where: {
        companyId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        group: true,
        unitOfMeasure: true,
        observations: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }
}
