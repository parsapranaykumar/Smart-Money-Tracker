// Idempotent: each occurrence gets key "<recurringId>:<YYYY-MM-DD>" (unique index on Transaction.occurrenceKey). Safe to re-run/restart.
const R = require("../models/Recurring"),
  fin = require("./financeService");
const next = (d, f) => {
  const n = new Date(d);
  f == "daily"
    ? n.setUTCDate(n.getUTCDate() + 1)
    : f == "weekly"
      ? n.setUTCDate(n.getUTCDate() + 7)
      : f == "monthly"
        ? n.setUTCMonth(n.getUTCMonth() + 1)
        : n.setUTCFullYear(n.getUTCFullYear() + 1);
  return n;
};
exports.next = next;
exports.processDue = async (now = new Date(), user) => {
  let created = 0;
  const f = { active: true, nextDue: { $lte: now } };
  if (user) f.user = user;
  for (const r of await R.find(f)) {
    let guard = 0;
    while (r.nextDue <= now && guard++ < 400) {
      if (r.endDate && r.nextDue > r.endDate) {
        r.active = false;
        break;
      }
      try {
        await fin.create(r.user, {
          type: r.type,
          amount: r.amount,
          description: r.description,
          category: r.category,
          method: r.method,
          account: String(r.account),
          date: r.nextDue,
          occurrenceKey: `${r._id}:${r.nextDue.toISOString().slice(0, 10)}`,
        });
        created++;
      } catch (e) {
        if (e.code !== 11000) throw e;
      }
      r.nextDue = next(r.nextDue, r.frequency);
    }
    await r.save();
  }
  return created;
};
