import OpenAI from "openai";
import type {
  AiOptionsResponse,
  AiProviderId,
  AiProviderOption,
  Bookmark,
} from "@workspace/shared";
import { config } from "../config";

function parseTextContent(content: unknown) {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (
          part &&
          typeof part === "object" &&
          "text" in part &&
          typeof part.text === "string"
        ) {
          return part.text;
        }

        return "";
      })
      .join("\n");
  }

  return "";
}

export function getAiOptions(): AiOptionsResponse {
  const providers: AiProviderOption[] = [];

  for (const provider of config.enabledAiProviders) {
    if (provider === "openai" && config.openaiApiKey) {
      providers.push({
        id: "openai",
        label: "OpenAI",
        defaultModel: config.openaiModel,
      });
      continue;
    }

    if (provider === "ollama") {
      providers.push({
        id: "ollama",
        label: "Ollama",
        defaultModel: config.ollamaModel,
      });
    }
  }

  return {
    providers,
    defaultProvider: providers[0]?.id ?? null,
  };
}

function getProviderConfig(provider: AiProviderId) {
  if (provider === "openai") {
    if (!config.openaiApiKey) {
      throw new Error("OPENAI_API_KEY is required to use the OpenAI provider.");
    }

    return {
      apiKey: config.openaiApiKey,
      baseURL: config.openaiBaseUrl,
      model: config.openaiModel,
    };
  }

  return {
    apiKey: "ollama",
    baseURL: config.ollamaBaseUrl,
    model: config.ollamaModel,
  };
}

export async function categorizeWithAi(args: {
  bookmarks: Array<Pick<Bookmark, "id" | "authorHandle" | "text">>;
  existingCategories: string[];
  provider: AiProviderId;
  model?: string;
}) {
  const providerConfig = getProviderConfig(args.provider);
  const client = new OpenAI({
    apiKey: providerConfig.apiKey,
    baseURL: providerConfig.baseURL,
  });

  const defaultCategories = [
    "Technology",
    "News",
    "Science",
    "Finance",
    "Entertainment",
    "Sports",
    "Health",
    "Education",
    "Politics",
    "Humor",
    "Art & Design",
    "Business",
    "Travel",
    "Food",
    "Other",
  ];

  const allCategoryNames = [...new Set([...args.existingCategories, ...defaultCategories])];

  const prompt = `You categorize saved X/Twitter bookmarks.

Available categories: ${allCategoryNames.join(", ")}

Return only a JSON array in this format:
[{"id": 123, "category": "Technology"}]

Bookmarks:
${args.bookmarks
  .map(
    (bookmark, index) =>
      `${index + 1}. ID:${bookmark.id} | @${bookmark.authorHandle}: ${bookmark.text.slice(0, 220)}`,
  )
  .join("\n")}`;

  const response = await client.chat.completions.create({
    model: args.model?.trim() || providerConfig.model,
    messages: [{ role: "user", content: prompt }],
    max_completion_tokens: 2048,
  });

  const content = parseTextContent(response.choices[0]?.message?.content ?? "");
  const match = content.match(/\[[\s\S]*\]/);
  if (!match) {
    return [];
  }

  const parsed = JSON.parse(match[0]) as Array<{
    id: number;
    category: string;
  }>;

  return parsed
    .map((item) => ({
      id: item.id,
      category: item.category?.trim(),
    }))
    .filter((item) => item.id && item.category);
}
