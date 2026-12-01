export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — Gesit Digital Studio` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — Gesit Digital Studio` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  };
}
