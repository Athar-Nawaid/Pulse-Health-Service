import { it, expect } from "vitest";
import { app } from "./server/app.ts";
import { clean } from "./server/clean.ts";
import { dataset } from "./server/repository.ts";
import { aggregate, report } from "./server/analytics.ts";
const r = dataset.rows[0];
it("isolates bad fields and removes malformed rows and duplicates", () => {
  const x = { ...r, cost_usd: -1, p95_ms: null };
  const result = clean([
    x,
    x,
    { ...r, date: "2026-02-30" },
    { ...r, errors: r.requests + 1 },
    { ...r, requests: -5 },
  ]);
  expect(result.quality).toMatchObject({
    invalid: 3,
    duplicates: 1,
    cost: 1,
    latency: 1,
  });
  expect(result.rows[0]).toMatchObject({
    cost_usd: null,
    requests: r.requests,
  });
});
it("preserves gateway gap and excludes ambiguous traffic", () => {
  expect(dataset.rows).toHaveLength(239);
  expect(dataset.quality.conflicts).toBe(1);
  expect(
    report(dataset, { service: "web-gateway" })!.summary.daily[18].requests,
  ).toBeNull();
  expect(report(dataset, {})!.summary.comparison).toBeNull();
});
it("weights rates by traffic", () => {
  expect(
    aggregate(
      [
        { ...r, requests: 10, errors: 1 },
        { ...r, requests: 90, errors: 0 },
      ],
      2,
    ).rate,
  ).toBe(1);
  expect(aggregate([{ ...r, requests: 0, errors: 0 }], 1).rate).toBeNull();
});
it("detects deterioration only for complete windows", () => {
  expect(report(dataset, {})!.insight).toBe("search");
  expect(report(dataset, { from: "2026-10-18" })!.insight).toBeNull();
});
it("serves filtered reports and rejects invalid requests", async () => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const url =
    "http://127.0.0.1:" +
    (server.address() as { port: number }).port +
    "/api/usage?";
  try {
    const body = await (
      await fetch(
        url + "from=2026-10-01&to=2026-10-01&service=auth-api&search=AUTH",
      )
    ).json();
    expect(body.summary.requests).toBe(179502);
    expect(body.services).toHaveLength(1);
    for (const q of [
      "from=invalid",
      "from=2026-10-08&to=2026-10-01",
      "service=bad",
      "to=2026-11-01",
    ])
      expect((await fetch(url + q)).status).toBe(400);
  } finally {
    server.close();
  }
});
