export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type CustomerPreferences = {
  acceptsMarketingEmail: boolean;
  acceptsMarketingSms: boolean;
  marketingConsentAt: string | null;
  marketingConsentSource: string | null;
};

export type CustomerAddress = {
  id: string;
  customerId: string;
  type: "shipping" | "billing";
  fullName: string;
  company: string | null;
  phone: string | null;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postalCode: string | null;
  countryCode: string;
  isDefaultShipping: boolean;
  isDefaultBilling: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Customer = {
  id: string;
  userId: string;
  user: AuthUser;
  phone: string | null;
  status: "active" | "disabled";
  preferences: CustomerPreferences;
  addresses: CustomerAddress[];
  createdAt: string;
  updatedAt: string;
};

export type CustomerPayload = {
  data: Customer;
};

export type CustomerAddressesPayload = {
  data: CustomerAddress[];
};

export type CustomerAddressPayload = {
  data: CustomerAddress;
};

export type CustomerUpdateInput = {
  phone?: string | null;
  acceptsMarketingEmail?: boolean;
  acceptsMarketingSms?: boolean;
  marketingConsentAt?: string | null;
  marketingConsentSource?: string | null;
};

export type AddressInput = {
  type: "shipping" | "billing";
  fullName: string;
  company?: string | null;
  phone?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  region?: string | null;
  postalCode?: string | null;
  countryCode: string;
  isDefaultShipping: boolean;
  isDefaultBilling: boolean;
};

export type OrderSummary = {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerId: string | null;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  total: number;
  itemCount: number;
  placedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type OrderItem = {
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

export type OrderDetail = OrderSummary & {
  checkoutSessionId: string;
  cartId: string;
  couponCode: string | null;
  shippingAddress: Record<string, unknown> | null;
  billingAddress: Record<string, unknown> | null;
  shippingMethod: Record<string, unknown> | null;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  paymentProvider: string | null;
  paymentIntentId: string | null;
  items: OrderItem[];
  events: Array<{
    id: string;
    orderId: string;
    type: string;
    actorId: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
  }>;
};

export type OrdersPayload = {
  data: OrderSummary[];
  pageInfo: {
    nextCursor: string | null;
    hasNextPage: boolean;
  };
};

export type OrderPayload = {
  data: OrderDetail;
};

export type WishlistSummary = {
  id: string;
  userId: string;
  customerId: string | null;
  name: string;
  visibility: string;
  shareToken: string | null;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
};

export type WishlistItem = {
  id: string;
  wishlistId: string;
  productId: string;
  variantId: string | null;
  note: string | null;
  sortOrder: number;
  product: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    status: string;
  };
  variant: {
    id: string;
    sku: string;
    price: number;
    currency: string;
    active: boolean;
    mediaUrl: string | null;
  } | null;
  media: {
    url: string;
    alt: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type Wishlist = WishlistSummary & {
  items: WishlistItem[];
};

export type WishlistsPayload = {
  data: WishlistSummary[];
  pageInfo: {
    nextCursor: string | null;
    hasNextPage: boolean;
  };
};

export type WishlistPayload = {
  data: Wishlist;
};

export type DownloadEntitlement = {
  id: string;
  accessToken: string;
  orderId: string;
  orderNumber: string;
  orderItemId: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantSku: string;
  assetId: string;
  assetName: string;
  deliveryType: string;
  downloadCount: number;
  maxDownloads: number | null;
  expiresAt: string | null;
  createdAt: string;
};

export type DownloadsPayload = {
  data: DownloadEntitlement[];
};
