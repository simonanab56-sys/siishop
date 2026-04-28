"use strict";

const mongoose = require("mongoose");

/* ───────────────────────── CORE ───────────────────────── */

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/* ───────────────────────── EMAIL ───────────────────────── */

function isEmail(email) {
  if (!email || typeof email !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/* ───────────────────────── PASSWORD ───────────────────────── */

function isStrongPassword(password) {
  return typeof password === "string" && password.trim().length >= 6;
}

/* ───────────────────────── NUMBERS ───────────────────────── */

function isPositiveNumber(value) {
  const num = Number(value);
  return typeof value !== "undefined" && !isNaN(num) && num >= 0;
}

function isPrice(value) {
  const num = Number(value);
  return typeof value !== "undefined" && !isNaN(num) && num >= 0;
}

/* ───────────────────────── PHONE ───────────────────────── */

function isPhoneNumber(value) {
  if (!value || typeof value !== "string") return false;

  // flexible international format (basic)
  return /^[+]?[\d\s\-()]{7,20}$/.test(value.trim());
}

/* ───────────────────────── STRING SANITIZER ───────────────────────── */

function sanitizeString(value) {
  if (!value || typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ");
}

module.exports = {
  isValidObjectId,
  isEmail,
  isStrongPassword,
  isPositiveNumber,
  isPrice,
  isPhoneNumber,
  sanitizeString,
};