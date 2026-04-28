const BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://localhost:5000/api";

function getToken() {
  return localStorage.getItem("ff_token") || "";
}

function authHeaders(needsAuth = false) {
  const headers = { "Content-Type": "application/json" };

  if (needsAuth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  return headers;
}

// ─── Safe request wrapper ─────────────────────────────────────────────────────
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, options);
  } catch (err) {
    // Network failure — no server reached, CORS, DNS, etc.
    throw new Error("Unable to reach the server. Check your connection.");
  }

  let data;
  try {
    data = await res.json();
  } catch {
    // Non-JSON or empty body
    if (!res.ok) {
      throw new Error(`Server error (${res.status})`);
    }
    throw new Error("Invalid server response");
  }

  if (!res.ok) {
    throw new Error(
      data?.error || data?.message || `Request failed (${res.status})`
    );
  }

  return data;
}

/* ───────────────────────── AUTH ───────────────────────── */

export const authAPI = {
  register: (body) =>
    request("/auth/register", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(body),
    }),

  login: (body) =>
    request("/auth/login", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(body),
    }),

  getMe: () =>
    request("/auth/me", {
      headers: authHeaders(true),
    }),

  updateMe: (body) =>
    request("/auth/me", {
      method: "PUT",
      headers: authHeaders(true),
      body: JSON.stringify(body),
    }),

  changePassword: (body) =>
    request("/auth/change-password", {
      method: "PUT",
      headers: authHeaders(true),
      body: JSON.stringify(body),
    }),
};

/* ───────────────────────── PRODUCTS ───────────────────────── */

export const productAPI = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params)
        .filter(([, v]) => v != null && v !== "")
        .map(([k, v]) => [k, String(v)])
    ).toString();
    return request(`/products${qs ? "?" + qs : ""}`, {
      headers: authHeaders(),
    });
  },

  getById: (id) =>
    request(`/products/${id}`, {
      headers: authHeaders(),
    }),

  create: (data) =>
    request("/products", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(data),
    }),

  update: (id, data) =>
    request(`/products/${id}`, {
      method: "PUT",
      headers: authHeaders(true),
      body: JSON.stringify(data),
    }),

  delete: (id) =>
    request(`/products/${id}`, {
      method: "DELETE",
      headers: authHeaders(true),
    }),

  getCategories: () =>
    request("/products/categories", {
      headers: authHeaders(),
    }),
};

/* ───────────────────────── ORDERS ───────────────────────── */

export const orderAPI = {
  getAll: () =>
    request("/orders", {
      headers: authHeaders(true),
    }),

  getMy: () =>
    request("/orders/my", {
      headers: authHeaders(true),
    }),

  getById: (id) =>
    request(`/orders/${id}`, {
      headers: authHeaders(true),
    }),

  create: (data) =>
    request("/orders", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(data),
    }),

  updateStatus: (id, orderStatus) =>
    request(`/orders/${id}/status`, {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify({ orderStatus }),
    }),

  delete: (id) =>
    request(`/orders/${id}`, {
      method: "DELETE",
      headers: authHeaders(true),
    }),
};

/* ───────────────────────── VENDOR ───────────────────────── */

export const vendorAPI = {
  // Public: list approved vendors (for StoresPage)
  getList: () =>
    request("/vendor/list", { headers: authHeaders() }),

  getProfile: (vendorId) =>
    vendorId
      ? request(`/vendor/profile/${vendorId}`, { headers: authHeaders() })
      : Promise.reject(new Error("vendorId is required")),

  dashboard: () =>
    request("/vendor/dashboard", {
      headers: authHeaders(true),
    }),

  getMyOrders: () =>
    request("/vendor/orders", {
      headers: authHeaders(true),
    }),

  updateOrderStatus: (orderId, data) =>
    request(`/vendor/orders/${orderId}/status`, {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify(data),
    }),

  getMyProducts: () =>
    request("/vendor/products", {
      headers: authHeaders(true),
    }),

  createProduct: (data) => {
    const form = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) form.append(k, v);
    });
    return fetch(`${BASE_URL}/vendor/products`, {
      method: "POST",
      headers: { Authorization: `Bearer ${getToken()}` },
      body: form,
    }).then(r => r.json().then(d => {
      if (!r.ok) throw new Error(d?.error || d?.message || `Request failed (${r.status})`);
      return d;
    }));
  },

  updateProduct: (id, data) => {
    const form = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) form.append(k, v);
    });
    return fetch(`${BASE_URL}/vendor/products/${id}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${getToken()}` },
      body: form,
    }).then(r => r.json().then(d => {
      if (!r.ok) throw new Error(d?.error || d?.message || `Request failed (${r.status})`);
      return d;
    }));
  },

  deleteProduct: (id) =>
    request(`/vendor/products/${id}`, {
      method: "DELETE",
      headers: authHeaders(true),
    }),

  // Admin-facing vendor management (used by AdminDashboard)
  adminGetAll: () =>
    request("/admin/vendors", {
      headers: authHeaders(true),
    }),

  adminApprove: (vendorId) =>
    request(`/admin/vendors/${vendorId}/approve`, {
      method: "POST",
      headers: authHeaders(true),
    }),

  adminSuspend: (vendorId) =>
    request(`/admin/vendors/${vendorId}/suspend`, {
      method: "POST",
      headers: authHeaders(true),
    }),
};

/* ───────────────────────── ADMIN ───────────────────────── */

export const adminAPI = {
  getStats: () =>
    request("/admin/stats", {
      headers: authHeaders(true),
    }),

  getUsers: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params)
        .filter(([, v]) => v != null && v !== "")
        .map(([k, v]) => [k, String(v)])
    ).toString();
    return request(`/admin/users${qs ? "?" + qs : ""}`, {
      headers: authHeaders(true),
    });
  },

  updateUser: (userId, data) =>
    request(`/admin/users/${userId}`, {
      method: "PUT",
      headers: authHeaders(true),
      body: JSON.stringify(data),
    }),

  deleteUser: (userId) =>
    request(`/admin/users/${userId}`, {
      method: "DELETE",
      headers: authHeaders(true),
    }),
};

/* ───────────────────────── PROMOS ───────────────────────── */

export const promoAPI = {
  getActive: () =>
    request("/promos/active", {
      headers: authHeaders(),
    }),

  getAdmin: () =>
    request("/promos/admin", {
      headers: authHeaders(true),
    }),

  create: (data) =>
    request("/promos", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(data),
    }),

  update: (id, data) =>
    request(`/promos/${id}`, {
      method: "PUT",
      headers: authHeaders(true),
      body: JSON.stringify(data),
    }),

  delete: (id) =>
    request(`/promos/${id}`, {
      method: "DELETE",
      headers: authHeaders(true),
    }),
};
