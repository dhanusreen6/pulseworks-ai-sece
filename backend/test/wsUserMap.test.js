import assert from "node:assert/strict";
import test from "node:test";
import {
  addUserSocket,
  getUserSockets,
  removeUserSocket,
} from "../src/wsUserMap.js";
import wsUserMap from "../src/wsUserMap.js";

test("user socket map keeps multiple connections and removes empty entries", () => {
  wsUserMap.clear();

  addUserSocket("user-1", "socket-1");
  addUserSocket("user-1", "socket-2");

  assert.deepEqual(
    [...getUserSockets("user-1")].sort(),
    ["socket-1", "socket-2"]
  );

  removeUserSocket("user-1", "socket-1");
  assert.deepEqual([...getUserSockets("user-1")], ["socket-2"]);

  removeUserSocket("user-1", "socket-2");
  assert.equal(wsUserMap.has("user-1"), false);
  assert.equal(getUserSockets("user-1").size, 0);
});
