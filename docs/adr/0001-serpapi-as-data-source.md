# SerpApi as the sole Google Trends data source

We use SerpApi's `google_trends` engine on the free tier (250 calls/month) as the only path to Google Trends data. Google has no official public Trends API, so the alternatives were: (a) unofficial scrapers like `google-trends-api` and `pytrends`, (b) paid scrape-on-our-behalf services like DataForSEO or Glimpse, (c) manual CSV export. We rejected (a) because Google rate-limits and IP-bans aggressively and these libraries break whenever the Trends UI changes — an ongoing reliability tax we don't want during product validation. We rejected (c) because daily refresh can't be done by hand. We rejected (b) for now to keep ongoing cost at zero; Glimpse is the future upgrade path if we ever need *absolute* search-volume estimates (which would let us drop the anchor-keyword trick — see ADR 0003).

## Consequences

- The whole crawler is shaped around the 250-call/mo budget. Tier matrix, batch size (max 5 keywords/call), refresh cadence, and discovery cadence all derive from this constraint.
- If SerpApi changes its plans or pricing, we either upgrade or migrate. The `refresh_calls.response_json` snapshot we keep makes re-derivation against a different vendor's response shape feasible but non-trivial.
