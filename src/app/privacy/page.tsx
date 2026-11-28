import type { Metadata } from "next";
import { StaticContentView } from "@/components/shared/StaticContentView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "حریم خصوصی" };

export default function PrivacyPage() {
  return <StaticContentView slug="privacy" fallbackTitle="حریم خصوصی کاربران" />;
}
