export const SEED_CATEGORIES = [
  { id: "coding", label: "Coding agents", displayOrder: 0 },
  { id: "assistants", label: "Assistants", displayOrder: 1 },
] as const;

export const SEED_REGIONS = [
  { code: "WW", serpapiGeo: "", label: "Worldwide", displayOrder: 0 },
  { code: "VN", serpapiGeo: "VN", label: "Vietnam", displayOrder: 1 },
  { code: "US", serpapiGeo: "US", label: "United States", displayOrder: 2 },
  { code: "SG", serpapiGeo: "SG", label: "Singapore", displayOrder: 3 },
] as const;

export const SEED_ANCHOR = {
  id: "chatgpt",
  query: "chatgpt",
  label: "ChatGPT",
} as const;

type SeedKeyword = {
  id: string;
  query: string;
  label: string;
  categoryId: "coding" | "assistants";
};

export const SEED_KEYWORDS: readonly SeedKeyword[] = [
  { id: "claude-code", query: "claude code", label: "Claude Code", categoryId: "coding" },
  { id: "cursor", query: "cursor", label: "Cursor", categoryId: "coding" },
  { id: "codex", query: "codex", label: "Codex", categoryId: "coding" },
  { id: "github-copilot", query: "github copilot", label: "GitHub Copilot", categoryId: "coding" },
  { id: "windsurf", query: "windsurf", label: "Windsurf", categoryId: "coding" },
  { id: "cline", query: "cline", label: "Cline", categoryId: "coding" },
  { id: "aider", query: "aider", label: "Aider", categoryId: "coding" },
  { id: "devin", query: "devin", label: "Devin", categoryId: "coding" },
  { id: "openhands", query: "openhands", label: "OpenHands", categoryId: "coding" },
  { id: "v0", query: "v0", label: "v0", categoryId: "coding" },
  { id: "claude", query: "claude", label: "Claude", categoryId: "assistants" },
  { id: "gemini", query: "gemini", label: "Gemini", categoryId: "assistants" },
  { id: "perplexity", query: "perplexity", label: "Perplexity", categoryId: "assistants" },
  { id: "grok", query: "grok", label: "Grok", categoryId: "assistants" },
  { id: "manus", query: "manus", label: "Manus", categoryId: "assistants" },
];
