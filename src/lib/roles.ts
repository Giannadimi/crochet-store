/** Studio roles and what each one can open. Safe to import in the browser. */

export type Area = "orders" | "products" | "team";
export type Role = "owner" | "manager" | "orders" | "products";

export const ROLES: Record<Role, { label: string; detail: string; areas: Area[] }> = {
  owner: { label: "Owner", detail: "Everything, including the team", areas: ["orders", "products", "team"] },
  manager: { label: "Manager", detail: "Orders and products", areas: ["orders", "products"] },
  orders: { label: "Orders", detail: "Sees and updates orders only", areas: ["orders"] },
  products: { label: "Products", detail: "Adds and edits products only", areas: ["products"] },
};

export const isRole = (value: unknown): value is Role => typeof value === "string" && Object.hasOwn(ROLES, value);
export const can = (role: Role, area: Area) => ROLES[role].areas.includes(area);
export const homePath = (role: Role) => `/admin/${ROLES[role].areas[0]}`;

export const MIN_PASSWORD = 10;
export const MAX_PASSWORD = 200;
