const r = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User"),
  Account = require("../models/Account"),
  Tx = require("../models/Transaction");
const { auth, wrap } = require("../middleware/auth");
const S = require("../validators/schemas");
const fin = require("../services/financeService");
const sign = (u) =>
  jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
r.post(
  "/auth/register",
  wrap(async (q, s) => {
    const d = S.register.parse(q.body);
    if (await User.exists({ email: d.email.toLowerCase() }))
      return s.status(409).json({ message: "Email already registered" });
    const u = await User.create({
      ...d,
      password: await bcrypt.hash(d.password, 10),
    });
    s.status(201).json({
      token: sign(u),
      user: { id: u._id, name: u.name, email: u.email },
    });
  }),
);
r.post(
  "/auth/login",
  wrap(async (q, s) => {
    const d = S.login.parse(q.body);
    const u = await User.findOne({ email: d.email.toLowerCase() }).select(
      "+password",
    );
    if (!u || !(await bcrypt.compare(d.password, u.password)))
      return s.status(401).json({ message: "Invalid email or password" });
    s.json({
      token: sign(u),
      user: { id: u._id, name: u.name, email: u.email },
    });
  }),
);
r.use(auth);
r.get(
  "/accounts",
  wrap(async (q, s) => s.json(await Account.find({ user: q.userId }))),
);
r.post(
  "/accounts",
  wrap(async (q, s) => {
    const d = S.account.parse(q.body);
    s.status(201).json(
      await Account.create({ ...d, user: q.userId, balance: d.openingBalance }),
    );
  }),
);
r.delete(
  "/accounts/:id",
  wrap(async (q, s) => {
    if (
      await Tx.exists({
        user: q.userId,
        $or: [{ account: q.params.id }, { toAccount: q.params.id }],
      })
    )
      return s.status(409).json({ message: "Account has transactions" });
    const x = await Account.findOneAndDelete({
      _id: q.params.id,
      user: q.userId,
    });
    x ? s.status(204).end() : s.status(404).json({ message: "Not found" });
  }),
);
r.get(
  "/transactions",
  wrap(async (q, s) => {
    const {
      search,
      type,
      method,
      category,
      account,
      from,
      to,
      sort = "-date",
      page = 1,
      limit = 20,
    } = q.query;
    const f = { user: q.userId };
    if (type) f.type = type;
    if (method) f.method = method;
    if (category) f.category = category;
    if (account) f.$or = [{ account }, { toAccount: account }];
    if (from || to)
      f.date = {
        ...(from && { $gte: new Date(from) }),
        ...(to && { $lte: new Date(to) }),
      };
    if (search) {
      const rx = new RegExp(
        String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );
      const or = [
        { description: rx },
        { category: rx },
        { reference: rx },
        { app: rx },
      ];
      if (!isNaN(search)) or.push({ amount: Number(search) });
      f.$and = [{ $or: or }];
    }
    const so = {
      "-date": { date: -1 },
      date: { date: 1 },
      "-amount": { amount: -1 },
      amount: { amount: 1 },
    }[sort] || { date: -1 };
    const p = Math.max(1, +page),
      l = Math.min(100, +limit || 20);
    const [items, total] = await Promise.all([
      Tx.find(f)
        .sort(so)
        .skip((p - 1) * l)
        .limit(l),
      Tx.countDocuments(f),
    ]);
    s.json({ items, total, page: p, pages: Math.ceil(total / l) });
  }),
);
r.post(
  "/transactions",
  wrap(async (q, s) =>
    s.status(201).json(await fin.create(q.userId, S.tx.parse(q.body))),
  ),
);
r.put(
  "/transactions/:id",
  wrap(async (q, s) =>
    s.json(await fin.update(q.userId, q.params.id, S.tx.parse(q.body))),
  ),
);
r.delete(
  "/transactions/:id",
  wrap(async (q, s) => {
    await fin.remove(q.userId, q.params.id);
    s.status(204).end();
  }),
);
r.get(
  "/dashboard",
  wrap(async (q, s) => {
    const u = new (require("mongoose").Types.ObjectId)(q.userId);
    const [accounts, agg, recent] = await Promise.all([
      Account.find({ user: u }),
      Tx.aggregate([
        { $match: { user: u, type: { $ne: "transfer" } } },
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]),
      Tx.find({ user: u }).sort({ date: -1 }).limit(5),
    ]);
    const t = Object.fromEntries(agg.map((a) => [a._id, a.total]));
    s.json({
      totalIncome: t.income || 0,
      totalExpense: t.expense || 0,
      savings: (t.income || 0) - (t.expense || 0),
      totalBalance: accounts.reduce((a, x) => a + x.balance, 0),
      cashBalance: accounts
        .filter((a) => a.type === "cash")
        .reduce((a, x) => a + x.balance, 0),
      accounts,
      recent,
    });
  }),
);
r.use(require("./extra"));
module.exports = r;
