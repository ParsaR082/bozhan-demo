import type { Metadata } from "next";
import { StaticContentView } from "@/components/shared/StaticContentView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "قوانین و مقررات" };

export default function TermsPage() {
  return <StaticContentView slug="terms" fallbackTitle="قوانین و مقررات" />;
}
