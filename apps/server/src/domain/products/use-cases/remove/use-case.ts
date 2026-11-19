import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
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

    await this.prisma.$transaction(async (tx) => {
      const products = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM products
        WHERE id = ${productId}::uuid AND company_id = ${companyId}::uuid AND deleted_at IS NULL
        FOR UPDATE
      `;

      if (!products.length) {
        throw new NotFoundException('Produto não encontrado');
      }

      const lot = await tx.stockLot.findFirst({
        where: { productId, availableQuantity: { gt: 0 } },
        select: { id: true },
      });
      if (lot) {
        throw new ConflictException('Não é possível excluir o produto enquanto houver lotes com saldo em estoque.');
      }

      await tx.product.update({
        where: { id: productId },
        data: { deletedAt: new Date() },
      });
    });
  }
}
