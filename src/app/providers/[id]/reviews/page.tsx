import type { Metadata } from "next";
import { connection } from "next/server";
import { ProviderReviewsView } from "@/app/_components/provider-reviews-view";

export const instant = false;
export const metadata: Metadata = { title: "Provider reviews" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProviderReviewsPage({ params, searchParams }: Props) {
  await connection();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <ProviderReviewsView id={id} params={query} inDialog={false} />;
}
