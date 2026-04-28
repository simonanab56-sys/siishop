"use strict";

const NODE_ENV = process.env.NODE_ENV || "development";

/* ───────────────────────── UTIL ───────────────────────── */
function formatOrderId(id) {
  return id ? String(id).slice(-6).toUpperCase() : "XXXXXX";
}

/* ───────────────────────── TEMPLATES ───────────────────────── */
function buildNotification(type, order) {
  const id = formatOrderId(order?._id);

  const templates = {
    ORDER_PLACED: {
      subject: `Order #${id} Confirmed`,
      message: `Your order #${id} has been placed successfully!`,
      sms: `ShopFlow: Order #${id} placed.`,
    },
    ORDER_CONFIRMED: {
      subject: `Order #${id} Confirmed`,
      message: `Order #${id} is being prepared.`,
      sms: `ShopFlow: Order #${id} confirmed.`,
    },
    ORDER_PREPARING: {
      subject: `Order #${id} Preparing`,
      message: `Order #${id} is being prepared.`,
      sms: `ShopFlow: Order #${id} preparing.`,
    },
    ORDER_OUT_FOR_DELIVERY: {
      subject: `Order #${id} Out for Delivery`,
      message: `Order #${id} is on the way.`,
      sms: `ShopFlow: Order #${id} out for delivery.`,
    },
    ORDER_DELIVERED: {
      subject: `Order #${id} Delivered`,
      message: `Order #${id} delivered successfully.`,
      sms: `ShopFlow: Order #${id} delivered.`,
    },
  };

  return templates[type] || null;
}

/* ───────────────────────── PROVIDERS ───────────────────────── */
async function sendSMS(phone, message) {
  if (!phone || !message) return;

  if (NODE_ENV !== "production") {
    console.log(`📱 SMS → ${phone}: ${message}`);
    return;
  }

  // integrate provider here
}

async function sendEmail(email, subject, message) {
  if (!email || !subject) return;

  if (NODE_ENV !== "production") {
    console.log(`📧 EMAIL → ${email}: ${subject}`);
    return;
  }

  // integrate provider here
}

/* ───────────────────────── MAIN NOTIFIER ───────────────────────── */
async function notifyOrderEvent(type, order) {
  try {
    const tpl = buildNotification(type, order);
    if (!tpl) return;

    const email = order?.customerEmail || "";
    const phone = order?.customerPhone || "";

    // ⚡ DO NOT block request flow
    setImmediate(async () => {
      try {
        if (email) await sendEmail(email, tpl.subject, tpl.message);
        if (phone) await sendSMS(phone, tpl.sms);

        // optional vendor notification hook (future)
        // if (order?.items?.length) { ... }

      } catch (err) {
        console.error("[notifications async]", err.message);
      }
    });
  } catch (err) {
    console.error("[notifications]", err.message);
  }
}

module.exports = { notifyOrderEvent };