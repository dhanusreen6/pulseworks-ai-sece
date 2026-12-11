import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import Task from "../src/models/Task.js";

const validTaskData = () => ({
  title: "Review sprint goals",
  owner: "user-123",
  workspaceId: new mongoose.Types.ObjectId(),
  description: "Confirm the sprint priorities.",
  imageUrl: "https://example.com/task.png",
  imagePublicId: "tasks/task-image",
});;

test("creates and validates a task with valid schema data", async () => {
  const task = new Task(validTaskData());

  await task.validate();

  assert.equal(task.title, "Review sprint goals");
  assert.equal(task.owner, "user-123");
  assert.ok(task.workspaceId instanceof mongoose.Types.ObjectId);
  assert.equal(task.description, "Confirm the sprint priorities.");
  assert.equal(task.imageUrl, "https://example.com/task.png");
  assert.equal(task.imagePublicId, "tasks/task-image");
  assert.equal(Task.schema.path("workspaceId").options.ref, "Workspace");
});

test("requires title, owner, and workspaceId", async () => {
  for (const field of ["title", "owner", "workspaceId"]) {
    const data = validTaskData();
    delete data[field];
    const task = new Task(data);

    await assert.rejects(task.validate(), (error) => {
      assert.equal(error.name, "ValidationError");
      assert.equal(error.errors[field].kind, "required");
      return true;
    });
  }
});

test("rejects a title that is empty after trimming", async () => {
  const task = new Task({ ...validTaskData(), title: "   " });

  await assert.rejects(task.validate(), (error) => {
    assert.equal(error.errors.title.kind, "required");
    return true;
  });
});

test("rejects statuses outside the task status enum", async () => {
  const task = new Task({ ...validTaskData(), status: "Blocked" });

  await assert.rejects(task.validate(), (error) => {
    assert.equal(error.errors.status.kind, "enum");
    return true;
  });
});

test("applies default status and image fields", async () => {
  const task = new Task({
    title: "Review sprint goals",
    owner: "user-123",
    workspaceId: new mongoose.Types.ObjectId(),
  });

  await task.validate();

  assert.equal(task.status, "To do");
  assert.equal(task.imageUrl, "");
  assert.equal(task.imagePublicId, "");
});

test("casts compatible values and rejects values with invalid field types", async () => {
  const task = new Task({
    ...validTaskData(),
    title: 42,
    workspaceId: "not-an-object-id",
  });

  assert.equal(task.title, "42");
  await assert.rejects(task.validate(), (error) => {
    assert.equal(error.errors.workspaceId.name, "CastError");
    return true;
  });

  const invalidTitle = new Task({ ...validTaskData(), title: { nested: true } });
  await assert.rejects(invalidTitle.validate(), (error) => {
    assert.equal(error.errors.title.name, "CastError");
    return true;
  });
});
