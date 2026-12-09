import "server-only";
import sanitizeHtml from "sanitize-html";

/** Clean catalogue / CMS HTML before rendering with dangerouslySetInnerHTML.
 *  Server-only so the library never ships to the browser. */
export function sanitize(html: string | null | undefined): string {
  if (!html) return "";
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "a", "table", "thead", "tbody", "tr", "th", "td", "span", "img", "hr"],
    allowedAttributes: { a: ["href", "title", "rel", "target"], img: ["src", "alt", "width", "height"], td: ["colspan", "rowspan"], th: ["colspan", "rowspan"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "nofollow noopener", target: "_blank" }),
      h1: "h2",
    },
  }).replace(/<p>(\s|<br\s*\/?>|&nbsp;)*<\/p>/g, "");
}
