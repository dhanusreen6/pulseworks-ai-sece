import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import Task from "../src/models/Task.js";
import Workspace from "../src/models/workspace.js";
import { requireAuth } from "../src/middleware/auth.js";
import taskRouter from "../src/routes/tasks.js";
import workspaceRouter from "../src/routes/workspaces.js";
import { addUserSocket, removeUserSocket } from "../src/wsUserMap.js";

const userId = "65f000000000000000000001";
const workspaceId = "65f000000000000000000002";
const otherWorkspaceId = "65f000000000000000000003";
const taskId = "65f000000000000000000004";
const testSecret = "workspace-test-secret";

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

function createApp(io) {
  const app = express();
  app.use(express.json());
  if (io) app.set("io", io);
  app.use("/api/workspaces", requireAuth, workspaceRouter);
  app.use("/api/tasks", requireAuth, taskRouter);
  return app;
}

function createBroadcaster() {
  const events = [];
  return {
    events,
    to(room) {
      return {
        emit(eventName, payload) {
          events.push({ room, eventName, payload });
        },
      };
    },
  };
}

function authHeaders() {
  return {
    authorization: `Bearer ${jwt.sign({ id: userId }, testSecret)}`,
    "content-type": "application/json",
  };
}

test("workspace list and creation use the authenticated user as owner", async (t) => {
  const originalSecret = process.env.JWT_SECRET;
  const originalFind = Workspace.find;
  const originalCreate = Workspace.create;
  const io = createBroadcaster();
  process.env.JWT_SECRET = testSecret;
  addUserSocket(userId, "workspace-test-socket");
  t.after(() => {
    Workspace.find = originalFind;
    Workspace.create = originalCreate;
    removeUserSocket(userId, "workspace-test-socket");
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  Workspace.find = (filter) => {
    assert.deepEqual(filter, {
      $or: [{ owner: userId }, { members: userId }],
    });
    return {
      sort: async () => [
        {
          _id: workspaceId,
          name: "Team",
          owner: userId,
          members: [userId],
          toObject() {
            return {
              _id: workspaceId,
              name: "Team",
              owner: userId,
              members: [userId],
            };
          },
        },
      ],
    };
  };
  Workspace.create = async (fields) => ({
    toObject: () => ({ _id: workspaceId, ...fields }),
  });

  await withServer(createApp(io), async (url) => {
    const listResponse = await fetch(`${url}/api/workspaces`, {
      headers: authHeaders(),
    });
    const workspaces = await listResponse.json();
    assert.equal(listResponse.status, 200);
    assert.equal(workspaces[0].role, "Owner");

    const createResponse = await fetch(`${url}/api/workspaces`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ name: " New team " }),
    });
    const createdWorkspace = await createResponse.json();
    assert.equal(createResponse.status, 201);
    assert.equal(createdWorkspace.name, "New team");
    assert.equal(createdWorkspace.owner, userId);
    assert.deepEqual(createdWorkspace.members, [userId]);
    assert.equal(createdWorkspace.role, "Owner");
    assert.equal(io.events[0].eventName, "workspace_created");
    assert.deepEqual(io.events[0].room, ["workspace-test-socket"]);
    assert.equal(io.events[0].payload._id, workspaceId);
  });
});

test("task create, update, and delete broadcast only to their workspace room", async (t) => {
  const originalSecret = process.env.JWT_SECRET;
  const originalExists = Workspace.exists;
  const originalCreate = Task.create;
  const originalUpdate = Task.findOneAndUpdate;
  const originalDelete = Task.findOneAndDelete;
  const io = createBroadcaster();
  const task = {
    _id: taskId,
    workspaceId,
    title: "Initial title",
    owner: "Dhanu",
    status: "To do",
    description: "",
  };
  process.env.JWT_SECRET = testSecret;
  Workspace.exists = async ({ _id }) => _id === workspaceId;
  Task.create = async () => task;
  Task.findOneAndUpdate = async () => ({ ...task, title: "Updated title" });
  Task.findOneAndDelete = async () => task;
  t.after(() => {
    Workspace.exists = originalExists;
    Task.create = originalCreate;
    Task.findOneAndUpdate = originalUpdate;
    Task.findOneAndDelete = originalDelete;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  await withServer(createApp(io), async (url) => {
    const createResponse = await fetch(`${url}/api/tasks`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ ...task, workspaceId }),
    });
    assert.equal(createResponse.status, 201);

    const updateResponse = await fetch(`${url}/api/tasks/${taskId}`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ workspaceId, title: "Updated title" }),
    });
    assert.equal(updateResponse.status, 200);

    const deleteResponse = await fetch(
      `${url}/api/tasks/${taskId}?workspaceId=${workspaceId}`,
      { method: "DELETE", headers: authHeaders() }
    );
    assert.equal(deleteResponse.status, 200);
  });

  assert.deepEqual(
    io.events.map(({ room, eventName }) => [room, eventName]),
    [
      [`workspace:${workspaceId}`, "task_created"],
      [`workspace:${workspaceId}`, "task_updated"],
      [`workspace:${workspaceId}`, "task_deleted"],
    ]
  );
  assert.equal(io.events[2].payload.taskId, taskId);
});

test("task queries require membership and stay scoped to the selected workspace", async (t) => {
  const originalSecret = process.env.JWT_SECRET;
  const originalExists = Workspace.exists;
  const originalFind = Task.find;
  process.env.JWT_SECRET = testSecret;
  t.after(() => {
    Workspace.exists = originalExists;
    Task.find = originalFind;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  let taskFindCalls = 0;
  Workspace.exists = async ({ _id }) => _id === workspaceId;
  Task.find = (filter) => {
    taskFindCalls += 1;
    assert.deepEqual(filter, { workspaceId });
    return { sort: async () => [{ _id: "task-1", workspaceId }] };
  };

  await withServer(createApp(), async (url) => {
    const deniedResponse = await fetch(
      `${url}/api/tasks?workspaceId=${otherWorkspaceId}`,
      { headers: authHeaders() }
    );
    assert.equal(deniedResponse.status, 404);
    assert.equal(taskFindCalls, 0);

    const allowedResponse = await fetch(
      `${url}/api/tasks?workspaceId=${workspaceId}`,
      { headers: authHeaders() }
    );
    assert.equal(allowedResponse.status, 200);
    assert.deepEqual(await allowedResponse.json(), [
      { _id: "task-1", workspaceId },
    ]);
    assert.equal(taskFindCalls, 1);
  });
});
