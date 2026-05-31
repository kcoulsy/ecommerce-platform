import { sanitizeProductDescription } from "@ecommerce-platform/design-system/lib/sanitize-html";

type SanitizedHtmlProps = {
  html: string;
  className?: string;
};

export function SanitizedHtml({ html, className }: SanitizedHtmlProps) {
  const sanitized = sanitizeProductDescription(html);
  if (!sanitized) return null;

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{
        __html: sanitized,
      }}
    />
  );
}
