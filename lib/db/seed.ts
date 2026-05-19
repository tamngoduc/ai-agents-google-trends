import { db } from "./client";
import { categories, keywords, regions } from "./schema";

const CATEGORY_ROWS = [
  { id: "coding", label: "Coding agents", displayOrder: 1 },
  { id: "assistants", label: "Assistants", displayOrder: 2 },
];

const REGION_ROWS = [
  { code: "WW", serpapiGeo: "", label: "Worldwide", displayOrder: 1 },
  { code: "VN", serpapiGeo: "VN", label: "Vietnam", displayOrder: 2 },
  { code: "US", serpapiGeo: "US", label: "United States", displayOrder: 3 },
  { code: "EU", serpapiGeo: "EU", label: "European Union", displayOrder: 4 },
];

type SeedKeyword = {
  id: string;
  query: string;
  label: string;
  categoryId: string | null;
  isAnchor: boolean;
};

const KEYWORD_ROWS: SeedKeyword[] = [
  {
    id: "chatgpt",
    query: "chatgpt",
    label: "ChatGPT",
    categoryId: null,
    isAnchor: true,
  },
  {
    id: "claude-code",
    query: "claude code",
    label: "Claude Code",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "cursor",
    query: "cursor",
    label: "Cursor",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "codex",
    query: "codex",
    label: "Codex",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "github-copilot",
    query: "github copilot",
    label: "GitHub Copilot",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "windsurf",
    query: "windsurf",
    label: "Windsurf",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "cline",
    query: "cline",
    label: "Cline",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "aider",
    query: "aider",
    label: "Aider",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "devin",
    query: "devin",
    label: "Devin",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "openhands",
    query: "openhands",
    label: "OpenHands",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "v0",
    query: "v0",
    label: "v0",
    categoryId: "coding",
    isAnchor: false,
  },
  {
    id: "claude",
    query: "claude",
    label: "Claude",
    categoryId: "assistants",
    isAnchor: false,
  },
  {
    id: "gemini",
    query: "gemini",
    label: "Gemini",
    categoryId: "assistants",
    isAnchor: false,
  },
  {
    id: "perplexity",
    query: "perplexity",
    label: "Perplexity",
    categoryId: "assistants",
    isAnchor: false,
  },
  {
    id: "grok",
    query: "grok",
    label: "Grok",
    categoryId: "assistants",
    isAnchor: false,
  },
  {
    id: "manus",
    query: "manus",
    label: "Manus",
    categoryId: "assistants",
    isAnchor: false,
  },
];

async function main() {
  await db.insert(categories).values(CATEGORY_ROWS).onConflictDoNothing();

  await db.insert(regions).values(REGION_ROWS).onConflictDoNothing();

  await db
    .insert(keywords)
    .values(
      KEYWORD_ROWS.map((row) => ({
        id: row.id,
        query: row.query,
        label: row.label,
        categoryId: row.categoryId,
        isAnchor: row.isAnchor,
        status: "tracked" as const,
        source: "seed" as const,
      })),
    )
    .onConflictDoNothing();

  console.log("Seed complete.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
