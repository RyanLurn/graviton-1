#!/usr/bin/env node
import { groq } from "@ai-sdk/groq";
import { runAgentTUI } from "@ai-sdk/tui";
import { ToolLoopAgent, tool } from "ai";
import { z } from "zod";

const agent = new ToolLoopAgent({
  model: groq("openai/gpt-oss-120b"),
  instructions:
    "You are Graviton, a terminal coding assistant. This is a smoke test build: " +
    "you only have a dummy 'ping' tool right now. Use it if asked to ping.",
  tools: {
    ping: tool({
      description:
        "A dummy tool that echoes back a message. Used to smoke-test the agent loop.",
      inputSchema: z.object({
        message: z.string().describe("Message to echo back"),
      }),
      execute: async ({ message }) => {
        return {
          pong: message,
          timestamp: new Date().toISOString(),
        };
      },
    }),
  },
});

await runAgentTUI({
  title: "Graviton (gvt) — smoke test",
  agent,
});
