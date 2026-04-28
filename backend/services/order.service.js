"use strict";

const Order = require("../models/Order");
const { validateAndCalculateItems, reduceStock } = require("./product.service");

async function createOrder(data, { paymentMethod, paymentRef = null }) {
  const total = await validateAndCalculateItems(data.items);

  // create order FIRST
  const order = await Order.create({
    ...data,
    totalAmount: total,
    paymentMethod,
    paymentRef,
    paymentStatus: paymentMethod === "cash" ? "pending" : "paid",
    orderStatus: paymentMethod === "cash" ? "pending" : "confirmed",
  });

  // then reduce stock
  await reduceStock(data.items);

  return order;
}

async function createCashOrder(data) {
  return createOrder(data, { paymentMethod: "cash" });
}

async function createPaidOrder(data) {
  return createOrder(data, {
    paymentMethod: "paystack",
    paymentRef: data.paymentRef,
  });
}

module.exports = {
  createCashOrder,
  createPaidOrder,
};