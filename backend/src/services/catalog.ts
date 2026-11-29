import { ApiError } from '../errors';
import { orm, transaction } from '../db';
import { categoryBody, productBody, productQuery } from '../validation';
export const catalog = {
  async products(query: unknown) {
    const { slug, categoryId, page, limit } = productQuery.parse(query);
    let products = orm.Product.where({ isActive: true });
    if (slug !== undefined) products = products.where({ slug });
    if (categoryId !== undefined) products = products.where({ categoryId });
    return products
      .orderBy([(m) => m.createdAt.asc(), (m) => m.id.asc()])
      .offset((page - 1) * limit)
      .limit(limit)
      .all();
  },
  async product(id: string) {
    const product = await orm.Product.where({ id, isActive: true }).first();
    if (!product) throw new ApiError(404, 'Product not found');
    return product;
  },
  async createProduct(body: unknown) {
    return orm.Product.create(productBody.parse(body));
  },
  async updateProduct(id: string, body: unknown) {
    const data = productBody.partial().parse(body);
    const existing = await orm.Product.where({ id }).first();
    if (!existing) throw new ApiError(404, 'Product not found');
    await orm.Product.where({ id }).update(data);
    return orm.Product.first({ id });
  },
  // Keep records used by carts/orders; inactive products cannot be ordered.
  async deleteProduct(id: string) {
    const existing = await orm.Product.where({ id }).first();
    if (!existing) throw new ApiError(404, 'Product not found');
    await orm.Product.where({ id }).update({ isActive: false });
  },
  categories: () => orm.Category.orderBy((m) => m.name.asc()).limit(1000).all(),
  async category(id: string) {
    const result = await orm.Category.first({ id });
    if (!result) throw new ApiError(404, 'Category not found');
    return result;
  },
  async createCategory(body: unknown) {
    return orm.Category.create(categoryBody.parse(body));
  },
  async updateCategory(id: string, body: unknown) {
    const data = categoryBody.partial().parse(body);
    const existing = await orm.Category.where({ id }).first();
    if (!existing) throw new ApiError(404, 'Category not found');
    await orm.Category.where({ id }).update(data);
    return orm.Category.first({ id });
  },
  deleteCategory: (id: string) => transaction(async tx => {
    const { total } = await tx.orm.public.Product.where({ categoryId: id }).aggregate(a => ({ total: a.count() }));
    if (total) throw new ApiError(409, 'Category still contains products');
    return tx.orm.public.Category.where({ id }).delete();
  }),
};
