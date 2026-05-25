import { Header } from "@ecommerce-platform/design-system/components/header";

import { fallbackNavigation, useHeaderNavigation } from "../hooks";

export function StorefrontHeader() {
  const navigation = useHeaderNavigation();
  const links = navigation.isPending ? [] : navigation.data ?? fallbackNavigation;

  return (
    <Header
      brand="ECOMMERCE"
      navigation={links}
      searchLoading={navigation.isPending}
      onSearch={(query) => {
        const value = query.trim();
        if (value) window.location.assign(`/category/all?q=${encodeURIComponent(value)}`);
      }}
      searchPlaceholder="Search products"
    />
  );
}
