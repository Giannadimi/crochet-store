import { notFound } from "next/navigation";

/** Any unknown /admin address: shows the studio's own "not found" page. */
export default function UnknownAdminPage() {
  notFound();
}
