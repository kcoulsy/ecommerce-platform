import DOMPurify from "dompurify";

const DESCRIPTION_ALLOWED_TAGS = ["p", "br", "strong", "em", "ul", "ol", "li", "a"];
const DESCRIPTION_ALLOWED_ATTR = ["href", "target", "rel"];

export function sanitizeProductDescription(html: string) {
  const trimmed = html.trim();
  if (!trimmed) return "";

  if (typeof window === "undefined") {
    return trimmed;
  }

  return DOMPurify.sanitize(trimmed, {
    ALLOWED_TAGS: DESCRIPTION_ALLOWED_TAGS,
    ALLOWED_ATTR: DESCRIPTION_ALLOWED_ATTR,
  });
}
