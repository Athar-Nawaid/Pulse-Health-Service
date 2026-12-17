# Pulse | Service health

Run `npm start` from this folder, then open http://localhost:3000. Use Node 22.12+ with npm. The first run needs internet for npm ci. Startup checks direct dependencies, builds TypeScript and Vite, then serves the dashboard and API on loopback. Run npm ci manually after changing the lockfile or if an install was interrupted.

After installation, use `npm run dev` for Vite development, `npm run build` for production assets and `npm test` for Vitest. With Chrome installed and the production server running, `node browser-check.mjs` checks desktop and mobile layouts and filters.

## Architecture and API

Express routes requests through a Zod controller to pure analytics functions. The repository reads service-usage.json once at startup. Restart after replacing it. The React client uses shared TypeScript types, Tailwind and Recharts.

`GET /api/usage?service=search&from=2026-10-01&to=2026-10-30&search=ear`

All parameters are optional. Dates are inclusive ISO days within the file. Service is an exact lowercase name and search matches a case-insensitive substring. Both apply together. Invalid parameters return 400. A search with no matches returns an empty services array. The response contains summary (including daily observations and comparisons), services, insight (service name or null), dataset-wide quality and metadata.

## October data decisions

241 inputs yielded 239 usable service-days. Assume one region per service-day. A multi-region export would need different grouping. The quality dialog describes this October file.

- Removed one duplicate payments-api row on Oct 12. Trimmed names and matched case-insensitively. On Oct 19 one Payments-API row conflicted with the lowercase record. Kept the canonical spelling and quarantined the variant. Its identity remains uncertain. Left web-gateway missing that day.
- Skipped missing latency for media-resize Oct 5 and auth-api Oct 15 only in latency reporting. P95 is the latest observed daily percentile per service.
- Excluded the negative search cost on Oct 9 from spending pending confirmation of any credit. Sum valid costs in cents. Partial totals use observed values and charts break at missing observations.
- Reject malformed dates, negative or fractional traffic counts and errors above requests (zero such rows). Rate is 100 × summed errors / summed requests, unavailable without traffic.
- Cards show selected totals. Changes compare the last seven selected dates with the preceding seven, requiring full coverage for the metric. Request and cost changes are relative. Rate changes are percentage points. The largest service increase of at least 0.10 points triggers the alert. The gateway gap prevents the default fleet comparison.
