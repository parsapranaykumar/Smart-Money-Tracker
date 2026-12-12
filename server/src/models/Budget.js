const m = require("mongoose");
const s = new m.Schema(
  {
    user: { type: m.Schema.Types.ObjectId, required: true, index: true },
    category: { type: String, required: true },
    limit: { type: Number, required: true, min: 1 },
  },
  { timestamps: true },
);
s.index({ user: 1, category: 1 }, { unique: true });
module.exports = m.model("Budget", s);
