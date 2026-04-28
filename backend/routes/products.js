"use strict";

const router = require("express").Router();
const Product = require("../models/Product");
const Promo = require("../models/Promo");
const { requireAuth, requireAdmin } = require("../middleware/auth");

// ── HELPERS ────────────────────────────────────────────────────────────────────
function isAdmin(req) {
  return req.user?.isAdmin === true;
}

// ── PUBLIC ─────────────────────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  // Note: If you switch to hard delete, you might not need 'isDeleted: false' anymore,
  // but keeping it for safety in case some old records still exist.
  const filter = { isDeleted: { $ne: true } };
  if (req.query.vendorId) filter.vendorId = req.query.vendorId;
  const products = await Product.find(filter).lean();
  res.json(products || []);
});

router.get("/categories", async (req, res) => {
  const cats = await Product.distinct("category", {
    isDeleted: { $ne: true },
    category: { $ne: null, $ne: "" },
  });
  res.json(cats || []);
});

// ── ADMIN: full access to all products ────────────────────────────────────────
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.create({
      name:        req.body.name        || "",
      description: req.body.description || "",
      price:       Number(req.body.price) || 0,
      category:    req.body.category    || "",
      stock:       Math.max(0, Number(req.body.stock) || 0),
      available:   req.body.available === true,
      image:       req.body.image       || "",
      vendorId:    req.body.vendorId   || req.user.userId,
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: "Failed to create product" });
  }
});

router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, isDeleted: { $ne: true } });
    if (!product) return res.status(404).json({ error: "Not found" });

    const allowed = ["name","description","price","category","stock","available","image"];
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) {
        if (k === "price" || k === "stock") product[k] = Number(req.body[k]) || 0;
        else if (k === "available") product[k] = req.body[k] === true;
        else product[k] = req.body[k];
      }
    });

    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: "Failed to update product" });
  }
});

/**
 * HARD DELETE: Completely removes the product and its promotions from the database.
 */
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const productId = req.params.id;

    // 1. Delete the product permanently from the database
    const deletedProduct = await Product.findByIdAndDelete(productId);

    if (!deletedProduct) {
      return res.status(404).json({ error: "Product not found" });
    }

    // 2. Cleanup: Delete all promotions associated with this product
    await Promo.deleteMany({ productId: productId });

    res.json({ message: "Product and associated promotions permanently deleted from database" });
  } catch (err) {
    console.error("[products/delete]", err.message);
    res.status(500).json({ error: "Failed to delete product from database" });
  }
});

module.exports = router;