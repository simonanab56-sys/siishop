"use strict";

class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);

    this.statusCode = statusCode;

    // ✔ unified boolean status (matches response.js style)
    this.isOperational = true;

    // optional classification (for logging only)
    this.type = statusCode >= 500 ? "SERVER_ERROR" : "CLIENT_ERROR";

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
