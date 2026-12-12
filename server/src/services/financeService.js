// Single place that touches balances. Rule: income +acct, expense -acct, transfer -from +to (never income/expense).
const mongoose = require("mongoose");
const Account = require("../models/Account");
const Tx = require("../models/Transaction");
const err = (s, m) => Object.assign(new Error(m), { status: s });
const effects = (t) =>
  t.type === "income"
    ? [[t.account, t.amount]]
    : t.type === "expense"
      ? [[t.account, -t.amount]]
      : [
          [t.account, -t.amount],
          [t.toAccount, t.amount],
        ];
async function apply(t, sign, ses) {
  for (const [id, d] of effects(t)) {
    if (!id) continue;
    const r = await Account.updateOne(
      { _id: id, user: t.user },
      { $inc: { balance: d * sign } },
      { session: ses },
    );
    if (!r.matchedCount) throw err(404, "Account not found");
  }
}
async function run(fn) {
  const ses = await mongoose.startSession();
  try {
    let out;
    await ses.withTransaction(async () => {
      out = await fn(ses);
    });
    return out;
  } catch (e) {
    if (/Transaction numbers|replica set/i.test(e.message)) return fn(null);
    throw e;
  } finally {
    ses.endSession();
  }
}
async function owns(u, ids) {
  for (const id of ids.filter(Boolean))
    if (!(await Account.exists({ _id: id, user: u })))
      throw err(404, "Account not found");
}
exports.create = (user, d) =>
  run(async (s) => {
    if (d.type === "transfer" && String(d.account) === String(d.toAccount))
      throw err(400, "Choose different accounts");
    await owns(user, [d.account, d.toAccount]);
    const [t] = await Tx.create([{ ...d, user }], { session: s });
    await apply(t, 1, s);
    return t;
  });
exports.remove = (user, id) =>
  run(async (s) => {
    const t = await Tx.findOne({ _id: id, user }).session(s);
    if (!t) throw err(404, "Not found");
    await apply(t, -1, s);
    await t.deleteOne({ session: s });
  });
exports.update = (user, id, d) =>
  run(async (s) => {
    const t = await Tx.findOne({ _id: id, user }).session(s);
    if (!t) throw err(404, "Not found");
    await apply(t, -1, s);
    t.set(d);
    if (t.type === "transfer" && String(t.account) === String(t.toAccount))
      throw err(400, "Choose different accounts");
    await owns(user, [t.account, t.toAccount]);
    await t.save({ session: s });
    await apply(t, 1, s);
    return t;
  });
