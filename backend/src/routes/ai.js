import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import logger from "../config/logger.js";
import Task from "../models/Task.js";

const router = Router();

router.post("/analyse", async (req, res) => {
  const userPrompt =
    typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";

  if (!userPrompt) {
    return res.status(400).json({
      message: "A prompt is required."
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      message: "AI service is not configured."
    });
  }

  try {
    // Get all team tasks
    const tasks = await Task.find();

    // Calculate task statistics
    const completedTasks = tasks.filter(
      task => task.status.toLowerCase() === "done"
    ).length;

    const inProgressTasks = tasks.filter(
      task => task.status.toLowerCase() === "in progress"
    ).length;

    const pendingTasks = tasks.filter(
      task => task.status.toLowerCase() === "to do"
    ).length;

    const totalTasks = tasks.length;

    const completionPercentage = totalTasks
      ? Math.round((completedTasks / totalTasks) * 100)
      : 0;

    const statistics = {
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      completionPercentage
    };

    // Prepare task descriptions
    const descriptions = tasks.map(task => ({
      title: task.title,
      owner: task.owner,
      status: task.status,
      description: task.description || ""
    }));

    // Create AI prompt
    const taskContext = tasks.length
      ? `
        Relevant workspace task context:
        Statistics: ${JSON.stringify(statistics)}
        Tasks: ${JSON.stringify(descriptions)}
      `
      : "";
    const prompt = `
      Respond to the user's request. Use the workspace task context only when it is relevant, and do not ignore or replace the user's request.

      User request:
      ${userPrompt}

      ${taskContext}
    `;

    // Connect to Gemini
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const result = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    return res.json({
      success: true,
      message: "AI analysis generated successfully",
      statistics,
      tasks: descriptions,
      analysis: result.text
    });

  } catch (error) {
    logger.error("AI analysis failed", {
      errorName: error.name,
      errorMessage: error.message,
    });

    return res.status(500).json({
      message: "Unable to analyse the tasks."
    });
  }
});

export default router;