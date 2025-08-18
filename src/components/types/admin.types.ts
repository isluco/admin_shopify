// types/admin.types.ts

export type ViewType = 'home' | 'orders' | 'api-keys';

export interface NotificationMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
  timestamp: number;
}

export interface Product {
  name: string;
  variant: string;
  sku: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderId: string;
  date: string;
  customer: string;
  channel: string;
  total: number;
  paymentStatus: 'paid' | 'pending' | 'refunded';
  fulfillmentStatus: 'fulfilled' | 'unfulfilled' | 'partial';
  items: number;
  deliveryMethod: string;
  tags: string[];
  products: Product[];
}