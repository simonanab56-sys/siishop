"use strict";

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true },
    password: { type: String, select: false },

    isAdmin: { type: Boolean, default: false },
    isVendor: { type: Boolean, default: false },

    storeName: String,
    storeDescription: String,
    storeLogo: String,

    vendorStatus: {
      type: String,
      enum: ["pending", "approved", "suspended"],
      default: "pending",
    },

    tokenVersion: { type: Number, default: 0 },
    resetToken: String,
    resetExpires: Date,
  },
  { timestamps: true }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (pwd) {
  return bcrypt.compare(pwd, this.password);
};

module.exports = mongoose.model("User", userSchema);