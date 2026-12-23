import type { Metadata } from "next";

/* Title, description, canonical, Open Graph and Twitter tags for one indexed
   route. Every indexed route builds all of them here, so no route repeats the
   home page's description or social card. */
const OG_IMAGE = {
  url: "https://koushik.io/og.jpg",
  width: 1200,
  height: 630,
  alt: "Koushik Kotamraju, Principal Security Engineer at Yahoo",
};

interface PageMeta {
  title: string;
  description: string;
  /** The route's own path, with the trailing slash the export uses. */
  path: string;
  /** Where search engines should send ranking. Defaults to `path`. */
  canonical?: string;
}

export function pageMeta({ title, description, path, canonical = path }: PageMeta): Metadata {
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      /* The canonical, so a share and a search result name the same URL. */
      url: canonical,
      siteName: "koushik.io",
      locale: "en_US",
      type: "website",
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}
