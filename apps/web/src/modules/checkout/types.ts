export type CheckoutAddress = {
  name?: string;
  line1?: string;
  line2?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
} | null;

export type CheckoutShippingMethod = {
  id?: string;
  name?: string;
  description?: string;
} | null;

export type CheckoutSessionItem = {
  id: string;
  checkoutSessionId: string;
  cartItemId: string | null;
  variantId: string;
  reservationId: string | null;
  quantity: number;
  unitPrice: number;
  currency: string;
  productName: string;
  productSlug: string;
  variantSku: string;
  variantTitle: string;
  imageUrl: string | null;
  lineTotal: number;
  createdAt: string;
};

export type CheckoutSession = {
  id: string;
  cartId: string;
  userId: string | null;
  status: "created" | "shipping_selected" | "payment_required" | "payment_processing" | "completed" | "expired" | "failed";
  currency: string;
  couponCode: string | null;
  shippingAddress: CheckoutAddress;
  shippingMethod: CheckoutShippingMethod;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  total: number;
  paymentProvider: string | null;
  paymentIntentId: string | null;
  paymentClientSecret: string | null;
  expiresAt: string;
  items: CheckoutSessionItem[];
  createdAt: string;
  updatedAt: string;
};

export type CheckoutSessionPayload = {
  data: CheckoutSession;
};

export type CheckoutOrderItem = {
  id: string;
  orderId: string;
  checkoutSessionItemId: string | null;
  variantId: string;
  reservationId: string | null;
  quantity: number;
  unitPrice: number;
  currency: string;
  productName: string;
  productSlug: string;
  variantSku: string;
  variantTitle: string;
  imageUrl: string | null;
  lineTotal: number;
  quantityFulfilled: number;
  quantityRefunded: number;
  createdAt: string;
};

export type CheckoutOrder = {
  id: string;
  orderNumber: string;
  checkoutSessionId: string;
  cartId: string;
  userId: string | null;
  customerId: string | null;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  couponCode: string | null;
  shippingAddress: Record<string, unknown> | null;
  billingAddress: Record<string, unknown> | null;
  shippingMethod: Record<string, unknown> | null;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  total: number;
  paymentProvider: string | null;
  paymentIntentId: string | null;
  placedAt: string;
  items: CheckoutOrderItem[];
  createdAt: string;
  updatedAt: string;
};

export type CheckoutOrderResult = {
  status: "pending" | "completed" | "failed" | "expired";
  order: CheckoutOrder | null;
};

export type CheckoutOrderResultPayload = {
  data: CheckoutOrderResult;
};
