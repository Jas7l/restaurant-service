export interface Table {
  id: number;
  table_number: number;
  seats: number;
  status: 'free' | 'occupied';
  is_active: boolean;
}

export interface Employee {
  id: number;
  name: string;
  role: 'waiter' | 'chef' | 'admin';
  phone?: string;
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  unit: string;
  quantity: number;
  min_stock: number;
  price: number;
  created_at: string;
}

export interface Dish {
  id: number;
  name: string;
  category?: string;
  price: number;
  is_available: boolean;
  description?: string;
  created_at: string;
}

export interface Recipe {
  id: number;
  dish_id: number;
  product_id: number;
  quantity: number;
}

export interface Order {
  id: number;
  table_id: number;
  waiter_id: number;
  order_time: string;
  status: 'open' | 'preparing' | 'ready' | 'closed';
  total_amount: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  dish_id: number;
  quantity: number;
  price_at_order: number;
}

export interface Payment {
  id: number;
  order_id: number;
  amount: number;
  payment_method: 'cash' | 'card' | 'qr';
  payment_time: string;
}

export interface StockMovement {
  id: number;
  product_id: number;
  quantity: number;
  price: number;
  movement_date: string;
}

export interface ActiveOrder extends Order {
  table_number: number;
  waiter_name: string;
  items: OrderItemWithDish[];
}

export interface OrderItemWithDish extends OrderItem {
  dish_name: string;
}

export interface PaymentSummary {
  total_revenue: number;
  total_orders: number;
  average_check: number;
  top_waiter: {
    name: string;
    revenue: number;
  };
}

export interface TopDish {
  name: string;
  sold: number;
  revenue: number;
  percentage: number;
}

export interface WaiterPerformance {
  name: string;
  orders: number;
  revenue: number;
  avg_check: number;
}
