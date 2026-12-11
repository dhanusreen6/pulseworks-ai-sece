import jwt from "jsonwebtoken";
import logger from "../config/logger.js";

const cookieName = "token";
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function setAuthCookie(res, token) {
  res.cookie(cookieName, token, {
    ...cookieOptions,
    maxAge: 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(cookieName, cookieOptions);
}

function getRequestToken(req) {
  const authorization = req.headers.authorization;

  if (authorization !== undefined) {
    const bearerMatch = authorization.match(/^Bearer\s+(\S+)$/i);

    return bearerMatch
      ? { token: bearerMatch[1], source: "bearer" }
      : {
          error: {
            status: 401,
            message: "Authorization header must use Bearer token format.",
          },
          source: "bearer",
        };
  }

  const tokenCookie = req.headers.cookie
    ?.split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${cookieName}=`));

  if (!tokenCookie) {
    return {
      error: { status: 401, message: "Authentication required." },
      source: null,
    };
  }

  try {
    return {
      token: decodeURIComponent(tokenCookie.slice(cookieName.length + 1)),
      source: "cookie",
    };
  } catch {
    return {
      error: { status: 401, message: "Invalid authentication token." },
      source: "cookie",
    };
  }
}

export function getAuthResult(req) {
  const requestToken = getRequestToken(req);

  if (requestToken.error) {
    return { userId: null, ...requestToken };
  }

  if (!process.env.JWT_SECRET) {
    return {
      userId: null,
      source: requestToken.source,
      error: {
        status: 500,
        message: "Authentication is not configured on the server.",
      },
    };
  }

  try {
    const payload = jwt.verify(requestToken.token, process.env.JWT_SECRET);

    if (typeof payload !== "object" || !payload || typeof payload.id !== "string") {
      return {
        userId: null,
        source: requestToken.source,
        error: { status: 401, message: "Invalid authentication token." },
      };
    }

    return { userId: payload.id, source: requestToken.source, error: null };
  } catch (error) {
    const isJwtError = [
      "JsonWebTokenError",
      "NotBeforeError",
      "TokenExpiredError",
    ].includes(error.name);
    const message =
      error.name === "TokenExpiredError"
        ? "Authentication token has expired."
        : error.name === "NotBeforeError"
          ? "Authentication token is not active yet."
          : error.name === "JsonWebTokenError"
            ? "Invalid authentication token."
            : "Unable to verify authentication token.";

    return {
      userId: null,
      source: requestToken.source,
      error: {
        status: isJwtError ? 401 : 500,
        message,
      },
    };
  }
}

export function getAuthUserId(req) {
  return getAuthResult(req).userId;
}

export function requireAuth(req, res, next) {
  const auth = getAuthResult(req);

  if (!auth.userId) {
    logger.warn("Authentication rejected", {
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

  req.user = { userId: auth.userId };
  return next();
}