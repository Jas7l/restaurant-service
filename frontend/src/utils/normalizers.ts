/**
 * Утилиты для нормализации данных из API
 * Преобразует строки в числа и приводит данные к правильным типам
 */

export function toNumber(value: any): number {
  if (value === null || value === undefined || value === '') {
    return 0;
  }
  const num = Number(value);
  return isNaN(num) ? 0 : num;
}

export function formatPrice(price: any): string {
  return `$${toNumber(price).toFixed(2)}`;
}

export function normalizeDish(dish: any) {
  return {
    ...dish,
    id: toNumber(dish.id),
    price: toNumber(dish.price),
    is_available: Boolean(dish.is_available),
  };
}

export function normalizeProduct(product: any) {
  return {
    ...product,
    id: toNumber(product.id),
    quantity: toNumber(product.quantity),
    min_stock: toNumber(product.min_stock),
    price: toNumber(product.price),
  };
}

export function normalizeOrder(order: any) {
  return {
    ...order,
    id: toNumber(order.id),
    table_id: toNumber(order.table_id),
    waiter_id: toNumber(order.waiter_id),
    total_amount: toNumber(order.total_amount),
    items: Array.isArray(order.items)
      ? order.items.map((item: any) => ({
          ...item,
          id: toNumber(item.id),
          order_id: toNumber(item.order_id),
          dish_id: toNumber(item.dish_id),
          quantity: toNumber(item.quantity),
          price_at_order: toNumber(item.price_at_order),
        }))
      : [],
  };
}

export function normalizeOrderItem(item: any) {
  return {
    ...item,
    id: toNumber(item.id),
    order_id: toNumber(item.order_id),
    dish_id: toNumber(item.dish_id),
    quantity: toNumber(item.quantity),
    price_at_order: toNumber(item.price_at_order),
  };
}

export function normalizeEmployee(employee: any) {
  return {
    ...employee,
    id: toNumber(employee.id),
  };
}

export function normalizeTable(table: any) {
  return {
    ...table,
    id: toNumber(table.id),
    table_number: toNumber(table.table_number),
    seats: toNumber(table.seats),
  };
}

export function normalizePayment(payment: any) {
  return {
    ...payment,
    id: toNumber(payment.id),
    order_id: toNumber(payment.order_id),
    amount: toNumber(payment.amount),
  };
}

export function normalizeStockMovement(movement: any) {
  return {
    ...movement,
    id: toNumber(movement.id),
    product_id: toNumber(movement.product_id),
    quantity: toNumber(movement.quantity),
    price: toNumber(movement.price),
  };
}

export function normalizeRecipe(recipe: any) {
  return {
    ...recipe,
    id: toNumber(recipe.id),
    dish_id: toNumber(recipe.dish_id),
    product_id: toNumber(recipe.product_id),
    quantity: toNumber(recipe.quantity),
  };
}
