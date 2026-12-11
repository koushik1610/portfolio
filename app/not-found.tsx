import type { Metadata } from "next";
import { LostPage } from "@/components/LostPage";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return <LostPage />;
}
