import { z } from "zod";
const count = z.number().int().nonnegative();
const schema = z
  .object({
    date: z.iso.date(),
    service: z.string().trim().min(1),
    region: z.string(),
    requests: count,
    errors: count,
    p95_ms: z.number().nullable(),
    cost_usd: z.number().nullable(),
  })
  .refine((x) => x.errors <= x.requests);
export type Row = z.infer<typeof schema>;
export function clean(raw: unknown[]) {
  const quality = {
    duplicates: 0,
    invalid: 0,
    normalized: 0,
    conflicts: 0,
    latency: 0,
    cost: 0,
  };
  const seen = new Set<string>(),
    groups = new Map<string, Row[]>();
  for (const item of raw) {
    const parsed = schema.safeParse(item);
    if (!parsed.success) {
      quality.invalid++;
      continue;
    }
    const row = parsed.data,
      key = JSON.stringify(row);
    if (seen.has(key)) {
      quality.duplicates++;
      continue;
    }
    seen.add(key);
    const id = row.date + row.service.toLowerCase();
    groups.set(id, [...(groups.get(id) ?? []), row]);
    if (row.service !== row.service.toLowerCase()) quality.normalized++;
  }
  const rows: Row[] = [];
  for (const group of groups.values()) {
    const canonical = group.filter(
      (r) => r.service === r.service.toLowerCase(),
    );
    const r =
      group.length === 1
        ? group[0]
        : canonical.length === 1
          ? canonical[0]
          : null;
    quality.conflicts += group.length - Number(!!r);
    if (!r) continue;
    r.service = r.service.toLowerCase();
    if (r.p95_ms === null || r.p95_ms < 0) {
      quality.latency++;
      r.p95_ms = null;
    }
    if (r.cost_usd === null || r.cost_usd < 0) {
      quality.cost++;
      r.cost_usd = null;
    }
    rows.push(r);
  }
  return { rows: rows.sort((a, b) => a.date.localeCompare(b.date)), quality };
}
