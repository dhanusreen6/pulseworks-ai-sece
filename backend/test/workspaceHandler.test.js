import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import Workspace from "../src/models/workspace.js";
import {
  getUserSockets,
} from "../src/wsUserMap.js";
import socketAuth from "../src/sockets/socketAuth.js";
import workspaceHandler from "../src/sockets/workspaceHandler.js";

const userId = "65f000000000000000000001";
const workspaceId = "65f000000000000000000002";
const otherWorkspaceId = "65f000000000000000000003";
const testSecret = "socket-auth-test-secret";

function createSocket(user = { id: userId }) {
  const listeners = new Map();
  const rooms = new Set(["socket-1", `workspace:${otherWorkspaceId}`]);
  return {
    id: "socket-1",
    user,
    rooms,
    listeners,
    emitted: [],
    on(eventName, handler) {
      listeners.set(eventName, handler);
    },
    async join(room) {
      rooms.add(room);
    },
    async leave(room) {
      rooms.delete(room);
    },
    emit(eventName, payload) {
      this.emitted.push({ eventName, payload });
    },
    disconnect() {
      this.disconnected = true;
    },
  };
}

function connectSocket(socket) {
  let connectionHandler;
  const io = {
    on(eventName, handler) {
      if (eventName === "connection") connectionHandler = handler;
    },
  };

  workspaceHandler(io);
  connectionHandler(socket);
}

function callWithAcknowledgement(handler, payload) {
  return new Promise((resolve) => {
    handler(payload, resolve);
  });
}

test("workspace sockets may join only authorized workspace rooms", async (t) => {
  const originalExists = Workspace.exists;
  Workspace.exists = async ({ _id, $or }) =>
    _id === workspaceId &&
    $or.some((condition) => condition.owner === userId);
  t.after(() => {
    Workspace.exists = originalExists;
  });

  const socket = createSocket();
  connectSocket(socket);

  const denied = await callWithAcknowledgement(
    socket.listeners.get("join_workspace"),
    { workspaceId: otherWorkspaceId }
  );
  assert.equal(denied.success, false);
  assert.equal(socket.rooms.has(`workspace:${otherWorkspaceId}`), true);

  const joined = await callWithAcknowledgement(
    socket.listeners.get("join_workspace"),
    { workspaceId }
  );
  assert.deepEqual(joined, { success: true, workspaceId });
  assert.equal(socket.rooms.has(`workspace:${otherWorkspaceId}`), false);
  assert.equal(socket.rooms.has(`workspace:${workspaceId}`), true);
  assert.deepEqual([...getUserSockets(userId)], ["socket-1"]);

  const left = await callWithAcknowledgement(
    socket.listeners.get("leave_workspace"),
    { workspaceId }
  );
  assert.deepEqual(left, { success: true, workspaceId });
  assert.equal(socket.rooms.has(`workspace:${workspaceId}`), false);

  socket.listeners.get("disconnect")();
  assert.equal(getUserSockets(userId).size, 0);
});

test("workspace socket refuses connections without an authenticated user ID", () => {
  const socket = createSocket({});
  connectSocket(socket);
  assert.equal(socket.disconnected, true);
});

test("socket authentication verifies the same JWT used by protected APIs", (t) => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = testSecret;
  t.after(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  const token = jwt.sign({ id: userId }, testSecret);
  const socket = { handshake: { auth: { token } } };
  let authError;
  socketAuth(socket, (error) => {
    authError = error;
  });

  assert.equal(authError, undefined);
  assert.equal(socket.user.id, userId);

  let missingTokenError;
  socketAuth({ handshake: { auth: {} } }, (error) => {
    missingTokenError = error;
  });
  assert.match(missingTokenError.message, /Token missing/);
  assert.equal(missingTokenError.data.code, "TOKEN_MISSING");

  const expiredToken = jwt.sign({ id: userId }, testSecret, {
    expiresIn: -1,
  });
  let expiredTokenError;
  socketAuth(
    { handshake: { auth: { token: expiredToken } } },
    (error) => {
      expiredTokenError = error;
    }
  );
  assert.equal(expiredTokenError.message, "Authentication token has expired.");
  assert.equal(expiredTokenError.data.code, "TOKEN_EXPIRED");
});
