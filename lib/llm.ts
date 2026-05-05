import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from "@aws-sdk/client-bedrock-runtime";
import type { TextBlock } from "@anthropic-ai/sdk/resources/messages";

export type LLMProvider = "openai" | "anthropic" | "krutrim" | "bedrock";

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
  // AWS BEDROCK (for Claude with caching)
  // -------------------------------
  if (cfg.provider === "bedrock") {
    const client = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || "ap-south-1", // Mumbai region
      credentials: {
        accessKeyId: process.env.AWS_BEDROCK_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_BEDROCK_SECRET_ACCESS_KEY!,
      },
    });

    return {
      async generate(system, user) {
        // Format for Claude on Bedrock (Anthropic Messages API format)
        const payload = {
          anthropic_version: "bedrock-2023-05-31",
          max_tokens: 4096,
          system: [
            {
              type: "text",
              text: system,
              // cache_control: { type: "ephemeral" }, // Cache the system prompt
            },
          ],
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: user,
                },
              ],
            },
          ],
        };

        const command = new InvokeModelCommand({
          modelId: cfg.model, // e.g., "anthropic.claude-3-5-sonnet-20241022-v2:0"
          contentType: "application/json",
          accept: "application/json",
          body: JSON.stringify(payload),
        });

        const response = await client.send(command);
        const responseBody = JSON.parse(
          new TextDecoder().decode(response.body),
        );

        // Log cache usage for monitoring
        if (responseBody.usage) {
          console.log("Bedrock usage:", {
            input_tokens: responseBody.usage.input_tokens,
            cache_creation_input_tokens:
              responseBody.usage.cache_creation_input_tokens,
            cache_read_input_tokens: responseBody.usage.cache_read_input_tokens,
            output_tokens: responseBody.usage.output_tokens,
          });
        }

        const text = responseBody.content
          ?.filter((block: any) => block.type === "text")
          .map((block: any) => block.text)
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
          model: cfg.model,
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
          },
        );

        if (!res.ok) {
          const errorText = await res.text();
          console.error("Krutrim API Error:", errorText);
          throw new Error("Krutrim API request failed");
        }

        const json = await res.json();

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
