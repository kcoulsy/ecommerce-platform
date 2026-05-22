import type { Customer, CustomerAddress, CustomerView } from "../types";

export function mapCustomerAddress(address: CustomerAddress) {
  return {
    id: address.id,
    customerId: address.customerId,
    type: address.type,
    fullName: address.fullName,
    company: address.company,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    region: address.region,
    postalCode: address.postalCode,
    countryCode: address.countryCode,
    isDefaultShipping: address.isDefaultShipping,
    isDefaultBilling: address.isDefaultBilling,
    createdAt: address.createdAt.toISOString(),
    updatedAt: address.updatedAt.toISOString(),
  };
}

export function mapCustomerSummary(customer: CustomerView) {
  return {
    id: customer.customer.id,
    userId: customer.customer.userId,
    user: customer.user,
    phone: customer.customer.phone,
    status: customer.customer.status,
    preferences: mapCustomerPreferences(customer.customer),
    createdAt: customer.customer.createdAt.toISOString(),
    updatedAt: customer.customer.updatedAt.toISOString(),
  };
}

export function mapCustomer(customer: CustomerView) {
  return {
    ...mapCustomerSummary(customer),
    addresses: customer.addresses.map(mapCustomerAddress),
  };
}

function mapCustomerPreferences(customer: Customer) {
  return {
    acceptsMarketingEmail: customer.acceptsMarketingEmail,
    acceptsMarketingSms: customer.acceptsMarketingSms,
    marketingConsentAt: customer.marketingConsentAt?.toISOString() ?? null,
    marketingConsentSource: customer.marketingConsentSource,
  };
}
