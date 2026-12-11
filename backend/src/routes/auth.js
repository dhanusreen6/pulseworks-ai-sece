import { Router } from "express";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import jwt from "jsonwebtoken";
import logger from "../config/logger.js";
import {
  clearAuthCookie,
  getAuthResult,
  setAuthCookie,
} from "../middleware/auth.js";

const router = Router();

// SIGNUP API
router.post("/signup", async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({
      message: "All fields are required"
    });
  }

  try {
    const user = await User.create({
      username,
      email: email.trim().toLowerCase(),
      passwordHash: await bcrypt.hash(password, 10)
    });

    return res.status(201).json({
      message: "User created successfully",
      user: {
        name: user.username,
        email: user.email,
        role: user.role,
        _id: user._id
      }
    });

  } catch (error) {
    logger.error("Signup failed", {
      errorName: error.name,
      errorMessage: error.message,
    });

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    return res.status(500).json({
      message: "Signup failed",
    });
  }
});


// LOGIN API
router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};

  try {
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
    logger.warn("Login rejected", { reason: "missing_credentials" });
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      logger.warn("Login rejected", { reason: "invalid_credentials" });
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!isMatch) {
      logger.warn("Login rejected", { reason: "invalid_credentials" });
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication is not configured on the server.",
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        name: user.username,
        email: user.email,
        role: user.role,
        _id: user._id
      }
    });

  } catch (error) {
    logger.error("Login failed", {
      errorName: error.name,
      errorMessage: error.message,
    });

    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
});

router.get("/me", async (req, res) => {
  const auth = getAuthResult(req);

  if (!auth.userId) {
    logger.warn("Session authentication rejected", {
      path: req.path,
      status: auth.error.status,
    });

    if (auth.source === "cookie") {
      clearAuthCookie(res);
    }

    return res.status(auth.error.status).json({
      success: false,
      message: auth.error.message,
    });
  }

  try {
    const user = await User.findById(auth.userId).select("username email role");

    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    return res.json({
      user: {
        name: user.username,
        email: user.email,
        role: user.role,
        _id: user._id,
      },
    });
  } catch (error) {
    logger.error("Session lookup failed", {
      errorName: error.name,
      errorMessage: error.message,
    });
    return res.status(500).json({
      success: false,
      message: "Unable to verify the session",
    });
  }
});

router.post("/logout", (req, res) => {
  clearAuthCookie(res);
  return res.json({ message: "Logged out successfully" });
});

export default router;