const m = require("mongoose");
module.exports = m.model(
  "User",
  new m.Schema(
    {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true },
      password: { type: String, required: true, select: false },
    },
    { timestamps: true },
  ),
);
