import mongoose from "mongoose";
import logger from "../config/logger.js";
import Workspace from "../models/workspace.js";
import {
  addUserSocket,
  removeUserSocket,
} from "../wsUserMap.js";

const workspaceRoomPrefix = "workspace:";

function acknowledge(socket, callback, response) {
  if (typeof callback === "function") {
    callback(response);
    return;
  }

  socket.emit("workspace_response", response);
}

async function canAccessWorkspace(workspaceId, userId) {
  if (
    typeof workspaceId !== "string" ||
    !mongoose.isValidObjectId(workspaceId)
  ) {
    return false;
  }

  return Boolean(
    await Workspace.exists({
      _id: workspaceId,
      $or: [{ owner: userId }, { members: userId }],
    })
  );
}

const workspaceHandler = (io) => {
  io.on("connection", (socket) => {
    const userId = socket.user?.id;

    if (typeof userId !== "string" || !userId) {
      socket.disconnect(true);
      return;
    }

    addUserSocket(userId, socket.id);

    socket.on("join_workspace", async (payload, callback) => {
      const workspaceId = payload?.workspaceId;

      try {
        if (!(await canAccessWorkspace(workspaceId, userId))) {
          acknowledge(socket, callback, {
            success: false,
            message: "Workspace not found or access denied.",
          });
          return;
        }

        for (const room of socket.rooms) {
          if (room.startsWith(workspaceRoomPrefix)) {
            await socket.leave(room);
          }
        }

        await socket.join(`${workspaceRoomPrefix}${workspaceId}`);
        logger.info("Socket joined workspace", { workspaceId });
        acknowledge(socket, callback, { success: true, workspaceId });
      } catch (error) {
        logger.error("Workspace socket join failed", {
          errorName: error.name,
          errorMessage: error.message,
          workspaceId,
        });
        acknowledge(socket, callback, {
          success: false,
          message: "Unable to join workspace.",
        });
      }
    });

    socket.on("leave_workspace", async (payload, callback) => {
      const workspaceId = payload?.workspaceId;

      if (
        typeof workspaceId !== "string" ||
        !mongoose.isValidObjectId(workspaceId)
      ) {
        acknowledge(socket, callback, {
          success: false,
          message: "A valid workspace ID is required.",
        });
        return;
      }

      try {
        await socket.leave(`${workspaceRoomPrefix}${workspaceId}`);
        logger.info("Socket left workspace", { workspaceId });
        acknowledge(socket, callback, { success: true, workspaceId });
      } catch (error) {
        logger.error("Workspace socket leave failed", {
          errorName: error.name,
          errorMessage: error.message,
          workspaceId,
        });
        acknowledge(socket, callback, {
          success: false,
          message: "Unable to leave workspace.",
        });
      }
    });

    socket.on("disconnect", () => {
      removeUserSocket(userId, socket.id);
    });
  });
};

export default workspaceHandler;
