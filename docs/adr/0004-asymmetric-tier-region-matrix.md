# Asymmetric tier × region matrix

The Recent tier (daily refresh) covers **Worldwide only**. The Macro tier (weekly refresh) covers **all configured regions** (initially Worldwide, Vietnam, US, Singapore). Discovery (weekly `RELATED_QUERIES`) is Worldwide only.

## Why

Quota math against SerpApi's 250 calls/month, K=15 with `chatgpt` as anchor (so 4 batches per region per refresh):

| Workload | Calls/mo |
|---|---|
| Daily Recent, worldwide only | 30 × 4 = 120 |
| Weekly Macro, 4 regions | 4 × 4 × 4 = 64 |
| Weekly Discovery, 4 seeds, worldwide | 4 × 4 = 16 |
| **Total** | **200/mo** |

Running Recent daily across 4 regions would cost 480/mo and bust the cap by ~2×. Running Macro weekly worldwide-only would save 48 calls/mo but kill the most useful regional insight — "is `claude code` taking off in VN before it shows up in US?" — which is exactly the kind of multi-month signal worth funding.

## Consequences

- The "Now" tab has no region selector. The "Trend" tab does. The UI must make this asymmetry obvious — a region selector that disappears on tab switch is the planned affordance.
- Adding a 5th and 6th region (the user has said more are coming) costs 16 calls/mo each at weekly cadence — within the 50-call slack we left ourselves. Beyond ~7 regions we either trim the tracked keyword universe or upgrade the SerpApi plan.
- Per-region "right now" insight is currently unavailable. The discovery pipeline is also worldwide-only, so VN-specific rising queries are not surfaced — a known gap.
