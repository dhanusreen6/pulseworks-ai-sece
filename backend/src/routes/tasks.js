import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import logger from "../config/logger.js";
import Task from "../models/Task.js";
import Workspace from "../models/workspace.js";
import {
  isCloudinaryConfigured,
  uploadTaskImage,
} from "../services/cloudinary.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      return callback(new Error("Only image files are allowed."));
    }

    return callback(null, true);
  },
});

function parseTaskImage(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(400).json({ message: error.message });
    }

    return next();
  });
}

async function userCanAccessWorkspace(workspaceId, userId) {
  if (!mongoose.isValidObjectId(workspaceId)) {
    return false;
  }

  return Boolean(
    await Workspace.exists({
      _id: workspaceId,
      $or: [{ owner: userId }, { members: userId }],
    })
  );
}

function getTaskWorkspaceId(req) {
  return req.query.workspaceId || req.body?.workspaceId;
}

function emitTaskEvent(req, eventName, workspaceId, task, taskId) {
  const io = req.app.get("io");
  if (!io) return;

  const payload = { workspaceId: String(workspaceId) };
  if (task) {
    payload.task = typeof task.toObject === "function" ? task.toObject() : task;
  }
  if (taskId) {
    payload.taskId = String(taskId);
  }

  io.to(`workspace:${workspaceId}`).emit(eventName, payload);
}

router.get("/", async (req, res) => {
  const { workspaceId } = req.query;

  if (!workspaceId) {
    return res.status(400).json({ message: "Workspace ID is required." });
  }

  try {
    if (!(await userCanAccessWorkspace(workspaceId, req.user.userId))) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const tasks = await Task.find({ workspaceId }).sort({ createdAt: -1 });
    return res.json(tasks);
  } catch (error) {
    logger.error("Task list failed", {
      errorName: error.name,
      errorMessage: error.message,
      workspaceId,
    });
    return res.status(500).json({ message: "Unable to load tasks." });
  }
});

router.get("/:id", async (req, res) => {
  const { workspaceId } = req.query;

  if (!workspaceId) {
    return res.status(400).json({ message: "Workspace ID is required." });
  }

  if (
    !mongoose.isValidObjectId(req.params.id) ||
    !mongoose.isValidObjectId(workspaceId)
  ) {
    return res.status(404).json({ message: "Task not found." });
  }

  try {
    if (!(await userCanAccessWorkspace(workspaceId, req.user.userId))) {
      return res.status(404).json({ message: "Task not found." });
    }

    const task = await Task.findOne({
      _id: req.params.id,
      workspaceId,
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    return res.json(task);
  } catch (error) {
    logger.error("Task lookup failed", {
      errorName: error.name,
      errorMessage: error.message,
      workspaceId,
    });
    return res.status(500).json({ message: "Unable to load task." });
  }
});

router.post("/", parseTaskImage, async (req, res) => {
  const workspaceId = getTaskWorkspaceId(req);

  try {
    if (!(await userCanAccessWorkspace(workspaceId, req.user.userId))) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const image = req.file
      ? await uploadTaskImageIfConfigured(req.file)
      : {};
    const task = await Task.create({
      title: req.body.title,
      owner: req.body.owner,
      status: req.body.status,
      description: req.body.description,
      workspaceId,
      ...image,
    });

    logger.info("Task created", { taskId: task._id, workspaceId });
    emitTaskEvent(req, "task_created", workspaceId, task);
    return res.status(201).json(task);
  } catch (error) {
    logger.error("Task creation failed", {
      errorName: error.name,
      errorMessage: error.message,
      workspaceId,
    });
    const statusCode =
      error.statusCode || (error.name === "ValidationError" ? 400 : 500);
    return res.status(statusCode).json({ message: error.message });
  }
});

router.put("/:id", parseTaskImage, async (req, res) => {
  const workspaceId = getTaskWorkspaceId(req);

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "Task not found." });
  }

  try {
    if (!(await userCanAccessWorkspace(workspaceId, req.user.userId))) {
      return res.status(404).json({ message: "Task not found." });
    }

    const image = req.file
      ? await uploadTaskImageIfConfigured(req.file)
      : {};
    const fields = {
      title: req.body.title,
      owner: req.body.owner,
      status: req.body.status,
      description: req.body.description,
      ...image,
    };
    Object.keys(fields).forEach((key) => {
      if (fields[key] === undefined) {
        delete fields[key];
      }
    });

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, workspaceId },
      { $set: fields },
      { returnDocument: "after", runValidators: true }
    );

    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    logger.info("Task updated", { taskId: task._id, workspaceId });
    emitTaskEvent(req, "task_updated", workspaceId, task);
    return res.json({ message: "Updated successfully", task });
  } catch (error) {
    logger.error("Task update failed", {
      errorName: error.name,
      errorMessage: error.message,
      workspaceId,
    });
    const statusCode =
      error.statusCode || (error.name === "ValidationError" ? 400 : 500);
    return res.status(statusCode).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  const { workspaceId } = req.query;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "Task not found." });
  }

  try {
    if (!(await userCanAccessWorkspace(workspaceId, req.user.userId))) {
      return res.status(404).json({ message: "Task not found." });
    }

    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      workspaceId,
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    logger.info("Task deleted", { taskId: task._id, workspaceId });
    emitTaskEvent(req, "task_deleted", workspaceId, null, task._id);
    return res.json({ message: "Task deleted successfully" });
  } catch (error) {
    logger.error("Task deletion failed", {
      errorName: error.name,
      errorMessage: error.message,
      workspaceId,
    });
    return res.status(500).json({ message: "Unable to delete task." });
  }
});

export default router;

async function uploadTaskImageIfConfigured(file) {
  if (!isCloudinaryConfigured()) {
    const error = new Error(
      "Image uploads require CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
    error.statusCode = 503;
    throw error;
  }

  return uploadTaskImage(file);
}
