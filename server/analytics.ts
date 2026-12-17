import type { Row, clean } from "./clean.ts";
export function aggregate(rows: Row[], expected: number) {
  const requests = rows.reduce((s, r) => s + r.requests, 0),
    errors = rows.reduce((s, r) => s + r.errors, 0);
  const costs = rows.flatMap((r) =>
    r.cost_usd === null ? [] : [Math.round(r.cost_usd * 100)],
  );
  return {
    requests: rows.length ? requests : null,
    errors: rows.length ? errors : null,
    rate: requests ? (100 * errors) / requests : null,
    cost: costs.length ? costs.reduce((s, c) => s + c, 0) / 100 : null,
    missing: expected - rows.length,
    partial: costs.length < expected,
  };
}
const shift = (date: string, n: number) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
export function report(
  { rows, quality }: ReturnType<typeof clean>,
  q: Record<string, string | undefined>,
) {
  const names = [...new Set(rows.map((r) => r.service))].sort();
  const min = rows[0].date,
    max = rows.at(-1)!.date;
  const { from = min, to = max, service, search = "" } = q;
  if (
    from < min ||
    to > max ||
    from > to ||
    (service && !names.includes(service))
  )
    return null;
  const active = names.filter(
    (n) =>
      (!service || n === service) && n.includes(search.trim().toLowerCase()),
  );
  const days = Array.from(
    { length: 1 + (Date.parse(to) - Date.parse(from)) / 86400000 },
    (_, i) => shift(from, i),
  );
  const selected = rows.filter(
    (r) => active.includes(r.service) && r.date >= from && r.date <= to,
  );
  function analyze(data: Row[], size: number) {
    const daily = days.map((date) => ({
      date,
      ...aggregate(
        data.filter((r) => r.date === date),
        size,
      ),
    }));
    const week = (offset: number) =>
      aggregate(
        data.filter(
          (r) => r.date > shift(to, offset - 7) && r.date <= shift(to, offset),
        ),
        size * 7,
      );
    const now = week(0),
      before = week(-7);
    const comparison =
      size && days.length >= 14 && !now.missing && !before.missing
        ? { now, before }
        : null;
    const change =
      comparison && now.rate !== null && before.rate !== null
        ? now.rate - before.rate
        : null;
    return {
      ...aggregate(data, days.length * size),
      daily,
      comparison,
      change,
    };
  }
  const services = active
    .map((name) => {
      const data = selected.filter((r) => r.service === name),
        last = data.findLast((r) => r.p95_ms !== null);
      return {
        name,
        ...analyze(data, 1),
        latency: last?.p95_ms ?? null,
        observed: last?.date,
      };
    })
    .sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1));
  const insight =
    services
      .filter((s) => s.change !== null && s.change >= 0.1 - 1e-12)
      .sort((a, b) => b.change! - a.change!)[0]?.name ?? null;
  return {
    summary: analyze(selected, active.length),
    services,
    insight,
    quality,
    metadata: { names, min, max, from, to },
  };
}
