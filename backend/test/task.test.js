import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import jwt from "jsonwebtoken";
import test from "node:test";
import { requireAuth } from "../src/middleware/auth.js";
import Task from "../src/models/Task.js";
import Workspace from "../src/models/workspace.js";
import taskRouter from "../src/routes/tasks.js";

const userId = "65f000000000000000000001";
const workspaceId = "65f000000000000000000002";
const testSecret = "task-api-test-secret";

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
  app.use("/api/tasks", requireAuth, taskRouter);
  return app;
}

function authHeaders() {
  return {
    authorization: `Bearer ${jwt.sign({ id: userId }, testSecret)}`,
    "content-type": "application/json",
  };
}

async function withTaskApi(t, callback) {
  const originalSecret = process.env.JWT_SECRET;
  const originalWorkspaceExists = Workspace.exists;
  const originalTaskCreate = Task.create;

  process.env.JWT_SECRET = testSecret;
  Workspace.exists = async ({ _id }) => _id === workspaceId;
  Task.create = async (fields) => {
    const task = new Task(fields);
    await task.validate();
    return task;
  };

  t.after(() => {
    Workspace.exists = originalWorkspaceExists;
    Task.create = originalTaskCreate;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  return withServer(createApp(), callback);
}

test("task creation returns HTTP 400 when title is missing", async (t) => {
  await withTaskApi(t, async (url) => {
    const response = await fetch(`${url}/api/tasks`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ owner: "user-123", workspaceId }),
    });

    assert.equal(response.status, 400);
  });
});

test('task creation returns HTTP 400 when title is an empty string', async (t) => {
  await withTaskApi(t, async (url) => {
    const response = await fetch(`${url}/api/tasks`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ title: "", owner: "user-123", workspaceId }),
    });

    assert.equal(response.status, 400);
  });
});
