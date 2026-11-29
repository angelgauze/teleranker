import type { Metadata } from "next";
import { connection } from "next/server";
import { ReportPageContent } from "@/app/_components/report-view";

export const instant = false;
export const metadata: Metadata = { title: "Report a promo" };

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return <ReportPageContent id={id} inDialog={false} />;
}
