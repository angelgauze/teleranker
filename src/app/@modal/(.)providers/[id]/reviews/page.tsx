import { connection } from "next/server";
import { ProviderReviewsView } from "@/app/_components/provider-reviews-view";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProviderReviewsModalPage({ params, searchParams }: Props) {
  await connection();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <ProviderReviewsView id={id} params={query} inDialog />;
}
