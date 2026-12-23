const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

async function createAdmin() {
  const { MONGODB_URI, PORTFOLIO_ADMIN_EMAIL, PORTFOLIO_ADMIN_PASSWORD } = process.env;
  if (!MONGODB_URI || !PORTFOLIO_ADMIN_EMAIL || !PORTFOLIO_ADMIN_PASSWORD || PORTFOLIO_ADMIN_PASSWORD.length < 12) {
    throw new Error("Set MONGODB_URI, PORTFOLIO_ADMIN_EMAIL, and PORTFOLIO_ADMIN_PASSWORD (at least 12 characters).");
  }

  const User = mongoose.model("User", new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: String,
  }, { timestamps: true }));

  try {
    await mongoose.connect(MONGODB_URI);
    await User.findOneAndUpdate(
      { email: PORTFOLIO_ADMIN_EMAIL.trim() },
      { $set: { name: "Portfolio Admin", role: "admin", password: await bcrypt.hash(PORTFOLIO_ADMIN_PASSWORD, 10) } },
      { upsert: true },
    );
    console.log("Portfolio administrator saved.");
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin().catch((error) => {
  console.error("Could not create administrator:", error.name === "Error" ? error.message : error.name);
  process.exitCode = 1;
});
