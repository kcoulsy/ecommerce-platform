import { Footer } from "@ecommerce-platform/design-system/components/footer";

import { useFooterNavigation } from "../hooks";

export function StorefrontFooter() {
  const navigation = useFooterNavigation();
  const linkGroups = navigation.isPending ? [] : navigation.data;

  return <Footer brand="ECOMMERCE" linkGroups={linkGroups} />;
}
