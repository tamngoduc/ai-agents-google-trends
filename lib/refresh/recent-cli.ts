import { runRecentRefresh } from "./recent-executor";

async function main() {
  const summary = await runRecentRefresh();
  console.log("Recent refresh complete:", summary);
  if (summary.status === "error") {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
