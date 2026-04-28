"use strict";

const { error } = require("./response");

/**
 * Async wrapper for Express routes
 * Ensures consistent error handling across services + controllers
 */
module.exports = function asyncHandler(fn) {
  return async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (err) {
      // 🔥 Log for debugging
      console.error("[ASYNC ERROR]", err.message);

      // If response already sent, delegate to Express
      if (res.headersSent) {
        return next(err);
      }

      // 🔥 Standard API error response
      return error(
        res,
        err.message || "Internal server error",
        err.statusCode || 500
      );
    }
  };
};