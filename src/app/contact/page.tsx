import type { Metadata } from "next";
import { StaticContentView } from "@/components/shared/StaticContentView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تماس با ما" };

export default function ContactPage() {
  return <StaticContentView slug="contact" fallbackTitle="تماس با فروشگاه بوژان" />;
}
