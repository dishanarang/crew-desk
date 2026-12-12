import { anthropic } from "@ai-sdk/anthropic"
import { chat } from "@trigger.dev/sdk/ai"

// One durable task per conversation. With no `storage` set, the transcript is
// kept in the platform's default storage, keyed by chat id, and read back when
// a run continues or the page reloads.
export const chatAgent = chat.agent({
  id: "chat",
  // `streamText` comes from the run argument, not from `ai`, so the managed
  // options (system prompt, compaction, telemetry) apply.
  run: async ({ messages, signal, streamText }) =>
    streamText({
      model: anthropic("claude-sonnet-5-5"),
      messages,
      // Lets the Stop button halt generation on the server, not just in the UI.
      abortSignal: signal,
    }),
})
