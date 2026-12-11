import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import morgan from "morgan";
import { createServer } from "node:http";
import { Server } from "socket.io";

import logger from "./config/logger.js";
import taskRouter from "./routes/tasks.js";
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js";
import aiRouter from "./routes/ai.js";
import workspaceRouter from "./routes/workspaces.js";

import { requireAuth } from "./middleware/auth.js";
import socketAuth from "./sockets/socketAuth.js";
import socketHandler from "./sockets/socketHandler.js";
import workspaceHandler from "./sockets/workspaceHandler.js";

const app = express();
const frontendOrigins = [
    ...new Set(
        ["http://localhost:5173", process.env.FRONTEND_URL].filter(Boolean)
    ),
];

// Middlewares
app.use(express.json());

app.use(
    cors({
        origin: frontendOrigins,
        credentials: true,
    })
);

// Request Logger
const requestLogFormat =
    process.env.NODE_ENV === "production" ? "combined" : "dev";
const requestLogStream = {
    write: (message) => logger.info(message.trim()),
};
app.use(morgan(requestLogFormat, { stream: requestLogStream }));

// Health Check
app.get("/api/health", (req, res) => {
    res.json({
        application: "PulseWorks AI",
        status: "running",
    });
});

// Home Route
app.get("/", (req, res) => {
    res.json({
        Name: "Arun",
    });
});

// Public Routes
app.use("/api/auth", authRouter);

// Protected Routes
app.use("/api/tasks", requireAuth, taskRouter);
app.use("/api/workspaces", requireAuth, workspaceRouter);
app.use("/api/users", requireAuth, userRouter);
app.use("/api/ai", requireAuth, aiRouter);

const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: frontendOrigins,
        credentials: true,
    },
});
app.set("io", io);
io.use(socketAuth);
socketHandler(io);
workspaceHandler(io);

// MongoDB Connection
mongoose
    .connect(process.env.MONGO_URL || "mongodb://localhost:27017/Pulseworksai")
    .then(() => {
        logger.info("MongoDB connected");

        const port = Number(process.env.PORT) || 3001;
        httpServer.listen(port, () => {
            logger.info("API and Socket.IO server started", { port });
        });
    })
    .catch((error) => {
        logger.error("Could not start the application", {
            errorName: error.name,
            errorMessage: error.message,
        });
        process.exit(1);
    });