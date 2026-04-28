"use strict";

const https = require("https");

function request(options) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = "";

      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          reject(new Error("Invalid response"));
        }
      });
    });

    req.on("error", reject);
    req.end();
  });
}

async function verifyPaystack(reference) {
  if (!reference) throw new Error("Invalid reference");

  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error("Missing PAYSTACK_SECRET_KEY");

  const result = await request({
    hostname: "api.paystack.co",
    path: `/transaction/verify/${reference}`,
    method: "GET",
    headers: { Authorization: `Bearer ${secret}` },
  });

  if (!result.status) throw new Error("Verification failed");

  return result.data;
}

module.exports = { verifyPaystack };