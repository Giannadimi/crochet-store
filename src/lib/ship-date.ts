/** The shop's own calendar: hosting servers run on UTC. */
export const SHOP_TIME_ZONE = "Europe/Athens";

const day = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: SHOP_TIME_ZONE });

/** The whole ship-by day still counts as on time. Same rule as order_counts() in migration 0007. */
export const isLate = (shipBy: Date | string) => day(shipBy) < day(new Date());
