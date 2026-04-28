const mongoose = require("mongoose");
require("dotenv").config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);

  const result = await mongoose.connection.collection("users").updateOne(
    { email: "admin@shopflow.com" },
    { $set: { isAdmin: true } }
  );

  console.log("Updated:", result);

  process.exit();
}

run();