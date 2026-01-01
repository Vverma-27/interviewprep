import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import type { TextBlock } from "@anthropic-ai/sdk/resources/messages";

export type LLMProvider = "openai" | "anthropic" | "krutrim";

export interface LLMConfig {
  provider: LLMProvider;
  model: string;
}

export interface LLM {
  generate: (system: string, prompt: string) => Promise<string>;
}

export function createLLM(cfg: LLMConfig): LLM {
  // -------------------------------
  // OPENAI
  // -------------------------------
  if (cfg.provider === "openai") {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

    return {
      async generate(system, user) {
        const res = await client.chat.completions.create({
          model: cfg.model,
          max_completion_tokens: 10000,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        });

        console.log("token usage: ", res.usage);

        return res.choices[0]?.message?.content ?? "{}";
      },
    };
  }

  // -------------------------------
  // ANTHROPIC
  // -------------------------------
  if (cfg.provider === "anthropic") {
    const client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    });

    return {
      async generate(system, user) {
        const res = await client.messages.create({
          model: cfg.model,
          max_tokens: 2000,
          system,
          messages: [{ role: "user", content: user }],
        });

        const text = res.content
          .filter((block): block is TextBlock => block.type === "text")
          .map((block) => block.text)
          .join("\n");

        return text || "{}";
      },
    };
  }

  // -------------------------------
  // KRUTRIM CLOUD (DeepSeek, Qwen, GPT-OSS)
  // -------------------------------
  if (cfg.provider === "krutrim") {
    return {
      async generate(system, user) {
        const body = {
          model: "iitm-test-1:4a93cf3f-de1f-4a46-a0e1-ddb02ac0ef01",
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        };

        const res = await fetch(
          "https://cloud.olakrutrim.com/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.KRUTRIM_API_KEY!}`,
            },
            body: JSON.stringify(body),
          }
        );

        if (!res.ok) {
          const errorText = await res.text();
          console.error("Krutrim API Error:", errorText);
          throw new Error("Krutrim API request failed");
        }

        const json = await res.json();
        console.log("🚀 ~ createLLM ~ json:", json);

        // Log token usage if present
        if (json?.usage) {
          console.log("Krutrim token usage:", json.usage);
        }

        let content = json?.choices?.[0]?.message?.content;
        // Remove code fences
        content = content.replace(/```json\s*([\s\S]*?)```/gi, "$1");
        content = content.replace(/```\s*([\s\S]*?)```/gi, "$1");

        // Remove Markdown bold/headings/lists
        content = content.replace(/^\s*\*\*.*?\*\*\s*$/gim, "");
        content = content.replace(/^\s*[-*]\s+/gim, "");
        content = content.replace(/^\s*#+\s+/gim, "");

        // Trim everything BEFORE the first `{`
        const firstBrace = content.indexOf("{");
        if (firstBrace > 0) {
          content = content.slice(firstBrace);
        }

        // Trim everything AFTER the last `}`
        const lastBrace = content.lastIndexOf("}");
        if (lastBrace > -1) {
          content = content.slice(0, lastBrace + 1);
        }
        return content ?? "{}";
      },
    };
  }

  throw new Error(`Unsupported LLM provider: ${cfg.provider}`);
}
