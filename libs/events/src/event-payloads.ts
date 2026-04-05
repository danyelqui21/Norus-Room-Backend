export interface PasswordResetRequestedEvent {
  email: string;
  name: string;
  token: string;
}

export interface OrderConfirmedEvent {
  orderId: string;
  userId: string;
  userEmail: string;
  userName: string;
  total: number;
  items: OrderEventItem[];
}

export interface OrderCancelledEvent {
  orderId: string;
  items: OrderEventItem[];
}

export interface OrderEventItem {
  productId?: string;
  bundleId?: string;
  quantity: number;
  unitPrice: number;
}
