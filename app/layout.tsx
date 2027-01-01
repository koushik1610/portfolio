import type { Metadata } from "next";
import { fontVariables } from "@/lib/fonts";
import { rotationScript } from "@/lib/rotation";
import { CONTACT, IDENTITY } from "@/lib/profile";
import ThemeApplier from "@/components/ThemeApplier";
/* Token files load statically and are each scoped to their own data-theme, so
   colours resolve the instant the attribute is set, before any theme chunk
   arrives. About 2 KB each. globals.css comes last: its responsive gutter rules
   share the token blocks' specificity and must follow them. */
import "@/components/layouts/orb/tokens.css";
import "@/components/layouts/reveal/tokens.css";
import "@/components/layouts/lab/tokens.css";
import "@/components/layouts/hours/tokens.css";
import "@/components/layouts/card/tokens.css";
import "@/components/layouts/horizon/tokens.css";
import "@/components/layouts/marble/tokens.css";
import "@/components/layouts/datum/tokens.css";
import "@/components/layouts/studio/tokens.css";
import "@/components/layouts/threshold/tokens.css";
import "@/components/layouts/line/tokens.css";
import "./resume/tokens.css";
import "./globals.css";

/* Shared by every route. Each indexed route sets its own title, description,
   canonical and social card through lib/meta.ts. */
export const metadata: Metadata = {
  title: "Koushik Kotamraju, Principal Security Engineer",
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
  url: "https://koushik.io/",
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
