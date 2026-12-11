import assert from "node:assert/strict";
import { once } from "node:events";
import test, { describe } from "node:test";
import bcrypt from "bcrypt";
import express from "express";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import authRouter from "../src/routes/auth.js";
import { requireAuth } from "../src/middleware/auth.js";

const testSecret = "auth-test-secret";

function expect(actual) {
  return {
    toBe(expected) {
      assert.equal(actual, expected);
    },
    toEqual(expected) {
      assert.deepEqual(actual, expected);
    },
  };
}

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
  app.use("/api/auth", authRouter);
  app.get("/protected", requireAuth, (req, res) => {
    res.json({ userId: req.user.userId });
  });
  return app;
}

async function requestProtected(t, headers = {}) {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = testSecret;
  t.after(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  });

  return withServer(createApp(), async (url) => {
    const response = await fetch(`${url}/protected`, { headers });
    return { status: response.status, body: await response.json() };
  });
}

test("login returns a JWT and preserves bearer and cookie authentication", async (t) => {
  const originalSecret = process.env.JWT_SECRET;
  const originalFindOne = User.findOne;
  const password = "local-test-password";
  const passwordHash = await bcrypt.hash(password, 10);
  const account = {
    _id: "65f000000000000000000001",
    username: "Dhanu",
    email: "dhanu@gmail.com",
    role: "member",
    passwordHash,
  };

  process.env.JWT_SECRET = testSecret;
  User.findOne = async ({ email }) => (email === account.email ? account : null);
  t.after(() => {
    User.findOne = originalFindOne;
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  });

  await withServer(createApp(), async (url) => {
    const rejectedLogin = await fetch(`${url}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: account.email, password: "incorrect-password" }),
    });
    assert.equal(rejectedLogin.status, 401);

    const response = await fetch(`${url}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "DHANU@gmail.com", password }),
    });
    const body = await response.json();
    const cookie = response.headers.get("set-cookie");

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.message, "Login successful");
    assert.equal(body.user.name, account.username);
    assert.equal(body.user.email, account.email);
    assert.equal(body.user.role, account.role);
    assert.equal(jwt.verify(body.token, testSecret).id, account._id);
    assert.match(cookie, /HttpOnly/i);

    const bearerResponse = await fetch(`${url}/protected`, {
      headers: { authorization: `Bearer ${body.token}` },
    });
    assert.equal(bearerResponse.status, 200);
    assert.deepEqual(await bearerResponse.json(), { userId: account._id });

    const cookieResponse = await fetch(`${url}/protected`, {
      headers: { cookie: cookie.split(";")[0] },
    });
    assert.equal(cookieResponse.status, 200);
    assert.deepEqual(await cookieResponse.json(), { userId: account._id });
  });
});

describe("Token Validation", () => {
  test("accepts a valid JWT token", async (t) => {
    const token = jwt.sign(
      { id: "65f000000000000000000001" },
      testSecret
    );
    const response = await requestProtected(t, {
      authorization: `Bearer ${token}`,
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: "65f000000000000000000001" });
  });

  test("rejects a token without a valid user id", async (t) => {
    const token = jwt.sign({ sub: "65f000000000000000000001" }, testSecret);
    const response = await requestProtected(t, {
      authorization: `Bearer ${token}`,
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Invalid authentication token.",
    });
  });

  test("rejects an unexpected authorization format", async (t) => {
    const response = await requestProtected(t, {
      authorization: "Basic not-a-bearer-token",
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Authorization header must use Bearer token format.",
    });
  });

  test("rejects a missing token", async (t) => {
    const response = await requestProtected(t);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Authentication required.",
    });
  });

  test("rejects an empty bearer token", async (t) => {
    const response = await requestProtected(t, { authorization: "Bearer " });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Authorization header must use Bearer token format.",
    });
  });

  test("rejects an expired token", async (t) => {
    const token = jwt.sign(
      { id: "65f000000000000000000001" },
      testSecret,
      { expiresIn: -1 }
    );
    const response = await requestProtected(t, {
      authorization: `Bearer ${token}`,
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Authentication token has expired.",
    });
  });

  test("rejects a malformed JWT token", async (t) => {
    const response = await requestProtected(t, {
      authorization: "Bearer not.a.valid.jwt",
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Invalid authentication token.",
    });
  });

  test("rejects a token with an invalid signature", async (t) => {
    const token = jwt.sign(
      { id: "65f000000000000000000001" },
      "different-test-secret"
    );
    const response = await requestProtected(t, {
      authorization: `Bearer ${token}`,
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Invalid authentication token.",
    });
  });
});
