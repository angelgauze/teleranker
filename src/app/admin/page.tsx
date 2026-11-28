import { redirect } from "next/navigation";

/** /admin opens the review queue. */
export default function AdminPage() {
  redirect("/admin/reviews");
}
