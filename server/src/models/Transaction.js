const m = require("mongoose");
const O = m.Schema.Types.ObjectId;
const s = new m.Schema(
  {
    user: { type: O, ref: "User", required: true },
    type: {
      type: String,
      enum: ["income", "expense", "transfer"],
      required: true,
    },
    amount: { type: Number, required: true, min: 0.01 },
    description: { type: String, required: true, trim: true },
    category: String,
    method: { type: String, enum: ["cash", "upi", "bank"], default: "bank" },
    app: {
      type: String,
      enum: ["googlepay", "phonepe", "paytm", "other", null],
    },
    account: { type: O, ref: "Account" },
    toAccount: { type: O, ref: "Account" },
    date: { type: Date, default: Date.now },
    notes: String,
    reference: String,
    occurrenceKey: { type: String, index: { unique: true, sparse: true } },
    receipt: String,
  },
  { timestamps: true },
);
s.index({ user: 1, date: -1 });
s.index({ user: 1, type: 1, category: 1 });
module.exports = m.model("Transaction", s);
