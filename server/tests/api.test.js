// Needs MongoDB: uses MONGODB_URI_TEST if set, else mongodb-memory-server (requires binary download).
const request = require("supertest");
const mongoose = require("mongoose");
let mongod, app;
const reg = async (a, email) =>
  (
    await request(a)
      .post("/api/auth/register")
      .send({ name: "T", email, password: "password1" })
  ).body.token;
const H = (t) => ({ Authorization: "Bearer " + t });
beforeAll(async () => {
  process.env.JWT_SECRET = "test";
  process.env.CLIENT_URL = "http://x";
  let uri = process.env.MONGODB_URI_TEST;
  if (!uri) {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
  }
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  app = require("../src/app");
}, 60000);
afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});
test("register, duplicate email, login, bad login", async () => {
  const t = await reg(app, "a@x.com");
  expect(t).toBeTruthy();
  expect(
    (
      await request(app)
        .post("/api/auth/register")
        .send({ name: "T", email: "a@x.com", password: "password1" })
    ).status,
  ).toBe(409);
  const l = await request(app)
    .post("/api/auth/login")
    .send({ email: "a@x.com", password: "password1" });
  expect(l.status).toBe(200);
  expect(JSON.stringify(l.body)).not.toMatch(/password/);
  expect(
    (
      await request(app)
        .post("/api/auth/login")
        .send({ email: "a@x.com", password: "nope" })
    ).status,
  ).toBe(401);
});
test("balances, transfer, edit, delete, isolation, search, budget, csv, pdf, recurring", async () => {
  const t = await reg(app, "b@x.com"),
    o = await reg(app, "c@x.com");
  const bank = (
      await request(app)
        .post("/api/accounts")
        .set(H(t))
        .send({ name: "HDFC", type: "savings", openingBalance: 1000 })
    ).body,
    cash = (
      await request(app)
        .post("/api/accounts")
        .set(H(t))
        .send({ name: "Cash", type: "cash" })
    ).body;
  const bal = async () =>
    Object.fromEntries(
      (await request(app).get("/api/accounts").set(H(t))).body.map((a) => [
        a.name,
        a.balance,
      ]),
    );
  const inc = (
    await request(app)
      .post("/api/transactions")
      .set(H(t))
      .send({
        type: "income",
        amount: 500,
        description: "Freelance",
        method: "upi",
        app: "googlepay",
        account: bank._id,
        category: "Freelancing",
      })
  ).body;
  expect((await bal()).HDFC).toBe(1500);
  await request(app)
    .post("/api/transactions")
    .set(H(t))
    .send({
      type: "transfer",
      amount: 200,
      description: "ATM",
      account: bank._id,
      toAccount: cash._id,
    });
  expect(await bal()).toEqual({ HDFC: 1300, Cash: 200 });
  const d = (await request(app).get("/api/dashboard").set(H(t))).body;
  expect(d.totalIncome).toBe(500);
  expect(d.totalExpense).toBe(0);
  await request(app)
    .put("/api/transactions/" + inc._id)
    .set(H(t))
    .send({
      type: "income",
      amount: 300,
      description: "Freelance",
      method: "upi",
      app: "googlepay",
      account: bank._id,
    });
  expect((await bal()).HDFC).toBe(1100);
  const ex = (
    await request(app)
      .post("/api/transactions")
      .set(H(t))
      .send({
        type: "expense",
        amount: 90,
        description: "Lunch",
        category: "Food",
        account: cash._id,
      })
  ).body;
  expect((await bal()).Cash).toBe(110);
  await request(app)
    .delete("/api/transactions/" + ex._id)
    .set(H(t));
  expect((await bal()).Cash).toBe(200);
  expect(
    (
      await request(app)
        .post("/api/transactions")
        .set(H(t))
        .send({
          type: "expense",
          amount: -5,
          description: "x",
          account: cash._id,
        })
    ).status,
  ).toBe(400);
  expect(
    (
      await request(app)
        .delete("/api/transactions/" + inc._id)
        .set(H(o))
    ).status,
  ).toBe(404);
  expect(
    (await request(app).get("/api/transactions").set(H(o))).body.total,
  ).toBe(0);
  expect(
    (
      await request(app)
        .get("/api/transactions?search=freel&type=income")
        .set(H(t))
    ).body.total,
  ).toBe(1);
  expect(
    (await request(app).get("/api/transactions/zzz/receipt").set(H(t))).status,
  ).toBe(400);
  await request(app)
    .post("/api/transactions")
    .set(H(t))
    .send({
      type: "expense",
      amount: 90,
      description: "Lunch",
      category: "Food",
      account: cash._id,
    });
  await request(app)
    .post("/api/budgets")
    .set(H(t))
    .send({ category: "Food", limit: 100 });
  expect(
    (await request(app).get("/api/budgets").set(H(t))).body[0].status,
  ).toBe("warning");
  expect((await request(app).get("/api/export/csv").set(H(t))).text).toMatch(
    /Freelance/,
  );
  const pv = await request(app)
    .post("/api/import/preview")
    .set(H(t))
    .send({
      csv: "date,description,amount,type,reference\n2026-01-01,Shop,10,expense,R1",
    });
  expect(pv.body[0].valid).toBe(true);
  expect(
    (
      await request(app)
        .post("/api/import/confirm")
        .set(H(t))
        .send({ accountId: cash._id, rows: pv.body })
    ).body.created,
  ).toBe(1);
  expect(
    (
      await request(app)
        .post("/api/import/preview")
        .set(H(t))
        .send({ csv: "foo\nbar" })
    ).status,
  ).toBe(400);
  const pdf = await request(app)
    .get("/api/reports/pdf")
    .set(H(t))
    .buffer()
    .parse((r, cb) => {
      const c = [];
      r.on("data", (x) => c.push(x));
      r.on("end", () => cb(null, Buffer.concat(c)));
    });
  expect(pdf.body.slice(0, 4).toString()).toBe("%PDF");
  await request(app)
    .post("/api/recurring")
    .set(H(t))
    .send({
      type: "expense",
      amount: 10,
      description: "Net",
      account: cash._id,
      frequency: "daily",
      startDate: new Date(Date.now() - 2 * 864e5).toISOString(),
    });
  const a = (await request(app).post("/api/recurring/process").set(H(t))).body
      .created,
    b = (await request(app).post("/api/recurring/process").set(H(t))).body
      .created;
  expect(a).toBeGreaterThanOrEqual(2);
  expect(b).toBe(0);
});
test("protected routes and health", async () => {
  expect((await request(app).get("/api/accounts")).status).toBe(401);
  expect((await request(app).get("/api/health")).body.ok).toBe(true);
});
