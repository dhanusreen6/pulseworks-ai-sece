import { Router } from "express";
import mongoose from "mongoose";
import logger from "../config/logger.js";
import User from "../models/User.js";
import Workspace from "../models/workspace.js";
import { getUserSockets } from "../wsUserMap.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const workspaces = await Workspace.find({
      $or: [{ owner: req.user.userId }, { members: req.user.userId }],
    }).sort({ createdAt: 1 });

    return res.json(
      workspaces.map((workspace) => ({
        ...workspace.toObject(),
        role:
          workspace.owner.toString() === req.user.userId ? "Owner" : "Member",
      }))
    );
  } catch (error) {
    logger.error("Workspace list failed", {
      errorName: error.name,
      errorMessage: error.message,
    });
    return res.status(500).json({ message: "Unable to load workspaces." });
  }
});

router.post("/", async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";

  if (!name) {
    return res.status(400).json({ message: "Workspace name is required." });
  }

  try {
    const workspace = await Workspace.create({
      name,
      owner: req.user.userId,
      members: [req.user.userId],
    });

    logger.info("Workspace created", { workspaceId: workspace._id });
    const workspaceResponse = {
      ...workspace.toObject(),
      role: "Owner",
    };
    const userSockets = getUserSockets(req.user.userId);
    if (userSockets.size > 0) {
      req.app
        .get("io")
        ?.to([...userSockets])
        .emit("workspace_created", workspaceResponse);
    }

    return res.status(201).json(workspaceResponse);
  } catch (error) {
    logger.error("Workspace creation failed", {
      errorName: error.name,
      errorMessage: error.message,
    });
    return res.status(500).json({ message: "Unable to create workspace." });
  }
});

router.get("/:workspaceId/members", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.workspaceId)) {
    return res.status(404).json({ message: "Workspace not found." });
  }

  try {
    const workspace = await Workspace.findOne({
      _id: req.params.workspaceId,
      $or: [{ owner: req.user.userId }, { members: req.user.userId }],
    });

    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const memberIds = new Set([
      workspace.owner.toString(),
      ...workspace.members.map((memberId) => memberId.toString()),
    ]);
    const users = await User.find({ _id: { $in: [...memberIds] } }).select(
      "username email role"
    );

    return res.json(
      users.map((user) => ({
        _id: user._id,
        name: user.username,
        email: user.email,
        role:
          workspace.owner.toString() === user._id.toString()
            ? "Owner"
            : "Member",
      }))
    );
  } catch (error) {
    logger.error("Workspace members lookup failed", {
      errorName: error.name,
      errorMessage: error.message,
      workspaceId: req.params.workspaceId,
    });
    return res.status(500).json({ message: "Unable to load workspace members." });
  }
});

export default router;
