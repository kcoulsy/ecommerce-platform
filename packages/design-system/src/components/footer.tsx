import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../primitives/button";
import { Input } from "../primitives/input";

export interface FooterLinkGroup {
  title: string;
  links: Array<{ name: string; href: string }>;
}

export interface FooterProps {
  brand?: string;
  description?: string;
  linkGroups?: FooterLinkGroup[];
  newsletterStatus?: "idle" | "loading" | "success" | "error";
  newsletterMessage?: string | null;
  onNewsletterSubmit?: (email: string) => Promise<void> | void;
}

const defaultLinkGroups: FooterLinkGroup[] = [
  {
    title: "Shop",
    links: [
      { name: "All Products", href: "/category/all" },
      { name: "Furniture", href: "/category/furniture" },
      { name: "Lighting", href: "/category/lighting" },
      { name: "Textiles", href: "/category/textiles" },
      { name: "Decor", href: "/category/decor" },
    ],
  },
  {
    title: "Support",
    links: [
      { name: "Contact Us", href: "/contact" },
      { name: "FAQs", href: "/faqs" },
      { name: "Shipping", href: "/shipping" },
      { name: "Returns", href: "/returns" },
    ],
  },
  {
    title: "Company",
    links: [
      { name: "About", href: "/about" },
      { name: "Careers", href: "/careers" },
      { name: "Press", href: "/press" },
    ],
  },
];

export function Footer({
  brand = "MAISON",
  description = "Thoughtfully curated home goods and lifestyle products. Quality craftsmanship meets modern aesthetics.",
  linkGroups = defaultLinkGroups,
  newsletterStatus = "idle",
  newsletterMessage = null,
  onNewsletterSubmit,
}: FooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const isNewsletterLoading = newsletterStatus === "loading";

  useEffect(() => {
    if (newsletterStatus === "success") {
      setNewsletterEmail("");
    }
  }, [newsletterStatus]);

  async function handleNewsletterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!onNewsletterSubmit || isNewsletterLoading) {
      return;
    }

    await onNewsletterSubmit(newsletterEmail);
  }

  return (
    <footer className="border-t border-border bg-secondary/50">
      <div className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <a href="/" className="inline-block">
              <span className="text-2xl tracking-tight">{brand}</span>
            </a>
            <p className="mt-4 max-w-sm text-muted-foreground">{description}</p>
            <div className="mt-6">
              <p className="mb-2 text-sm font-medium">Subscribe to our newsletter</p>
              <form className="flex flex-col gap-2 sm:flex-row" onSubmit={handleNewsletterSubmit}>
                <Input
                  type="email"
                  placeholder="Enter your email"
                  className="max-w-xs"
                  value={newsletterEmail}
                  disabled={isNewsletterLoading}
                  onChange={(event) => setNewsletterEmail(event.target.value)}
                  required
                />
                <Button type="submit" disabled={isNewsletterLoading || !onNewsletterSubmit}>
                  {isNewsletterLoading ? "Subscribing..." : "Subscribe"}
                </Button>
              </form>
              {newsletterMessage && (
                <p
                  className={
                    newsletterStatus === "error"
                      ? "mt-2 text-sm text-destructive"
                      : "mt-2 text-sm text-muted-foreground"
                  }
                >
                  {newsletterMessage}
                </p>
              )}
            </div>
          </div>

          {linkGroups.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm font-semibold uppercase tracking-wider">{group.title}</h3>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.name}>
                    <a
                      href={link.href}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} {brand}. All rights reserved.
          </p>
          <div className="flex gap-6">
            <a href="/privacy" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              Privacy Policy
            </a>
            <a href="/terms" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
