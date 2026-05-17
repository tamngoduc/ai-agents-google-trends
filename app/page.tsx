import { leaderboard } from "@/lib/queries/leaderboard";

export const dynamic = "force-dynamic";

export default async function NowPage() {
  const rows = await leaderboard({ tier: "recent", region: "WW" });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <header className="mb-8 space-y-1">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Now · Worldwide · Recent tier
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          AI agent leaderboard
        </h1>
      </header>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Awaiting first refresh.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="w-12 px-4 py-2 font-medium">#</th>
                <th className="px-4 py-2 font-medium">Label</th>
                <th className="px-4 py-2 font-medium">Category</th>
                <th className="px-4 py-2 text-right font-medium">Normalized</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row, i) => (
                <tr key={row.keywordId}>
                  <td className="px-4 py-2 text-muted-foreground">{i + 1}</td>
                  <td className="px-4 py-2 font-medium">{row.label}</td>
                  <td className="px-4 py-2 text-muted-foreground">
                    {row.categoryLabel ?? "—"}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums">
                    {row.normalizedValue === null
                      ? "—"
                      : row.normalizedValue.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
