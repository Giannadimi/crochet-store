import { notFound } from "next/navigation";

/** Unknown addresses: show the shop's own "not found" page, in the right language. */
export default function UnknownPage() {
  notFound();
}
