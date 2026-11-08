import { Injectable, NotFoundException } from '@nestjs/common';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureProductCompanyAccess } from '../../access';

@Injectable()
export class RemoveProductUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    productId: string,
    actor: TokenPayload,
  ): Promise<void> {
    await ensureProductCompanyAccess(this.prisma, companyId, actor);

    const product = await this.prisma.product.findFirst({
      where: { id: productId, companyId, deletedAt: null },
      select: { id: true },
    });

    if (!product) {
      throw new NotFoundException('Produto não encontrado');
    }

    await this.prisma.product.update({
      where: { id: product.id },
      data: { deletedAt: new Date() },
    });
  }
}
