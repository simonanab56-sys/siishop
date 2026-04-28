"use strict";

const express = require("express");
const router = express.Router();

const Order = require("../models/Order");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const {
  createCashOrder,
  createPaidOrder,
} = require("../services/order.service");

/* GET ALL (ADMIN) */
router.get(
  "/",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .lean();

    res.json(orders);
  })
);

/* MY ORDERS */
router.get(
  "/my",
  requireAuth,
  asyncHandler(async (req, res) => {
    const orders = await Order.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .lean();

    res.json(orders);
  })
);

/* CREATE ORDER */
router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { paymentMethod = "paystack", paymentRef, ...data } = req.body;

    const payload = {
      ...data,
      userId: req.user.userId,
    };

    const order =
      paymentMethod === "cash"
        ? await createCashOrder(payload)
        : await createPaidOrder({ ...payload, paymentRef });

    res.status(201).json(order);
  })
);

/* SINGLE ORDER */
router.get(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).lean();

    if (!order) return res.status(404).json({ error: "Order not found" });

    if (!req.user.isAdmin && String(order.userId) !== req.user.userId) {
      return res.status(403).json({ error: "Not authorized" });
    }

    res.json(order);
  })
);

/* UPDATE ORDER STATUS */
router.patch(
  "/:id/status",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { orderStatus } = req.body;
    if (!orderStatus) return res.status(400).json({ error: "orderStatus required" });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });

    // Non-admin users can only update their own orders
    if (!req.user.isAdmin && String(order.userId) !== req.user.userId) {
      return res.status(403).json({ error: "Not authorized" });
    }

    order.orderStatus = orderStatus;
    await order.save();

    res.json(order);
  })
);

/* DELETE ORDER (ADMIN) */
router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json({ message: "Order deleted" });
  })
);

module.exports = router;
