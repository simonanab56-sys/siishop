"use strict";

const Product = require("../models/Product");

/**
 * Validate items + calculate total
 */
async function validateAndCalculateItems(items) {
  let total = 0;

  for (const item of items) {
    const product = await Product.findById(item.productId);

    if (!product || product.isDeleted) {
      throw new Error(`Invalid product: ${item.name}`);
    }

    if (product.stock < item.quantity) {
      throw new Error(`Out of stock: ${product.name}`);
    }

    if (Number(item.price) !== Number(product.price)) {
      throw new Error(`Price mismatch: ${product.name}`);
    }

    total += product.price * item.quantity;
  }

  return Number(total.toFixed(2));
}

/**
 * SAFE STOCK REDUCTION (atomic + safe)
 */
async function reduceStock(items) {
  const session = await Product.startSession();

  try {
    session.startTransaction();

    for (const item of items) {
      const product = await Product.findOne({
        _id: item.productId,
        stock: { $gte: item.quantity },
      }).session(session);

      if (!product) {
        throw new Error("Stock conflict detected");
      }

      product.stock -= item.quantity;
      await product.save({ session });
    }

    await session.commitTransaction();
    session.endSession();

    return true;
  } catch (err) {
    await session.abortTransaction();
    session.endSession();

    console.error("[reduceStock]", err.message);
    return false;
  }
}

module.exports = {
  validateAndCalculateItems,
  reduceStock,
};