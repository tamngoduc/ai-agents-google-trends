# Two-tier data model: Recent and Macro

The product pre-commits to exactly two refresh tiers. **Recent** = `now 7-d` SerpApi snapshot, hourly buckets, refreshed daily, worldwide only. **Macro** = `today 12-m` snapshot, weekly buckets, refreshed weekly, all configured regions. UI date filters map to one of these two tiers; the UI never exposes a window that would require a third refresh. This is surprising because a naive read of the brief ("date filters for 24h / 1w / 1m / 3m / ...") would suggest one query per window.

## Why

SerpApi's `date` parameter is a fixed enum (`now 1-H`, `now 4-H`, `now 1-d`, `now 7-d`, `today 1-m`, `today 3-m`, `today 12-m`, `today 5-y`, `all`), with each window returning differently-bucketed data and an independent 0-100 normalization. Supporting every option would multiply quota cost and produce mutually-incomparable scores in the same UI. Two tiers cover the two real user questions — "what's trending right now globally?" and "how has X moved over months across regions?" — within the 250/mo budget.

## Considered alternatives

- **One tier (Macro only).** Cheaper, but kills the "Now" leaderboard which is the headline insight of the product.
- **One tier per UI window (5+ tiers).** Honest mapping, but multiplies calls by 5× and the dashboard has to explain why scores aren't comparable across windows.
- **Stitch many `now 7-d` snapshots into a long synthetic timeline.** Tempting but produces a chart of independently-normalized snapshots glued together — the chart line is not what it looks like, and the noise dominates over weeks. Rejected as dishonest.

## Consequences

- "Last 5 years" is not a supported UI option. If we ever need it, it's one extra weekly `today 5-y` call per region — feasible within slack but currently unbuilt.
- Sub-daily resolution finer than 8 minutes is not available; `now 4-H` and `now 1-H` are never queried.
- The "Now" tab is worldwide-only by design; per-region "right now" requires a quota upgrade.
