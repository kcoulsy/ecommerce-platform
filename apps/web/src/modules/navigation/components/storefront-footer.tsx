import { Footer } from "@ecommerce-platform/design-system/components/footer";
import { useState } from "react";

import { useNewsletterSubscribeMutation } from "@/modules/newsletter/hooks";
import { useFooterNavigation } from "../hooks";

export function StorefrontFooter() {
  const navigation = useFooterNavigation();
  const newsletter = useNewsletterSubscribeMutation();
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const linkGroups = navigation.isPending ? [] : navigation.data;

  async function handleNewsletterSubmit(email: string) {
    setStatus("loading");
    setMessage(null);

    try {
      await newsletter.mutateAsync(email);
      setStatus("success");
      setMessage("Thanks for subscribing.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to subscribe right now.");
    }
  }

  return (
    <Footer
      brand="ECOMMERCE"
      linkGroups={linkGroups}
      newsletterStatus={status}
      newsletterMessage={message}
      onNewsletterSubmit={handleNewsletterSubmit}
    />
  );
}
