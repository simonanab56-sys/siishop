# 💳 Paystack Payment Integration Guide

This document explains every change made to add Paystack payments to FeastFlow,
step by step, in beginner-friendly language.

---

## 🗺️ How the Payment Flow Works

```
User clicks "Pay Now"
        │
        ▼
  Form validated locally
        │
        ▼
  Paystack inline.js loaded (once)
        │
        ▼
  Paystack popup opens  ──── User cancels ──→  "Cart saved" toast, nothing happens
        │
   User pays successfully
        │
        ▼
  Paystack gives us a `reference` string
  e.g. "T627407964253187"
        │
        ▼
  Frontend POSTs to /api/orders
  { ...orderData, paymentRef: "T627407964253..." }
        │
        ▼
  Backend calls Paystack API:
  GET https://api.paystack.co/transaction/verify/:reference
  (using secret key — never exposed to browser)
        │
        ▼
  Paystack confirms: status="success", amount=999
        │
        ▼
  Backend checks amount matches totalAmount × 100
        │
        ▼
  Order saved to MongoDB with:
    paymentRef: "T627407964253..."
    paymentStatus: "paid"
        │
        ▼
  Frontend navigates to Order Tracker 🎉
```

---

## 📁 Files Changed

| File | What changed |
|------|-------------|
| `backend/models/Order.js` | Added `paymentRef` (String, unique) and `paymentStatus` ("paid"/"failed"/"pending") fields |
| `backend/routes/orders.js` | POST /api/orders now verifies payment with Paystack before saving |
| `backend/.env.example` | Added `PAYSTACK_SECRET_KEY` |
| `frontend/src/pages/CartPage.jsx` | Full rewrite: Paystack popup, 3-step flow indicator, payment state machine |
| `frontend/src/pages/CartPage.module.css` | Added flow steps, secure badge, failure note styles |
| `frontend/src/pages/AdminPage.jsx` | Orders table now shows paymentStatus + paymentRef |
| `frontend/src/pages/OrdersPage.jsx` | Order detail now shows paymentRef and paymentStatus |
| `frontend/src/services/api.js` | Updated JSDoc comment for `orderAPI.create` |
| `frontend/.env.example` | Added `VITE_PAYSTACK_PUBLIC_KEY` |

---

## ⚙️ Setup Instructions

### Step 1 — Get your Paystack API keys

1. Sign up at [https://paystack.com](https://paystack.com)
2. Go to **Dashboard → Settings → API Keys & Webhooks**
3. Copy your **Test Secret Key** (`sk_test_...`) and **Test Public Key** (`pk_test_...`)

> 💡 Use test keys during development. They let you pay with test card numbers
> without real money moving. Switch to live keys only when you're ready to launch.

---

### Step 2 — Add keys to your .env files

**`backend/.env`** (create from `.env.example`):
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/fooddelivery
PAYSTACK_SECRET_KEY=sk_test_YOUR_SECRET_KEY_HERE
```

**`frontend/.env`** (create from `.env.example`):
```env
VITE_PAYSTACK_PUBLIC_KEY=pk_test_YOUR_PUBLIC_KEY_HERE
```

> ⚠️ The secret key belongs ONLY on the backend — never put it in the frontend.
> The public key is safe to use in the browser (that's what it's designed for).

---

### Step 3 — Set the correct currency

In `frontend/src/pages/CartPage.jsx`, find this line:

```js
currency: "GHS",   // Ghana Cedis
```

Change it to match your business:
- `"GHS"` — Ghana Cedis
- `"NGN"` — Nigerian Naira
- `"USD"` — US Dollars
- `"KES"` — Kenyan Shillings

> 📝 Note: Paystack amounts are always sent in the **smallest unit** of the currency
> (pesewas for GHS, kobo for NGN, cents for USD). The code already handles
> this by multiplying by 100: `amount: Math.round(total * 100)`

---

### Step 4 — Test with Paystack test cards

Use these card numbers in the Paystack popup during testing:

| Card | Number | CVV | Expiry |
|------|--------|-----|--------|
| Visa (success) | 4084 0840 8408 4081 | 408 | any future date |
| Mastercard (success) | 5060 6666 6666 6666 | 666 | any future date |
| Declined | 4084 0840 8408 4085 | any | any |

PIN (if asked): `0000`
OTP (if asked): `123456`

---

## 🔍 Understanding the Backend Verification

The key logic in `backend/routes/orders.js`:

```js
// 1. Call Paystack to verify the transaction reference
const paystackData = await verifyPaystackPayment(paymentRef);

// 2. Check Paystack says it succeeded
if (paystackData.status !== "success") {
  return res.status(402).json({ error: "Payment was not successful" });
}

// 3. Check the amount paid matches what we expected
// Paystack stores in minor units (×100), our DB stores in major units
const expectedAmountInKobo = Math.round(totalAmount * 100);
if (paystackData.amount !== expectedAmountInKobo) {
  return res.status(402).json({ error: "Amount mismatch" });
}

// 4. Only now do we save the order
```

**Why verify on the backend?**
A malicious user could skip the Paystack popup and POST directly to `/api/orders`
with a fake `paymentRef`. By verifying server-side with the secret key, we confirm
the payment actually happened with Paystack before trusting it.

---

## 🛡️ Security Checklist

- ✅ Secret key only in backend `.env` — never in frontend code
- ✅ Backend verifies every payment reference independently
- ✅ Amount is cross-checked (prevents users paying $0.01 for a $50 order)
- ✅ `paymentRef` is unique in MongoDB — prevents the same reference creating two orders
- ✅ Paystack script loaded from official CDN: `https://js.paystack.co/v1/inline.js`

---

## 🚀 Going Live Checklist

1. Replace test keys with live keys in both `.env` files
2. Change `currency` in CartPage to match your live Paystack account's currency
3. Ensure your MongoDB `paymentRef` index is built (happens automatically on first use)
4. Optionally set up Paystack Webhooks for server-side payment notifications
   (useful if users close the browser before `callback` fires)
