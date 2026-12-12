import type { Metadata } from "next";
import { fontVariables } from "@/lib/fonts";
import { rotationScript } from "@/lib/rotation";
import { CONTACT, IDENTITY } from "@/lib/profile";
import { SITE_DESCRIPTION } from "@/lib/stats";
import ThemeApplier from "@/components/ThemeApplier";
/* Token files load statically and are each scoped to their own data-theme, so
   colours resolve the instant the attribute is set, before any theme chunk
   arrives. About 2 KB each. globals.css comes last: its responsive gutter rules
   share the token blocks' specificity and must follow them. */
import "@/components/layouts/detect/tokens.css";
import "@/components/layouts/nudge/tokens.css";
import "@/components/layouts/board/tokens.css";
import "@/components/layouts/waterline/tokens.css";
import "@/components/layouts/lock/tokens.css";
import "@/components/layouts/unmask/tokens.css";
import "@/components/layouts/line/tokens.css";
import "@/components/layouts/wall/tokens.css";
import "@/components/layouts/orb/tokens.css";
import "@/components/layouts/rack/tokens.css";
import "@/components/layouts/flow/tokens.css";
import "@/components/layouts/reveal/tokens.css";
import "./resume/tokens.css";
import "./globals.css";

const TITLE = "Koushik Kotamraju, Principal Security Engineer";
const DESCRIPTION = SITE_DESCRIPTION;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://koushik.io",
    siteName: "koushik.io",
    locale: "en_US",
    type: "website",
    images: [{ url: "https://koushik.io/og.jpg", width: 1200, height: 630, alt: "Koushik Kotamraju, Principal Security Engineer at Yahoo" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["https://koushik.io/og.jpg"] },
  robots: { index: true, follow: true },
  metadataBase: new URL("https://koushik.io"),
};

/* Who this page is about, for search engines: the words recruiters search. */
const PERSON = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: IDENTITY.name,
  jobTitle: IDENTITY.title,
  worksFor: { "@type": "Organization", name: IDENTITY.employer },
  url: "https://koushik.io",
  image: "https://koushik.io/profile.jpeg",
  sameAs: CONTACT.filter((c) => c.ext).map((c) => c.href),
  knowsAbout: ["Cloud security", "AWS security", "Identity and access management (IAM)", "Detection engineering", "AI agent security", "Threat modeling", "Security architecture review", "Security automation", "Secure by default", "Model Context Protocol (MCP)", "Python", "Terraform"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Sets data-theme before first paint. Generated from lib/rotation.ts so
            it cannot disagree with the React side. suppressHydrationWarning on
            <html> covers the attribute it adds. */}
        <script dangerouslySetInnerHTML={{ __html: rotationScript() }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }} />
      </head>
      <body>
        <ThemeApplier />
        {children}
      </body>
    </html>
  );
}
