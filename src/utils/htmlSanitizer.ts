import DOMPurify from "dompurify";

// Configure DOMPurify for email template sanitization
export const sanitizeEmailHTML = (html: string): string => {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "div",
      "p",
      "span",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "strong",
      "em",
      "b",
      "i",
      "u",
      "br",
      "hr",
      "table",
      "tr",
      "td",
      "th",
      "thead",
      "tbody",
      "ul",
      "ol",
      "li",
      "a",
      "img",
    ],
    ALLOWED_ATTR: [
      "style",
      "class",
      "href",
      "src",
      "alt",
      "width",
      "height",
      "align",
      "border",
      "cellpadding",
      "cellspacing",
    ],
    ALLOWED_URI_REGEXP:
      /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|cid|xmpp):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i,
    ADD_TAGS: ["style"],
    ADD_ATTR: ["target"],
    FORBID_TAGS: ["script", "object", "embed", "form", "input", "button"],
    FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover"],
  });
};

// Sanitize user input for template content
export const sanitizeTemplateInput = (input: string): string => {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ["b", "i", "u", "strong", "em", "br", "p"],
    ALLOWED_ATTR: [],
    STRIP_COMMENTS: true,
  });
};

// Sanitize wiki post content for safe rendering
export const sanitizeWikiContent = (html: string): string => {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "em",
      "u",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "ul",
      "ol",
      "li",
      "a",
      "img",
      "blockquote",
      "code",
      "pre",
    ],
    ALLOWED_ATTR: ["href", "src", "alt", "title", "class"],
    ALLOWED_URI_REGEXP:
      /^(?:(?:(?:f|ht)tps?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i,
    FORBID_TAGS: [
      "script",
      "object",
      "embed",
      "form",
      "input",
      "button",
      "iframe",
    ],
    FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover", "onfocus"],
  });
};
