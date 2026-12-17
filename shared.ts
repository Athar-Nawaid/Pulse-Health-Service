import type { report } from "./server/analytics.ts";
export type Dashboard = NonNullable<ReturnType<typeof report>>;
export type Service = Dashboard["services"][number];
export interface Filters {
  from: string;
  to: string;
  search: string;
  service: string;
}
