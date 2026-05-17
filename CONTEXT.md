# Google Trends Tracker

A dashboard for discovering which AI-agent product is trending right now, with historical context across a few key regions. Data comes from Google Trends via the SerpApi free plan (250 calls/month), so the language below is shaped around the constraints that quota and Trends' normalization model impose.

## Language

### Tracking

**Keyword**:
The literal string queried against Google Trends (e.g. `claude code`). Stored on `keywords.query`.
_Avoid_: term, search term, query (use **Seed query** for the discovery anchor strings).

**Label**:
The human-facing display name for a **Keyword** (e.g. `Claude Code`). Decoupled from the literal query so we can rename without re-fetching.
_Avoid_: name, title.

**Tracked keyword universe**:
The set of **Keywords** with `status='tracked'` — the ones the cron actively refreshes.
_Avoid_: watched list, active set.

**Anchor keyword**:
The single keyword (`chatgpt`) included in every TIMESERIES **Batch** to provide a common scale across batches.
_Avoid_: reference keyword, pivot.

**Category**:
A UI-only grouping of **Keywords** (e.g. "Coding agents", "Assistants"). Does NOT affect batching or normalization.
_Avoid_: group, tag, bucket (overloaded — see **Bucket** below).

**Region**:
A geographic scope identified by our short code (`WW`, `VN`, `US`, `SG`, …). Worldwide (`WW`) maps to SerpApi's empty `geo`.
_Avoid_: country, locale, market.

### Refresh and tiers

**Tier**:
Which time-window a refresh covers. The product has exactly two tiers and the UI never invents a third.
_Avoid_: window, mode, range.

**Recent tier**:
The `now 7-d` SerpApi snapshot, hourly buckets, refreshed daily, worldwide only. Powers the "Now" dashboard tab.

**Macro tier**:
The `today 12-m` SerpApi snapshot, weekly buckets, refreshed weekly, across all configured **Regions**. Powers the "Trend" tab.

**Batch**:
A single SerpApi call carrying the **Anchor keyword** plus up to 4 real **Keywords**. Composition is decided at cron time, not stored.
_Avoid_: call (use **Refresh call** for the persisted record).

**Refresh run**:
One cron execution. Recorded in `refresh_runs` with tier, timing, status, and call count.

**Refresh call**:
One SerpApi HTTP call inside a **Refresh run**, persisted with raw response JSON for debug and re-derivation.

**Quota**:
SerpApi's free-plan ceiling of 250 calls per calendar month. The crawler hard-stops at 240; the remaining 10 are reserved for manual debug calls.

### Scoring

**Bucket**:
A single time slot in a Trends timeline. Width depends on **Tier**: hourly for recent, weekly for macro. Boundaries align with Vietnam time (`tz=-420`).
_Avoid_: data point, slot, sample.

**Raw value**:
SerpApi's 0–100 score for a **Keyword** in a **Bucket**, exactly as returned. Only comparable within the same **Batch**.

**Anchor value**:
The **Anchor keyword**'s **Raw value** in the same **Bucket** and same **Batch**.

**Normalized value**:
`raw_value / anchor_value * 100`. The scale on which the dashboard ranks **Keywords** across **Batches**. Undefined when **Anchor value** is 0.
_Avoid_: score, normalized score (be explicit — different scores mean different things here).

### Discovery

**Seed query**:
A broad phrase fed to SerpApi's `RELATED_QUERIES` endpoint to harvest candidates. Initial seeds: `ai agent`, `ai coding agent`, `ai assistant`, `llm agent`. Never appears on the leaderboard.
_Avoid_: anchor (reserved for the scoring anchor), root.

**Rising query**:
A query returned in the `rising` bucket of a `RELATED_QUERIES` response — indicating breakout growth around its **Seed query**.

**Discovery**:
A `(Seed query, Rising query)` pair we've seen at least once. Status is `pending`, `promoted`, or `dismissed`.
_Avoid_: candidate, suggestion (use **Discovery** consistently).

**Promote**:
Move a `pending` **Discovery** into the **Tracked keyword universe**, creating a `keywords` row with `source='discovered'`.

**Dismiss**:
Mark a `pending` **Discovery** as not worth tracking. Suppresses re-surfacing.

## Relationships

- A **Keyword** belongs to exactly one **Category** and has at most one `is_anchor=true` peer across the whole universe.
- A **Refresh run** produces zero or more **Refresh calls**; each **Refresh call** sends one **Batch** to SerpApi.
- A **Batch** always contains the **Anchor keyword** plus up to 4 real **Keywords**.
- A **Refresh call** (TIMESERIES) produces one **Raw value** per (Keyword × Bucket) in its response, paired with the **Anchor value** from the same Bucket to compute the **Normalized value**.
- A **Discovery** may eventually link to a **Keyword** via `promoted_keyword_id` if it is promoted.

## Example dialogue

> **Dev:** "Why does `claude code` show 71 on the leaderboard but 45 on the multi-line chart?"
> **Domain expert:** "Those are different scales. The leaderboard shows the **Normalized value** — `claude code` divided by **Anchor value** (chatgpt). The chart shows the **Raw value** SerpApi returned. Within one **Batch** they agree on the *shape*; the *level* differs because batches normalize independently."

> **Dev:** "Can I move `cursor` into a different **Category** to clean up the UI?"
> **Domain expert:** "Yes — **Category** is UI-only. The **Batch** that **cursor** rides in is decided at cron time by sorting tracked keywords, not by category. Moving it doesn't change its **Raw values** or **Normalized values**."

> **Dev:** "We hit the **Quota**. Does the cron still record runs?"
> **Domain expert:** "Yes, with `status='quota_blocked'`. No **Refresh calls** are made, so no new **Buckets** land. The 'Now' tab keeps showing the last successful snapshot until the month rolls over."

## Flagged ambiguities

- "score" used to mean both **Raw value** and **Normalized value** during design — resolved: always say which. The leaderboard and the multi-line chart use different scales by design.
- "group" used for both **Category** (UI grouping) and **Batch** (SerpApi call composition) — resolved: "**Category**" is UI-only and "**Batch**" is the cron-time call shape. They are not coupled.
- "anchor" used for both **Anchor keyword** (scoring) and **Seed query** (discovery) — resolved: **Anchor keyword** is exactly `chatgpt` in TIMESERIES batches; **Seed query** is a phrase fed to RELATED_QUERIES. Different mechanisms, different tables.
- "trending now" in the original brief mapped to two things — resolved: "Now" tab uses **Recent tier** for the leaderboard; the discovery flow uses **Rising queries** to surface *new* trending keywords. Both are about "now" but answer different questions.
