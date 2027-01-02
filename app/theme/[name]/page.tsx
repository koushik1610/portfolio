import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RETIRED_SLUGS, THEME_SLUGS, isThemeSlug, themeBySlug } from "@/lib/themes";
import { IDENTITY } from "@/lib/profile";
import { pageMeta } from "@/lib/meta";
import Hero from "@/components/Hero";

type Params = { params: Promise<{ name: string }> };

const isRetired = (s: string) => (RETIRED_SLUGS as ReadonlyArray<string>).includes(s);

/* /theme/<slug>/ forces one theme (lib/rotation.ts reads the path), so a link
   to a specific theme stays stable. A retired slug still gets a page, which
   sends the visitor home. Next's redirect() would export an empty page that
   only redirects once its JS runs, so this page writes the meta refresh and a
   plain link itself. */
export function generateStaticParams() {
  return [...THEME_SLUGS, ...RETIRED_SLUGS].map((name) => ({ name }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { name } = await params;
  if (isRetired(name)) {
    return { title: "Theme retired", description: "This theme has retired. The home page shows the current one.", robots: { index: false } };
  }
  if (!isThemeSlug(name)) return {};
  /* The same page as home in another theme: its own title and description,
     with the canonical on home so the two do not split ranking. */
  const theme = themeBySlug(name);
  return pageMeta({
    title: `${IDENTITY.name}, security engineer, ${theme.name} theme`,
    description: `The ${theme.name} theme of koushik.io. ${IDENTITY.intro.replace(/\u00a0/g, " ")}`,
    path: `/theme/${name}/`,
    canonical: "/",
  });
}

export default async function ThemePage({ params }: Params) {
  const { name } = await params;
  if (isRetired(name)) {
    return (
      <main style={{ maxWidth: "65ch", margin: "0 auto", padding: "48px 16px" }}>
        <meta httpEquiv="refresh" content="0;url=/" />
        <h1>This theme has retired</h1>
        <p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a plain link works with JS off, which is the point here */}
          <a href="/">Go to the home page</a>.
        </p>
      </main>
    );
  }
  if (!isThemeSlug(name)) notFound();
  return <Hero />;
}
