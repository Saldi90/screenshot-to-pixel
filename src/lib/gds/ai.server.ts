// Server-only wrapper around the Lovable AI Gateway for agent work. Prompts never leave the server.
import { streamResponse, type ResponsesEvent } from "@lovable.dev/ai-gateway";
import type { AiModelId } from "./constants";

export type JsonSchemaFormat = { name: string; schema: Record<string, unknown> };

export type AiResult = {
  text: string;
  refusal: string;
  inputTokens: number;
  outputTokens: number;
  runId: string | null;
};

async function consume(stream: AsyncIterable<ResponsesEvent> & { runId?: string }): Promise<AiResult> {
  let text = "";
  let refusal = "";
  let inputTokens = 0;
  let outputTokens = 0;
  for await (const ev of stream) {
    if (ev.type === "response.output_text.delta") text += ev.delta;
    else if (ev.type === "response.refusal.delta") refusal += ev.delta;
    else if (ev.type === "response.completed" || ev.type === "response.incomplete") {
      const usage = ev.response.usage;
      if (usage) {
        inputTokens = usage.input_tokens;
        outputTokens = usage.output_tokens;
      }
    } else if (ev.type === "response.failed") {
      throw new Error(ev.response.error?.message ?? "Model gagal menghasilkan jawaban.");
    }
  }
  return { text, refusal, inputTokens, outputTokens, runId: stream.runId ?? null };
}

/** Runs one model call to completion (streamed, read to the end on the server). */
export async function runModel(opts: {
  model: string;
  instructions: string;
  input: string;
  schema?: JsonSchemaFormat;
}): Promise<AiResult> {
  const text = opts.schema
    ? { format: { type: "json_schema" as const, name: opts.schema.name, schema: opts.schema.schema, strict: true } }
    : undefined;
  const model = (opts.model === "openai/gpt-5.6-luna" ? opts.model : "openai/gpt-6-astra") satisfies AiModelId;
  if (model === "openai/gpt-5.6-luna") {
    const stream = await streamResponse({
      model: "openai/gpt-5.6-luna",
      instructions: opts.instructions,
      input: opts.input,
      reasoning: { effort: "low" },
      ...(text ? { text } : {}),
    });
    return consume(stream);
  }
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: opts.instructions,
    input: opts.input,
    reasoning: { effort: "low" },
    ...(text ? { text } : {}),
  });
  return consume(stream);
}

export const PLAN_SCHEMA: JsonSchemaFormat = {
  name: "project_plan",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["project_name", "objective", "strategy", "acceptance_criteria", "deliverables", "clarifying_question", "tasks"],
    properties: {
      project_name: { type: "string" },
      objective: { type: "string" },
      strategy: { type: "string" },
      acceptance_criteria: { type: "string" },
      clarifying_question: { type: ["string", "null"] },
      deliverables: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["type", "quantity", "description"],
          properties: { type: { type: "string" }, quantity: { type: "integer" }, description: { type: "string" } },
        },
      },
      tasks: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["ref", "title", "role_code", "instruction", "expected_output", "required_tool", "priority", "due_in_days", "depends_on"],
          properties: {
            ref: { type: "string" },
            title: { type: "string" },
            role_code: { type: "string" },
            instruction: { type: "string" },
            expected_output: { type: "string" },
            required_tool: {
              type: "string",
              enum: ["text", "web_research", "image_generation", "video_generation", "video_editing", "voice", "audio", "publishing"],
            },
            priority: { type: "integer" },
            due_in_days: { type: "integer" },
            depends_on: { type: "array", items: { type: "string" } },
          },
        },
      },
    },
  },
};

export const REVIEW_SCHEMA: JsonSchemaFormat = {
  name: "qc_review",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["approved", "score", "feedback"],
    properties: {
      approved: { type: "boolean" },
      score: { type: "integer" },
      feedback: { type: "string" },
    },
  },
};
