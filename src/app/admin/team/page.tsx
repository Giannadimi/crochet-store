import type { Metadata } from "next";
import { AdminHeader } from "@/components/AdminHeader";
import { requireStaff } from "@/lib/admin-auth";
import { staffStore } from "@/lib/staff-store";
import { TeamManager } from "./TeamManager";

export const metadata: Metadata = { title: "Studio team" };
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const staff = await requireStaff("team", "/admin/team");
  // Pick the fields by hand: password hashes must never reach the browser.
  const members = (await staffStore().list()).map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role,
    waiting: s.must_change_password,
  }));
  return (
    <div>
      <AdminHeader staff={staff} title="Team" current="team" />
      <TeamManager members={members} me={staff.id} />
    </div>
  );
}
