import jwt from "jsonwebtoken";
import logger from "../config/logger.js";

const socketAuth = (socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
        const error = new Error("Not authorized. Token missing.");
        error.data = { code: "TOKEN_MISSING" };
        return next(error);
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        socket.user = decoded;

        return next();
    } catch (error) {
        const isExpired = error.name === "TokenExpiredError";
        const code = isExpired ? "TOKEN_EXPIRED" : "TOKEN_INVALID";

        logger.warn("Socket authentication rejected", {
            errorName: error.name,
        });

        const authError = new Error(
            isExpired
                ? "Authentication token has expired."
                : "Not authorized. Invalid token."
        );
        authError.data = { code };
        return next(authError);
    }
};

export default socketAuth;