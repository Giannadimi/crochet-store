import { redirect } from "next/navigation";
import { requireSignedIn } from "@/lib/admin-auth";
import { homePath } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function AdminIndex() {
  redirect(homePath((await requireSignedIn()).role));
}
