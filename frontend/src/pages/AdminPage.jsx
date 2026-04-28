// pages/AdminPage.jsx
// Admin dashboard with two tabs: Products and Orders.
// Products: add/delete with drag-and-drop image upload.
// Orders: view all orders, update status, delete.

import { useState, useEffect } from "react";
import { productAPI, orderAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import ImageUpload from "../components/ImageUpload";
import { StatusBadge } from "../components/OrderStatusBadge";
import styles from "./AdminPage.module.css";

const EMPTY_PRODUCT = {
  name: "", description: "", price: "", category: "",
  image: "", available: true, stock: "",
};
const ORDER_STATUS_OPTIONS = ["pending","confirmed","preparing","out_for_delivery","delivered"];

export default function AdminPage({ addToast, onRequireAuth }) {
  const { isAdmin, isLoggedIn } = useAuth();

  // Guard: only admins can see this page
  if (!isLoggedIn) {
    return (
      <div className="container">
        <div className="empty-state" style={{ paddingTop: 80 }}>
          <div className="empty-icon">🔐</div>
          <h3>Sign in to access Admin Dashboard</h3>
          <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={onRequireAuth}>Sign In</button>
        </div>
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className="container">
        <div className="empty-state" style={{ paddingTop: 80 }}>
          <div className="empty-icon">🚫</div>
          <h3>Admin access required</h3>
          <p>You do not have permission to view this page.</p>
        </div>
      </div>
    );
  }

  const [tab, setTab]             = useState("products"); // "products" | "orders"

  // Products state
  const [products, setProducts]   = useState([]);
  const [prodLoading, setProdLoading] = useState(true);
  const [form, setForm]           = useState(EMPTY_PRODUCT);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving]       = useState(false);
  const [showForm, setShowForm]   = useState(false);

  // Orders state
  const [orders, setOrders]       = useState([]);
  const [ordLoading, setOrdLoading] = useState(true);

  // ── Fetch products ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (tab === "products") {
      productAPI.getAll()
        .then(setProducts)
        .catch((err) => addToast(err.message, "error"))
        .finally(() => setProdLoading(false));
    }
    if (tab === "orders") {
      orderAPI.getAll()
        .then(setOrders)
        .catch((err) => addToast(err.message, "error"))
        .finally(() => setOrdLoading(false));
    }
  }, [tab]);

  // ── Product form validation ─────────────────────────────────────────────────
  function validateProduct() {
    const e = {};
    if (!form.name.trim())        e.name        = "Name is required";
    if (!form.description.trim()) e.description = "Description is required";
    if (!form.price || isNaN(form.price) || Number(form.price) <= 0)
      e.price = "Enter a valid price";
    if (!form.category.trim())    e.category    = "Category is required";
    if (!form.image)              e.image       = "Please upload an image";
    const rawStock = form.stock;
    if (rawStock === "" || rawStock === null || rawStock === undefined) {
      // stock is optional — treat empty as 0
    } else {
      const n = Number(rawStock);
      if (isNaN(n) || n < 0) e.stock = "Enter a valid non-negative number";
    }
    return e;
  }

  // ── Add product ─────────────────────────────────────────────────────────────
  async function handleAddProduct(e) {
    e.preventDefault();
    const errs = validateProduct();
    if (Object.keys(errs).length) { setFormErrors(errs); return; }

    setSaving(true);
    try {
      const stockVal = form.stock === "" || form.stock == null ? 0 : Math.max(0, parseInt(form.stock, 10) || 0);
      const created = await productAPI.create({
        name:        form.name.trim(),
        description: form.description.trim(),
        price:       parseFloat(form.price),
        category:    form.category.trim(),
        image:       form.image,
        available:   form.available,
        stock:       stockVal,
      });
      setProducts((prev) => [created, ...prev]);
      setForm(EMPTY_PRODUCT);
      setFormErrors({});
      setShowForm(false);
      addToast("✅ Product added!", "success");
    } catch (err) {
      addToast(`Failed to add product: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  }

  // ── Delete product ──────────────────────────────────────────────────────────
  async function handleDeleteProduct(id) {
    if (!window.confirm("Delete this product?")) return;
    try {
      await productAPI.delete(id);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      addToast("Product deleted.", "info");
    } catch (err) {
      addToast(`Delete failed: ${err.message}`, "error");
    }
  }

  // ── Update order status ─────────────────────────────────────────────────────
  async function handleStatusChange(orderId, legacyStatus, newOrderStatus) {
    try {
      // Map 5-step orderStatus to legacy 3-step status for backwards compat
      const statusMap = { pending:"Pending", confirmed:"Pending", preparing:"Preparing", out_for_delivery:"Preparing", delivered:"Delivered" };
      const mappedLegacy = statusMap[newOrderStatus] || legacyStatus || "Pending";
      const updated = await orderAPI.updateStatus(orderId, mappedLegacy, newOrderStatus);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)));
      addToast(`Order updated to "${newOrderStatus}"`, "success");
    } catch (err) {
      addToast(`Status update failed: ${err.message}`, "error");
    }
  }

  // ── Delete order ────────────────────────────────────────────────────────────
  async function handleDeleteOrder(id) {
    if (!window.confirm("Delete this order?")) return;
    try {
      await orderAPI.delete(id);
      setOrders((prev) => prev.filter((o) => o._id !== id));
      addToast("Order deleted.", "info");
    } catch (err) {
      addToast(`Delete failed: ${err.message}`, "error");
    }
  }

  // ── Form field helper ───────────────────────────────────────────────────────
  function field(key) {
    return {
      value: form[key],
      onChange: (e) => {
        setForm({ ...form, [key]: e.target.value });
        setFormErrors({ ...formErrors, [key]: "" });
      },
    };
  }

  return (
    <div className={`container page-enter ${styles.page}`}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Admin Dashboard</h1>
          <p className={styles.subtitle}>Manage products and orders</p>
        </div>
        {tab === "products" && (
          <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
            {showForm ? "✕ Cancel" : "+ Add Product"}
          </button>
        )}
      </div>

      {/* Tab bar */}
      <div className={styles.tabs}>
        <button className={`${styles.tab} ${tab === "products" ? styles.tabActive : ""}`} onClick={() => setTab("products")}>
          🍔 Products <span className={styles.tabCount}>{products.length}</span>
        </button>
        <button className={`${styles.tab} ${tab === "orders" ? styles.tabActive : ""}`} onClick={() => setTab("orders")}>
          📦 Orders <span className={styles.tabCount}>{orders.length}</span>
        </button>
      </div>

      {/* ── PRODUCTS TAB ── */}
      {tab === "products" && (
        <>
          {/* Add product form (collapsible) */}
          {showForm && (
            <div className={styles.formCard}>
              <h2 className={styles.formTitle}>New Product</h2>
              <form onSubmit={handleAddProduct} noValidate>
                <div className={styles.formGrid}>
                  {/* Left: fields */}
                  <div className={styles.formFields}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Product Name</label>
                      <input type="text" placeholder="e.g. Spicy Chicken Burger" {...field("name")} />
                      {formErrors.name && <span className={styles.fieldError}>{formErrors.name}</span>}
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Description</label>
                      <textarea rows={3} placeholder="Describe the dish…" {...field("description")} style={{ resize: "vertical" }} />
                      {formErrors.description && <span className={styles.fieldError}>{formErrors.description}</span>}
                    </div>

                    <div className={styles.twoCol}>
                      <div className={styles.formGroup}>
                        <label className={styles.label}>Price ($)</label>
                        <input type="number" step="0.01" min="0" placeholder="9.99" {...field("price")} />
                        {formErrors.price && <span className={styles.fieldError}>{formErrors.price}</span>}
                      </div>
                      <div className={styles.formGroup}>
                        <label className={styles.label}>Category</label>
                        <input type="text" placeholder="e.g. Burgers" {...field("category")} />
                        {formErrors.category && <span className={styles.fieldError}>{formErrors.category}</span>}
                      </div>
                    </div>

                    <div className={styles.twoCol}>
                      <div className={styles.formGroup}>
                        <label className={styles.label}>Stock Quantity</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          placeholder="e.g. 50"
                          {...field("stock")}
                        />
                        {formErrors.stock && <span className={styles.fieldError}>{formErrors.stock}</span>}
                      </div>
                      <div className={styles.formGroup}>
                        <label className={styles.label}>Availability</label>
                        <select
                          value={form.available}
                          onChange={(e) => setForm({ ...form, available: e.target.value === "true" })}
                        >
                          <option value="true">Available</option>
                          <option value="false">Unavailable</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Right: image upload */}
                  <div className={styles.formImageCol}>
                    <label className={styles.label}>Product Image</label>
                    <ImageUpload
                      value={form.image}
                      onChange={(base64) => { setForm({ ...form, image: base64 }); setFormErrors({ ...formErrors, image: "" }); }}
                    />
                    {formErrors.image && <span className={styles.fieldError}>{formErrors.image}</span>}
                  </div>
                </div>

                <div className={styles.formActions}>
                  <button type="button" className="btn btn-ghost" onClick={() => { setShowForm(false); setForm(EMPTY_PRODUCT); setFormErrors({}); }}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? "Saving…" : "Add Product"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Product grid */}
          {prodLoading ? (
            <div className="loading-center"><div className="spinner" /></div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🍽️</div>
              <h3>No products yet</h3>
              <p>Click "Add Product" to get started.</p>
            </div>
          ) : (
            <div className="grid-4">
              {products.map((p) => (
                <div key={p._id} className={`card ${styles.productCard}`}>
                  <div className={styles.productImgWrap}>
                    <img src={p.image} alt={p.name} className={styles.productImg} />
                    {!p.available && <span className={styles.unavailableBadge}>Unavailable</span>}
                    {p.stock > 0 && (
                      <span className={styles.stockBadge} title={`${p.stock} in stock`}>
                        📦 {p.stock >= 999 ? "∞" : p.stock}
                      </span>
                    )}
                  </div>
                  <div className={styles.productCardBody}>
                    <span className={styles.productCategory}>{p.category}</span>
                    <h3 className={styles.productName}>{p.name}</h3>
                    <p className={styles.productDesc}>{p.description}</p>
                    <div className={styles.productFooter}>
                      <span className={styles.productPrice}>${p.price.toFixed(2)}</span>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteProduct(p._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── ORDERS TAB ── */}
      {tab === "orders" && (
        <>
          {ordLoading ? (
            <div className="loading-center"><div className="spinner" /></div>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No orders yet</h3>
            </div>
          ) : (
            <div className={styles.ordersTable}>
              {orders.map((order) => (
                <div key={order._id} className={styles.orderRow}>
                  {/* Order meta */}
                  <div className={styles.orderMeta}>
                    <span className={styles.orderId}>#{typeof order._id === "string" ? order._id.slice(-6).toUpperCase() : "------"}</span>
                    <div>
                      <p className={styles.orderCustomer}>{order.customerName}</p>
                      <p className={styles.orderEmail}>{order.customerEmail}</p>
                    </div>
                  </div>

                  {/* Items summary */}
                  <div className={styles.orderItems}>
                    {(order.items || []).map((item, i) => (
                      <span key={i} className={styles.orderItemChip}>
                        {item.name} ×{item.quantity}
                      </span>
                    ))}
                  </div>

                  {/* Total */}
                  <span className={styles.orderTotal}>${(typeof order.totalAmount === "number" ? order.totalAmount : 0).toFixed(2)}</span>

                  {/* Status selector */}
                  <div className={styles.statusCell}>
                    <StatusBadge status={order.status} />
                    <select
                      value={order.orderStatus || "pending"}
                      onChange={(e) => handleStatusChange(order._id, order.status, e.target.value)}
                      className={styles.statusSelect}
                      title="Update delivery stage"
                    >
                      {ORDER_STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s.replace(/_/g," ")}</option>
                      ))}
                    </select>
                  </div>

                  {/* Payment info */}
                  <div className={styles.paymentCell}>
                    <span className={`badge ${order.paymentStatus === "paid" ? "badge-delivered" : "badge-pending"}`}>
                      {order.paymentStatus === "paid" ? "💳 Paid" : `⏳ ${order.paymentStatus || "pending"}`}
                    </span>
                    {order.paymentRef && (
                      <span className={styles.paymentRef} title={order.paymentRef}>
                        Ref: {order.paymentRef.slice(-10)}
                      </span>
                    )}
                  </div>

                  {/* Date */}
                  <span className={styles.orderDate}>
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "—"}
                  </span>

                  {/* Delete */}
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteOrder(order._id)}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
