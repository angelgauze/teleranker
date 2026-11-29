import { connection } from "next/server";
import { ReportPageContent } from "@/app/_components/report-view";

export const instant = false;

export default async function ReportModalPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return <ReportPageContent id={id} inDialog />;
}
