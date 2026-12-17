import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowRight,
  ArrowUpDown,
  TriangleAlert,
  Search,
  Database,
  Layers,
  RotateCcw,
  DollarSign,
  ChartNoAxesCombined,
  CircleAlert,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  Area,
  ComposedChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import type { Dashboard, Filters, Service } from "../shared.ts";
import "./style.css";

const purple = "#6749e7",
  coral = "#e65740",
  green = "#07967e";
const empty = { from: "", to: "", service: "", search: "" };
const num = (v: number | null) =>
  v === null ? "—" : v.toLocaleString("en-US");
const pct = (v: number | null) => (v === null ? "—" : v.toFixed(2) + "%");
const usd = (v: number | null) =>
  v === null
    ? "—"
    : "$" +
      v.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const date = (d: string) =>
  new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
type Metric = "requests" | "rate" | "cost";
type Summary = Dashboard["summary"];
function Spark({ s, k, color }: { s: Summary; k: Metric; color: string }) {
  const values = s.daily.map((d) =>
    d.missing || (k === "cost" && d.partial) ? null : d[k],
  );
  const valid = values.filter((v) => v !== null),
    low = Math.min(...valid),
    range = Math.max(...valid) - low;
  return (
    <svg width="100" height="36" viewBox="0 0 100 36" aria-hidden="true">
      {values.map((v, i) => {
        if (v === null) return null;
        const x = 2 + (96 * i) / Math.max(1, values.length - 1),
          y = range ? 32 - (28 * (v - low)) / range : 18;
        const prev = values[i - 1];
        return prev == null ? (
          <circle key={i} cx={x} cy={y} r="1.6" fill={color} />
        ) : (
          <line
            key={i}
            x1={x - 96 / (values.length - 1)}
            y1={range ? 32 - (28 * (prev - low)) / range : 18}
            x2={x}
            y2={y}
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}
function Cards({ s }: { s: Summary }) {
  return (
    <section className="grid md:grid-cols-3 gap-4">
      {(
        [
          ["requests", "Total requests", Activity, purple, num],
          ["rate", "Error rate", CircleAlert, coral, pct],
          ["cost", "Total cost", DollarSign, green, usd],
        ] as const
      ).map(([k, label, Icon, color, format]) => {
        const c = s.comparison,
          a = c?.now[k],
          b = c?.before[k];
        const delta =
          a == null ||
          b == null ||
          (k === "cost" && (c?.now.partial || c?.before.partial))
            ? null
            : k === "rate"
              ? a - b
              : b
                ? (100 * (a - b)) / b
                : null;
        return (
          <article key={k}>
            <div className="flex items-center gap-2 font-medium">
              <i style={{ background: color + "15", color }}>
                <Icon size={17} />
              </i>
              {label}
            </div>
            <div className="flex items-center justify-between mt-3">
              <strong>{format(s[k])}</strong>
              <Spark s={s} k={k} color={color} />
            </div>
            <small>
              {delta !== null
                ? (delta > 0 ? "+" : "") +
                  delta.toFixed(2) +
                  (k === "rate" ? " pp" : "%") +
                  " vs prior week"
                : (k === "cost" ? s.partial : s.missing > 0)
                  ? "Partial data · observed values only"
                  : s.daily.length === 1
                    ? "1 day selected"
                    : s.daily.length + " days selected"}
            </small>
          </article>
        );
      })}
    </section>
  );
}
function Traffic({ s }: { s: Summary }) {
  const data = s.daily.map((d) => ({
    ...d,
    requests: d.missing ? null : d.requests,
    rate: d.missing ? null : d.rate,
  }));
  return (
    <article className="min-w-0">
      <h2>Traffic & reliability</h2>
      <div className="flex gap-5 my-4 text-xs">
        <span>
          <b style={{ background: purple }} />
          Requests
        </span>
        <span>
          <b style={{ background: coral }} />
          Error rate
        </span>
      </div>
      <div style={{ height: 237 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, bottom: 0, left: 0, right: 0 }}
          >
            <defs>
              <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={purple} stopOpacity=".22" />
                <stop offset="100%" stopColor={purple} stopOpacity=".01" />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              stroke="#e5e7ef"
            />
            <XAxis
              dataKey="date"
              tickFormatter={date}
              minTickGap={22}
              tickMargin={10}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              width={46}
              tickFormatter={(v) =>
                Intl.NumberFormat("en", {
                  notation: "compact",
                  maximumFractionDigits: 2,
                }).format(v)
              }
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              width={44}
              yAxisId="r"
              orientation="right"
              tickFormatter={(v) => +v.toFixed(2) + "%"}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              labelFormatter={(v) => date(String(v))}
              formatter={(v, n) =>
                n === "Requests" ? num(Number(v)) : pct(Number(v))
              }
              contentStyle={{ borderRadius: 10 }}
            />
            <Area
              name="Requests"
              dataKey="requests"
              stroke={purple}
              strokeWidth={2.5}
              fill="url(#shade)"
              type="monotone"
              dot={data.length < 4}
              isAnimationActive={false}
            />
            <Line
              name="Error rate"
              yAxisId="r"
              dataKey="rate"
              type="monotone"
              stroke={coral}
              strokeWidth={2.4}
              dot={data.length < 4}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {s.missing > 0 && (
        <small>Gaps indicate incomplete service coverage.</small>
      )}
    </article>
  );
}
function Breakdown({
  rows,
  pick,
}: {
  rows: Service[];
  pick: (name: string) => void;
}) {
  const columns = {
    name: "Service",
    requests: "Requests",
    errors: "Errors",
    rate: "Error rate",
    latency: "Latest P95",
    cost: "Cost",
    change: "7d change",
  };
  type Key = keyof typeof columns;
  const [key, setKey] = useState<Key>("rate"),
    [dir, setDir] = useState(-1);
  const sorted = [...rows].sort((a, b) => {
    const x = a[key],
      y = b[key];
    return x === null
      ? Number(y !== null)
      : y === null
        ? -1
        : dir *
          (typeof x === "string" ? x.localeCompare(String(y)) : x - Number(y));
  });
  return (
    <article>
      <h2>
        Service breakdown <em>{rows.length}</em>
      </h2>
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              {(Object.keys(columns) as Key[]).map((k) => (
                <th
                  key={k}
                  aria-sort={
                    k === key
                      ? dir === 1
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    onClick={() => {
                      setDir(k === key ? -dir : k === "name" ? 1 : -1);
                      setKey(k);
                    }}
                  >
                    {columns[k]}{" "}
                    {key === k ? (
                      dir === 1 ? (
                        "↑"
                      ) : (
                        "↓"
                      )
                    ) : (
                      <ArrowUpDown size={12} />
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.name}>
                <td>
                  <button onClick={() => pick(r.name)}>{r.name}</button>
                  {!!r.missing && " *"}
                </td>
                <td>{num(r.requests)}</td>
                <td>{num(r.errors)}</td>
                <td>{pct(r.rate)}</td>
                <td>
                  {r.latency === null
                    ? "—"
                    : r.latency + " ms · " + date(r.observed!)}
                </td>
                <td>
                  {usd(r.cost)}
                  {r.partial && " *"}
                </td>
                <td>
                  {r.change === null
                    ? "—"
                    : (r.change > 0 ? "+" : "") + r.change.toFixed(2) + " pp"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        * Partial coverage. Change compares the last two complete seven-day
        windows in percentage points.
      </small>
    </article>
  );
}
function App() {
  const [f, set] = useState<Filters>(empty),
    [data, save] = useState<Dashboard>(),
    [error, fail] = useState(""),
    [busy, load] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    load(true);
    fail("");
    const params = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/usage?" + params, {
            signal: controller.signal,
          }),
          body = await res.json();
        if (!res.ok) throw Error(body.error);
        if (!controller.signal.aborted) save(body);
      } catch (e) {
        if (!controller.signal.aborted) fail((e as Error).message);
      } finally {
        if (!controller.signal.aborted) load(false);
      }
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [f]);
  const m = data?.metadata,
    q = data?.quality,
    s = data?.summary,
    rows = data?.services ?? [],
    alert = rows.find((r) => r.name === data?.insight);
  const pick = (service: string) => set({ ...f, service, search: "" });
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <div className="flex items-center gap-2">
            <i className="logo">
              <Activity />
            </i>
            <h2>Pulse</h2>
            <span className="hidden sm:inline border-l pl-4 ml-3 text-slate-500">
              Operations
            </span>
          </div>
          <button
            className="control"
            onClick={() => document.querySelector("dialog")?.showModal()}
          >
            <Database size={16} />
            Data quality <b style={{ background: "#efa628", margin: 0 }} />
          </button>
        </div>
      </header>
      <main className="wrap grid gap-5">
        <div className="flex flex-wrap gap-3 justify-between items-center">
          <h1>Service health</h1>
          {m && (
            <span>
              {date(m.from)} – {date(m.to)}, {m.to.slice(0, 4)}
            </span>
          )}
        </div>
        <div className="filters flex gap-3 flex-wrap">
          <label className="control grow">
            <Search size={17} />
            <input
              type="search"
              aria-label="Search services"
              placeholder="Search services..."
              value={f.search}
              onChange={(e) => set({ ...f, search: e.target.value })}
            />
          </label>
          <label className="control">
            <Layers size={16} />
            <select
              aria-label="Service"
              value={f.service}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">All services</option>
              {m?.names.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <div className="control">
            {(["from", "to"] as const).map((k) => (
              <label key={k}>
                {k === "to" ? "– " : ""}
                <input
                  aria-label={k}
                  type="date"
                  min={m?.min}
                  max={m?.max}
                  value={f[k] || (k === "from" ? m?.min : m?.max) || ""}
                  onChange={(e) => set({ ...f, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <button className="control" onClick={() => set({ ...empty })}>
            <RotateCcw size={15} />
            Reset
          </button>
        </div>
        {busy ? (
          <article role="status">Loading service data…</article>
        ) : error ? (
          <article role="alert">
            {error} <button onClick={() => set({ ...f })}>Retry</button>
          </article>
        ) : !rows.length || !s || s.requests === null ? (
          <article>
            No matching observations. Try another service or reset the filters.
          </article>
        ) : (
          <>
            {alert ? (
              <aside className="flex items-center gap-3 flex-wrap">
                <TriangleAlert size={21} />
                <div className="grow">
                  <h3>{alert.name} needs attention</h3>Error rate rose from{" "}
                  {pct(alert.comparison!.before.rate)} to{" "}
                  {pct(alert.comparison!.now.rate)} over the last 7 days (+
                  {alert.change!.toFixed(2)} pp).
                </div>
                <button onClick={() => pick(f.service ? "" : alert.name)}>
                  {f.service ? "All services" : "View service"}{" "}
                  <ArrowRight size={16} />
                </button>
              </aside>
            ) : (
              <small>
                {rows.some((r) => r.change !== null)
                  ? "No increase of 0.10 pp or more among comparable services."
                  : "Weekly alerts need two complete weeks with traffic."}
              </small>
            )}
            <Cards s={s} />
            <section className="grid lg:grid-cols-[1.85fr_1fr] gap-4">
              <Traffic s={s} />
              <article>
                <h2>Error rate by service</h2>
                <div className="grid gap-4 mt-6">
                  {rows.map((r, i) => (
                    <button
                      className="rank"
                      key={r.name}
                      onClick={() => pick(r.name)}
                    >
                      <span>{r.name}</span>
                      <div>
                        <div
                          style={{
                            width:
                              (100 * (r.rate ?? 0)) / (rows[0].rate || 1) + "%",
                            background: i === 0 && r.rate ? coral : purple,
                          }}
                        />
                      </div>
                      {pct(r.rate)}
                    </button>
                  ))}
                </div>
              </article>
            </section>
            <Breakdown rows={rows} pick={pick} />
          </>
        )}
      </main>
      <dialog aria-label="Data quality">
        {q && (
          <>
            <button
              className="float-right"
              aria-label="Close"
              onClick={() => document.querySelector("dialog")?.close()}
            >
              <X />
            </button>
            <h2>Data quality · full dataset</h2>
            <p>
              {q.duplicates} exact duplicate removed. {q.invalid} invalid rows
              excluded.
            </p>
            <p>
              {q.normalized} name normalized for matching. {q.conflicts}{" "}
              conflicting Payments-API row quarantined on Oct 19. The lowercase
              record was retained. No value was inferred for web-gateway.
            </p>
            <p>
              {q.latency} missing P95 values skipped for latency only. The table
              shows the latest available daily observation.
            </p>
            <p>
              {q.cost} negative cost omitted from spending only. Partial totals
              include observed values. Error rate uses total errors divided by
              total requests. Zero traffic has no rate.
            </p>
            <p>
              Comparisons require two complete seven-day windows. The alert
              shows the largest error rate increase of at least 0.10 percentage
              points.
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
