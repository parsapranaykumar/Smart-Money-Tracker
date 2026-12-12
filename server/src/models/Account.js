const m = require("mongoose");
const s = new m.Schema(
  {
    user: {
      type: m.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["cash", "savings", "current", "other"],
      required: true,
    },
    openingBalance: { type: Number, default: 0 },
    balance: { type: Number, default: 0 },
  },
  { timestamps: true },
);
s.index({ user: 1, name: 1 }, { unique: true });
module.exports = m.model("Account", s);
