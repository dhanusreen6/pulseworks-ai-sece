import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import test from "node:test";
import Task from "../src/models/Task.js";
import aiRouter from "../src/routes/ai.js";

async function withServer(app, callback) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    return await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/ai", aiRouter);
  return app;
}

test("AI analysis sends the submitted prompt to Gemini and returns its response", async (t) => {
  const originalApiKey = process.env.GEMINI_API_KEY;
  const originalFind = Task.find;
  const originalFetch = globalThis.fetch;
  let geminiRequest;

  process.env.GEMINI_API_KEY = "test-api-key";
  Task.find = async () => [];
  globalThis.fetch = async (input, init) => {
    geminiRequest = {
      url: String(input),
      body: JSON.parse(init.body),
    };

    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              role: "model",
              parts: [{ text: "Mock AI analysis" }],
            },
            finishReason: "STOP",
            index: 0,
          },
        ],
      }),
      { headers: { "content-type": "application/json" } }
    );
  };

  t.after(() => {
    Task.find = originalFind;
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
  });

  await withServer(createApp(), async (url) => {
    const response = await originalFetch(`${url}/api/ai/analyse`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt: "Summarize the project risks." }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.analysis, "Mock AI analysis");
    assert.deepEqual(body.tasks, []);
    assert.match(
      geminiRequest.body.contents[0].parts[0].text,
      /Summarize the project risks\./
    );
  });
});

test("AI analysis requires a non-empty prompt", async () => {
  await withServer(createApp(), async (url) => {
    const response = await fetch(`${url}/api/ai/analyse`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt: "   " }),
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      message: "A prompt is required.",
    });
  });
});
