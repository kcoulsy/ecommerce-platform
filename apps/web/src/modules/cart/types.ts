export type ApiCartAddress = {
  name?: string;
  line1?: string;
  line2?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
} | null;

export type ApiCartShippingMethod = {
  id?: string;
  name?: string;
  description?: string;
} | null;

export type ApiCartItem = {
  id: string;
  cartId: string;
  variantId: string;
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
  updatedAt: string;
};

export type ApiCart = {
  id: string;
  userId: string | null;
  status: string;
  currency: string;
  couponCode: string | null;
  shippingAddress: ApiCartAddress;
  shippingMethod: ApiCartShippingMethod;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  total: number;
  items: ApiCartItem[];
  createdAt: string;
  updatedAt: string;
};

export type CartPayload = {
  data: ApiCart;
};
