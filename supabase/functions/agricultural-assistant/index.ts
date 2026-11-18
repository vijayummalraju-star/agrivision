import { handleCors, jsonResponse } from "../_shared/cors.ts";
import { requireUser } from "../_shared/auth.ts";
import { enforceRateLimit } from "../_shared/rateLimit.ts";
import {
  errorResponse,
  internalErrorResponse,
  knownErrorResponse,
  methodNotAllowed,
  readJsonBody,
} from "../_shared/errors.ts";
import { completeChat } from "../_shared/aiProvider.ts";
import {
  AGRICULTURAL_CHAT_SYSTEM_INSTRUCTION,
  detectPromptInjection,
  sanitizeUserText,
} from "../_shared/promptInjection.ts";
import { agriculturalAssistantRequestSchema } from "../_shared/schemas.ts";

const HISTORY_LIMIT = 20;

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== "POST") return methodNotAllowed();

  try {
    const { user, client } = await requireUser(req);

    const body = await readJsonBody(req);
    if (!body.ok) return body.response;
    const parsed = agriculturalAssistantRequestSchema.safeParse(body.value);
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", 400, "Invalid request", {
        details: parsed.error.flatten(),
      });
    }

    const message = sanitizeUserText(parsed.data.message);
    if (detectPromptInjection(message)) {
      return errorResponse("PROMPT_REJECTED", 400, "Message rejected for safety review");
    }

    await enforceRateLimit(user.id, "agricultural_assistant");

    let conversationId = parsed.data.conversationId;
    if (!conversationId) {
      const title = message.slice(0, 60) || "Agricultural chat";
      const { data: conv, error: convErr } = await client
        .from("conversations")
        .insert({ user_id: user.id, title })
        .select("id")
        .single();
      if (convErr) throw convErr;
      conversationId = conv.id;
    } else {
      const { data: conv } = await client
        .from("conversations")
        .select("id")
        .eq("id", conversationId)
        .maybeSingle();
      if (!conv) {
        return errorResponse("CONVERSATION_NOT_FOUND", 404, "Conversation not found");
      }
    }

    const { data: history, error: histErr } = await client
      .from("chat_messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(HISTORY_LIMIT);

    if (histErr) throw histErr;

    const contextPrefix = parsed.data.plantContext
      ? `\n[Context: crop=${parsed.data.plantContext.crop ?? "unknown"}, plant=${parsed.data.plantContext.plantName ?? "unknown"}]\n`
      : "";

    const messages = [
      ...(history ?? []).map((m) => ({
        role: m.role as "user" | "assistant" | "system",
        content: m.content,
      })),
      { role: "user" as const, content: contextPrefix + message },
    ];

    const { text, provider, model } = await completeChat({
      systemInstruction: AGRICULTURAL_CHAT_SYSTEM_INSTRUCTION,
      messages,
    });

    const { error: insertUserErr } = await client.from("chat_messages").insert([
      {
        conversation_id: conversationId,
        role: "user",
        content: message,
      },
      {
        conversation_id: conversationId,
        role: "assistant",
        content: text,
        metadata: { provider, model },
      },
    ]);
    if (insertUserErr) throw insertUserErr;

    await client
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId);

    return jsonResponse({
      conversationId,
      reply: text,
      model: { provider, name: model },
    });
  } catch (err) {
    const known = knownErrorResponse(err);
    if (known) return known;
    console.error("agricultural-assistant error", err);
    return internalErrorResponse();
  }
});