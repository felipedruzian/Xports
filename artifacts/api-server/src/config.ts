import "dotenv/config";

type ProviderId = "openai" | "ollama";

function readPort(...names: string[]): number {
  for (const name of names) {
    const raw = process.env[name];
    if (!raw) continue;
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
    throw new Error(`Invalid ${name} value: "${raw}"`);
  }
  return 3000;
}

function parseProviders(rawValue: string | undefined): ProviderId[] {
  const values = (rawValue ?? "ollama,openai")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  const allowed = new Set<ProviderId>(["openai", "ollama"]);
  const providers: ProviderId[] = [];

  for (const value of values) {
    if (!allowed.has(value as ProviderId)) {
      throw new Error(`Unsupported AI provider "${value}".`);
    }
    if (!providers.includes(value as ProviderId)) {
      providers.push(value as ProviderId);
    }
  }

  return providers;
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  appHost: process.env.APP_HOST?.trim() || "0.0.0.0",
  appPort: readPort("APP_PORT", "PORT"),
  openaiApiKey: process.env.OPENAI_API_KEY?.trim() || null,
  openaiBaseUrl:
    process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
  openaiModel: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
  ollamaBaseUrl:
    process.env.OLLAMA_BASE_URL?.trim() || "http://127.0.0.1:11434/v1",
  ollamaModel: process.env.OLLAMA_MODEL?.trim() || "llama3.2:3b",
  enabledAiProviders: parseProviders(process.env.AI_ENABLED_PROVIDERS),
  sessionSecret: process.env.SESSION_SECRET?.trim() || "xport-dev-secret-change-in-production",
};
