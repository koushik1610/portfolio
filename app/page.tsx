import type { Metadata } from "next";
import Hero from "@/components/Hero";
import { SITE_DESCRIPTION } from "@/lib/stats";
import { pageMeta } from "@/lib/meta";

export const metadata: Metadata = pageMeta({
  title: "Koushik Kotamraju, Principal Security Engineer",
  description: SITE_DESCRIPTION,
  path: "/",
});

/* Each theme owns its whole page, nav and footer included, so the route
   composes nothing else. */
export default function Home() {
  return <Hero />;
}
