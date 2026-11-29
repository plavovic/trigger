import { orm, transaction } from '../db';
import { config } from '../config';
import { ApiError } from '../errors';
import { centsOf, lineTotal, moneyOf } from '../money';
import { orderBody } from '../validation';
export async function createOrder(userId: string, body: unknown) {
  const { idempotencyKey } = orderBody.parse(body);
  return transaction(async tx => {
    const existing = await tx.orm.public.Order.where({ userId, idempotencyKey }).include('items').first();
    if (existing) return existing;
    const cart = await tx.orm.public.Cart.where({ userId }).include('items', (items) => items.include('product')).first();
    if (!cart?.items.length) throw new ApiError(400, 'Cart is empty');
    let subtotal = 0n;
    for (const item of cart.items) {
      if (!item.product.isActive || item.quantity > item.product.stock) throw new ApiError(409, 'A cart product is unavailable');
      subtotal += lineTotal(item.product.price, item.quantity);
    }
    const shippingAmount = centsOf(config.SHIPPING_AMOUNT);
    const total = subtotal + shippingAmount;
    if (total > 999999999999n) throw new ApiError(400, 'Order exceeds maximum total');
    // Pre-payment draft only: no stock is reserved or decremented yet.
    // TODO payment integration: revalidate/reserve stock before starting a payment;
    // expire reservations on cancellation/timeout and finalize them after verified payment.
    const order = await tx.orm.public.Order.create({
      userId, idempotencyKey,
      subtotal: moneyOf(subtotal), shippingAmount: moneyOf(shippingAmount), total: moneyOf(total),
      currency: 'EUR', status: 'AWAITING_PAYMENT', paymentStatus: 'PENDING',
      items: (o) => o.create(cart.items.map(item => ({ productId: item.productId, productName: item.product.name, unitPrice: item.product.price, quantity: item.quantity }))),
    });
    await tx.orm.public.CartItem.where({ cartId: cart.id }).deleteAll();
    await tx.orm.public.Cart.where({ id: cart.id }).update({ updatedAt: new Date() });
    return tx.orm.public.Order.where({ id: order.id }).include('items').first();
  });
}
export const listOrders = (userId: string) => orm.Order.where({ userId }).include('items').orderBy((o) => o.createdAt.desc()).limit(100).all();
export async function readOrder(userId: string, id: string) {
  const order = await orm.Order.where({ id, userId }).include('items').first();
  if (!order) throw new ApiError(404, 'Order not found');
  return order;
}
