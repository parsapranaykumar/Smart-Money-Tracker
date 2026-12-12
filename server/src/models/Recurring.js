const m = require("mongoose");
module.exports = m.model(
  "Recurring",
  new m.Schema(
    {
      user: { type: m.Schema.Types.ObjectId, required: true, index: true },
      type: { type: String, enum: ["income", "expense"], required: true },
      amount: { type: Number, required: true, min: 0.01 },
      description: { type: String, required: true },
      category: String,
      method: { type: String, default: "bank" },
      account: { type: m.Schema.Types.ObjectId, required: true },
      frequency: {
        type: String,
        enum: ["daily", "weekly", "monthly", "yearly"],
        required: true,
      },
      startDate: { type: Date, required: true },
      endDate: Date,
      nextDue: { type: Date, required: true },
      active: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);
