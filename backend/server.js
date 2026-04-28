"use strict";

require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors    = require("cors");
const path    = require("path");
const fs      = require("fs");

const app  = express();
const PORT = process.env.PORT || 5000;

/* ───────────────────────── STATIC UPLOADS ───────────────────────── */
const UPLOAD_DIR = path.join(__dirname, "public", "uploads");
if (fs.existsSync(UPLOAD_DIR)) {
  app.use("/uploads", express.static(UPLOAD_DIR));
}

/* ───────────────────────── MIDDLEWARE ───────────────────────── */
app.use(cors());

// Large JSON body (for regular JSON with potentially big fields)
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

/* ───────────────────────── ROUTES ───────────────────────── */
app.use("/api/auth",     require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/orders",   require("./routes/orders"));
app.use("/api/vendor",   require("./routes/vendor"));
app.use("/api/admin",    require("./routes/admin"));
app.use("/api/promos",   require("./routes/promos"));

/* ───────────────────────── HEALTH CHECK ───────────────────────── */
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    mongo: mongoose.connection.readyState,
  });
});

/* ───────────────────────── DB CONNECT ───────────────────────── */
async function startServer() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in .env");
    }

    console.log("⏳ Connecting to MongoDB...");

    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("✅ MongoDB connected successfully");

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });

  } catch (err) {
    console.error("❌ MongoDB connection failed:");
    console.error(err.message);

    process.exit(1);
  }
}

/* ───────────────────────── GLOBAL ERRORS ───────────────────────── */
// Multer file size limit
app.use((err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "Image file is too large. Maximum size is 5 MB." });
  }
  if (err.message && err.message.includes("Only image files")) {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});

process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION:", err);
});

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err);
});

/* ───────────────────────── START ───────────────────────── */
startServer();