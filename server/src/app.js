const express = require("express"),
  cors = require("cors");
const { errorHandler } = require("./middleware/auth");
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.get("/api/health", (q, s) => s.json({ ok: true }));
app.use("/api", require("./routes"));
app.use(errorHandler);
module.exports = app;
