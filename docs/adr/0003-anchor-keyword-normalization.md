# Anchor-keyword normalization with `chatgpt`

Every TIMESERIES SerpApi call includes `chatgpt` as a sentinel keyword. The dashboard ranks and compares keywords using `normalized_value = raw_value / anchor_value * 100`, not the raw 0-100 SerpApi returns. The schema stores `raw_value`, `anchor_value`, and the computed `normalized_value` side-by-side on every `trend_points` row.

## Why

SerpApi (and Google Trends underneath) normalizes each call independently — 100 = the peak of whichever keyword in *that one call* was highest in *that one window*. Our K=15 tracked universe is split into 4 batches per region/tier; without an anchor present in every batch, the raw scores from batch A and batch B cannot be compared, and a unified leaderboard would be a lie. The anchor gives every batch a common reference point.

## Why `chatgpt` specifically

`chatgpt` is consistently the highest-volume AI-adjacent search term globally and across the regions we cover. That means: (a) the anchor saturates at or near 100 in every batch, leaving room for the other 4 keywords to occupy 0-100 with usable resolution; (b) the rescaling is stable across calls because the anchor's behaviour dominates Trends' normalization; (c) every batch costs us 1 of 5 slots for the anchor, so 15 real keywords need 4 batches (not 3) — explicit cost.

## Consequences

- Normalized values can exceed 100 if a non-anchor keyword temporarily spikes above `chatgpt` in a bucket. The chart Y-axis must not be hardcoded to 100. Treat normalized values as an open-ended index with `chatgpt = 100` as the reference, not as a percentage.
- If `chatgpt` itself reads 0 in a bucket (extremely unlikely but possible with `tz`/edge cases), the normalized value for every keyword in that bucket is undefined. Render as a gap in the line, not zero.
- Switching to a Glimpse-style absolute-volume API in the future (ADR 0001) would obsolete the anchor scheme entirely.
