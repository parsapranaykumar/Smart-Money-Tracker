const r = require("express").Router();
const fs = require("fs"),
  path = require("path"),
  crypto = require("crypto"),
  multer = require("multer"),
  { z } = require("zod");
const Tx = require("../models/Transaction"),
  Budget = require("../models/Budget"),
  Rec = require("../models/Recurring"),
  Account = require("../models/Account");
const { wrap } = require("../middleware/auth"),
  S = require("../validators/schemas"),
  fin = require("../services/financeService"),
  rs = require("../services/recurringService"),
  { toCsv, parseCsv } = require("../utils/csv");
const OID = (id) => new (require("mongoose").Types.ObjectId)(id);
const mStart = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
};
// budgets
r.get(
  "/budgets",
  wrap(async (q, s) => {
    const bs = await Budget.find({ user: q.userId });
    const sp = await Tx.aggregate([
      {
        $match: {
          user: OID(q.userId),
          type: "expense",
          date: { $gte: mStart() },
        },
      },
      { $group: { _id: "$category", t: { $sum: "$amount" } } },
    ]);
    const m = Object.fromEntries(sp.map((x) => [x._id, x.t]));
    s.json(
      bs.map((b) => {
        const spent = m[b.category] || 0,
          pct = Math.round((spent / b.limit) * 100);
        return {
          ...b.toObject(),
          spent,
          remaining: b.limit - spent,
          percent: pct,
          status: pct >= 100 ? "exceeded" : pct >= 80 ? "warning" : "ok",
        };
      }),
    );
  }),
);
const B = z.object({
  category: z.string().min(1),
  limit: z.number().positive(),
});
r.post(
  "/budgets",
  wrap(async (q, s) =>
    s
      .status(201)
      .json(await Budget.create({ ...B.parse(q.body), user: q.userId })),
  ),
);
r.put(
  "/budgets/:id",
  wrap(async (q, s) =>
    s.json(
      await Budget.findOneAndUpdate(
        { _id: q.params.id, user: q.userId },
        B.parse(q.body),
        { new: true },
      ),
    ),
  ),
);
r.delete(
  "/budgets/:id",
  wrap(async (q, s) => {
    await Budget.deleteOne({ _id: q.params.id, user: q.userId });
    s.status(204).end();
  }),
);
// recurring
const R_ = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number().positive(),
  description: z.string().min(1),
  category: z.string().optional(),
  method: z.enum(["cash", "upi", "bank"]).default("bank"),
  account: z.string().regex(/^[a-f\d]{24}$/i),
  frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
  active: z.boolean().optional(),
});
r.get(
  "/recurring",
  wrap(async (q, s) =>
    s.json(await Rec.find({ user: q.userId }).sort({ nextDue: 1 })),
  ),
);
r.post(
  "/recurring",
  wrap(async (q, s) => {
    const d = R_.parse(q.body);
    s.status(201).json(
      await Rec.create({ ...d, user: q.userId, nextDue: d.startDate }),
    );
  }),
);
r.put(
  "/recurring/:id",
  wrap(async (q, s) =>
    s.json(
      await Rec.findOneAndUpdate(
        { _id: q.params.id, user: q.userId },
        R_.partial().parse(q.body),
        { new: true },
      ),
    ),
  ),
);
r.delete(
  "/recurring/:id",
  wrap(async (q, s) => {
    await Rec.deleteOne({ _id: q.params.id, user: q.userId });
    s.status(204).end();
  }),
);
r.post(
  "/recurring/process",
  wrap(async (q, s) =>
    s.json({ created: await rs.processDue(new Date(), q.userId) }),
  ),
);
// reports
r.get(
  "/reports",
  wrap(async (q, s) => {
    const u = OID(q.userId),
      m = { user: u, type: { $ne: "transfer" } };
    if (q.query.from || q.query.to)
      m.date = {
        ...(q.query.from && { $gte: new Date(q.query.from) }),
        ...(q.query.to && { $lte: new Date(q.query.to) }),
      };
    const [monthly, byCategory, byMethod] = await Promise.all([
      Tx.aggregate([
        { $match: m },
        {
          $group: {
            _id: {
              m: {
                $dateToString: {
                  format: FMT[q.query.group] || "%Y-%m",
                  date: "$date",
                },
              },
              t: "$type",
            },
            total: { $sum: "$amount" },
          },
        },
        { $sort: { "_id.m": 1 } },
      ]),
      Tx.aggregate([
        { $match: { ...m, type: "expense" } },
        { $group: { _id: "$category", total: { $sum: "$amount" } } },
      ]),
      Tx.aggregate([
        { $match: { ...m, type: "expense" } },
        { $group: { _id: "$method", total: { $sum: "$amount" } } },
      ]),
    ]);
    const mm = {};
    monthly.forEach((x) => {
      (mm[x._id.m] ??= { month: x._id.m, income: 0, expense: 0 })[x._id.t] =
        x.total;
    });
    s.json({ monthly: Object.values(mm), byCategory, byMethod });
  }),
);
// csv
const COLS = [
  "date",
  "type",
  "amount",
  "description",
  "category",
  "method",
  "reference",
];
r.get(
  "/export/csv",
  wrap(async (q, s) => {
    const { type, from, to, account } = q.query;
    const f = { user: q.userId };
    if (type) f.type = type;
    if (account) f.$or = [{ account }, { toAccount: account }];
    if (from || to)
      f.date = {
        ...(from && { $gte: new Date(from) }),
        ...(to && { $lte: new Date(to) }),
      };
    const rows = (await Tx.find(f).sort({ date: -1 }).lean()).map((t) => ({
      ...t,
      date: t.date.toISOString().slice(0, 10),
    }));
    s.type("text/csv").attachment("transactions.csv").send(toCsv(rows, COLS));
  }),
);
r.post(
  "/import/preview",
  wrap(async (q, s) => {
    const rows = parseCsv(String(q.body.csv || ""));
    const need = ["date", "description", "amount", "type"];
    if (!rows.length || need.some((c) => !(c in rows[0])))
      return s
        .status(400)
        .json({ message: "CSV needs columns: " + need.join(", ") });
    const refs = new Set(
      (
        await Tx.find({
          user: q.userId,
          reference: { $in: rows.map((x) => x.reference).filter(Boolean) },
        }).select("reference")
      ).map((x) => x.reference),
    );
    s.json(
      rows.map((x, i) => {
        const amt = Number(x.amount),
          ok =
            ["income", "expense"].includes(x.type) &&
            amt > 0 &&
            !isNaN(Date.parse(x.date));
        return {
          ...x,
          amount: amt,
          row: i + 1,
          valid: ok,
          duplicate: !!x.reference && refs.has(x.reference),
        };
      }),
    );
  }),
);
r.post(
  "/import/confirm",
  wrap(async (q, s) => {
    const { accountId, rows } = q.body;
    let created = 0,
      skipped = 0;
    for (const x of rows || []) {
      if (!x.valid || x.duplicate) {
        skipped++;
        continue;
      }
      await fin.create(
        q.userId,
        S.tx.parse({
          type: x.type,
          amount: x.amount,
          description: x.description,
          category: x.category || undefined,
          method: ["cash", "upi", "bank"].includes(x.method)
            ? x.method
            : "bank",
          account: accountId,
          date: x.date,
          reference: x.reference || undefined,
        }),
      );
      created++;
    }
    s.json({ created, skipped });
  }),
);
// receipts (files on disk, per-user folder; DB stores filename only)
const dir = (u) => path.join(process.env.UPLOAD_DIR || "uploads", String(u));
const EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const up = multer({
  storage: multer.diskStorage({
    destination: (q, f, cb) => {
      fs.mkdirSync(dir(q.userId), { recursive: true });
      cb(null, dir(q.userId));
    },
    filename: (q, f, cb) => cb(null, crypto.randomUUID() + EXT[f.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (q, f, cb) =>
    EXT[f.mimetype]
      ? cb(null, true)
      : cb(
          Object.assign(new Error("Only JPG, PNG, WebP allowed"), {
            status: 400,
          }),
        ),
});
r.post(
  "/transactions/:id/receipt",
  up.single("receipt"),
  wrap(async (q, s) => {
    const t = await Tx.findOne({
      _id: q.params.id,
      user: q.userId,
      type: "expense",
    });
    if (!t || !q.file)
      return s.status(400).json({ message: "Expense and file required" });
    if (t.receipt)
      fs.rmSync(path.join(dir(q.userId), t.receipt), { force: true });
    t.receipt = q.file.filename;
    await t.save();
    s.json(t);
  }),
);
r.get(
  "/transactions/:id/receipt",
  wrap(async (q, s) => {
    const t = await Tx.findOne({ _id: q.params.id, user: q.userId });
    if (!t?.receipt) return s.status(404).json({ message: "No receipt" });
    s.sendFile(path.resolve(dir(q.userId), t.receipt));
  }),
);
// pdf report
const PDF = require("pdfkit"),
  User = require("../models/User");
r.get(
  "/reports/pdf",
  wrap(async (q, s) => {
    const f = { user: q.userId };
    const { from, to } = q.query;
    if (from || to)
      f.date = {
        ...(from && { $gte: new Date(from) }),
        ...(to && { $lte: new Date(to) }),
      };
    const [u, txs] = await Promise.all([
      User.findById(q.userId),
      Tx.find(f).sort({ date: -1 }).limit(500).lean(),
    ]);
    const sum = (t) =>
      txs.filter((x) => x.type === t).reduce((a, x) => a + x.amount, 0);
    const inc = sum("income"),
      exp = sum("expense");
    const cat = {};
    txs
      .filter((x) => x.type === "expense")
      .forEach(
        (x) =>
          (cat[x.category || "Other"] =
            (cat[x.category || "Other"] || 0) + x.amount),
      );
    const d = new PDF({ margin: 40 });
    s.type("application/pdf").attachment("report.pdf");
    d.pipe(s);
    const R = (n) => "Rs. " + n.toLocaleString("en-IN");
    d.fontSize(20).text("Smart Money Tracker - Financial Report");
    d.fontSize(11)
      .moveDown()
      .text("User: " + u.name)
      .text("Period: " + (from || "start") + " to " + (to || "today"))
      .text("Generated: " + new Date().toLocaleDateString());
    d.moveDown()
      .text("Total income: " + R(inc))
      .text("Total expenses: " + R(exp))
      .text("Savings: " + R(inc - exp));
    d.moveDown().fontSize(14).text("Category breakdown").fontSize(11);
    Object.entries(cat).forEach(([k, v]) => d.text(k + ": " + R(v)));
    d.moveDown().fontSize(14).text("Transactions (latest 500)").fontSize(9);
    txs.forEach((t) => {
      if (d.y > 740) d.addPage();
      d.text(
        `${t.date.toISOString().slice(0, 10)}  ${t.type}  ${R(t.amount)}  ${t.description}  ${t.category || ""}`,
      );
    });
    d.end();
  }),
);
// profile
r.get(
  "/profile",
  wrap(async (q, s) => {
    const u = await User.findById(q.userId);
    s.json({ id: u._id, name: u.name, email: u.email });
  }),
);
r.put(
  "/profile",
  wrap(async (q, s) => {
    const d = z
      .object({
        name: z.string().min(1).optional(),
        password: z.string().min(8).optional(),
      })
      .parse(q.body);
    const u = await User.findById(q.userId);
    if (d.name) u.name = d.name;
    if (d.password) u.password = await require("bcryptjs").hash(d.password, 10);
    await u.save();
    s.json({ id: u._id, name: u.name, email: u.email });
  }),
);
// account edit (opening balance change shifts balance by the delta)
r.put(
  "/accounts/:id",
  wrap(async (q, s) => {
    const d = S.account.parse(q.body);
    const a = await Account.findOne({ _id: q.params.id, user: q.userId });
    if (!a) return s.status(404).json({ message: "Not found" });
    a.balance += d.openingBalance - a.openingBalance;
    a.set(d);
    await a.save();
    s.json(a);
  }),
);
module.exports = r;
