import type { Metadata } from "next";
import { LostPage } from "@/components/LostPage";

export const metadata: Metadata = {
  title: "Page not found",
  description: "There is no page at this address on koushik.io.",
  robots: { index: false },
};

export default function NotFound() {
  return <LostPage />;
}
