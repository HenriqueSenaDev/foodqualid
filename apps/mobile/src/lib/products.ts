import { httpClient, toApiError } from './http-client';

export type ProductGroup = 'MEAT' | 'FISH' | 'PASTA' | 'DAIRY' | 'PRODUCE' | 'IN_USE';

export type Product = {
  id: string;
  name: string;
  group: ProductGroup;
  unitOfMeasure: string;
  observations: string | null;
};

export type ProductPayload = {
  name: string;
  group: ProductGroup;
  unitOfMeasure: string;
  observations?: string;
};

export const PRODUCT_GROUPS: { value: ProductGroup; label: string }[] = [
  { value: 'MEAT', label: 'Carnes' },
  { value: 'FISH', label: 'Peixes' },
  { value: 'PASTA', label: 'Massas/Prontos' },
  { value: 'DAIRY', label: 'Laticínios/Frios' },
  { value: 'PRODUCE', label: 'Hortaliças/Legumes/Frutas' },
  { value: 'IN_USE', label: 'Produtos em uso' },
];

export function getProductGroupLabel(group: ProductGroup): string {
  return PRODUCT_GROUPS.find((option) => option.value === group)?.label ?? group;
}

export async function listProducts(companyId: string): Promise<Product[]> {
  try {
    const response = await httpClient.get<Product[]>(`/companies/${companyId}/products`);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar os produtos.');
  }
}

export async function createProduct(
  companyId: string,
  payload: ProductPayload,
): Promise<Product> {
  try {
    const response = await httpClient.post<Product>(`/companies/${companyId}/products`, {
      name: payload.name.trim(),
      group: payload.group,
      unitOfMeasure: payload.unitOfMeasure.trim(),
      ...(payload.observations?.trim()
        ? { observations: payload.observations.trim() }
        : {}),
    });
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível cadastrar o produto.');
  }
}

export async function updateProduct(
  companyId: string,
  productId: string,
  payload: ProductPayload,
): Promise<Product> {
  try {
    const response = await httpClient.patch<Product>(
      `/companies/${companyId}/products/${productId}`,
      {
        name: payload.name.trim(),
        group: payload.group,
        unitOfMeasure: payload.unitOfMeasure.trim(),
        observations: payload.observations?.trim() || null,
      },
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível atualizar o produto.');
  }
}

export async function deleteProduct(companyId: string, productId: string): Promise<void> {
  try {
    await httpClient.delete(`/companies/${companyId}/products/${productId}`);
  } catch (error) {
    throw toApiError(error, 'Não foi possível excluir o produto.');
  }
}
