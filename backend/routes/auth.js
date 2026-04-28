"use strict";

const router = require("express").Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");

function sign(user) {
  return jwt.sign(
    { userId: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// Return a clean user object (no password)
function cleanUser(user) {
  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    isAdmin: !!user.isAdmin,
    isVendor: !!user.isVendor,
    vendorStatus: user.vendorStatus || "pending",
    storeName: user.storeName,
    storeDescription: user.storeDescription,
    storeLogo: user.storeLogo,
  };
}

router.post("/register", async (req, res) => {
  const user = await User.create(req.body);
  const token = sign(user);
  res.json({ user: cleanUser(user), token });
});

router.post("/login", async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+password");

  if (!user || !(await user.comparePassword(req.body.password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  res.json({ user: cleanUser(user), token: sign(user) });
});

// Update own profile
router.put("/me", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { name, storeName, storeDescription, storeLogo } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (storeName !== undefined) updates.storeName = storeName;
    if (storeDescription !== undefined) updates.storeDescription = storeDescription;
    if (storeLogo !== undefined) updates.storeLogo = storeLogo;

    const user = await User.findByIdAndUpdate(
      decoded.userId,
      { $set: updates },
      { new: true }
    ).lean();

    if (!user) return res.status(401).json({ message: "User not found" });
    res.json({ user: cleanUser(user), token });
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
});

// Auto-login: get current user from token
router.get("/me", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).lean();
    if (!user) return res.status(401).json({ message: "User not found" });
    res.json({ user: cleanUser(user), token });
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
});

// Forgot password — generate reset token (logs to console in dev)
router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email required" });

  const user = await User.findOne({ email });
  if (!user) {
    // Don't reveal whether user exists
    return res.json({ message: "If that email exists, a reset link has been sent." });
  }

  const crypto = require("crypto");
  const token = crypto.randomBytes(32).toString("hex");
  user.resetToken = token;
  user.resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save();

  console.log(`[Password Reset] Token for ${email}: ${token}`);
  res.json({ message: "Reset token generated. Check server console in dev." });
});

// Change password (authenticated)
router.put("/change-password", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.slice(7);
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: "Current and new password required" });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("+password");
    if (!user) return res.status(401).json({ message: "User not found" });

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ error: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
});

module.exports = router;
