import { orm, transaction } from '../db';
import { ApiError } from '../errors';
import { lineTotal, moneyOf } from '../money';
import { addItemBody, changeItemBody } from '../validation';
export async function readCart(userId: string) {
  let cart = await orm.Cart.where({ userId }).first();
  if (!cart) cart = await orm.Cart.create({ userId });
  const items = await orm.CartItem.where({ cartId: cart.id }).include('product').orderBy((i) => i.createdAt.asc()).all();
  const subtotal = items.reduce((sum, item) => sum + lineTotal(item.product.price, item.quantity), 0n);
  return { ...cart, items, subtotal: moneyOf(subtotal), currency: 'EUR' };
}
export async function addItem(userId: string, body: unknown) {
  const data = addItemBody.parse(body);
  return transaction(async tx => {
    const product = await tx.orm.public.Product.where({ id: data.productId }).first();
    if (!product?.isActive) throw new ApiError(404, 'Product unavailable');
    let cart = await tx.orm.public.Cart.where({ userId }).first();
    if (!cart) cart = await tx.orm.public.Cart.create({ userId });
    else await tx.orm.public.Cart.where({ id: cart.id }).update({ updatedAt: new Date() });
    const existing = await tx.orm.public.CartItem.where({ cartId: cart.id, productId: product.id }).first();
    const quantity = (existing?.quantity ?? 0) + data.quantity;
    if (quantity > 99 || quantity > product.stock) throw new ApiError(409, 'Requested quantity unavailable');
    if (existing) {
      await tx.orm.public.CartItem.where({ id: existing.id }).update({ quantity });
      return tx.orm.public.CartItem.first({ id: existing.id });
    }
    return tx.orm.public.CartItem.create({ cartId: cart.id, productId: product.id, quantity });
  });
}
export async function changeItem(userId: string, id: string, body?: unknown) {
  const data = body === undefined ? undefined : changeItemBody.parse(body);
  return transaction(async tx => {
    const item = await tx.orm.public.CartItem.where({ id }).include('product').first();
    if (!item) throw new ApiError(404, 'Cart item not found');
    const cart = await tx.orm.public.Cart.first({ id: item.cartId });
    if (!cart || cart.userId !== userId) throw new ApiError(404, 'Cart item not found');
    await tx.orm.public.Cart.where({ id: item.cartId }).update({ updatedAt: new Date() });
    if (!data) {
      await tx.orm.public.CartItem.where({ id }).delete();
      return;
    }
    if (!item.product.isActive || data.quantity > item.product.stock) throw new ApiError(409, 'Requested quantity unavailable');
    await tx.orm.public.CartItem.where({ id }).update({ quantity: data.quantity });
    return tx.orm.public.CartItem.first({ id });
  });
}
