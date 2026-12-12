const jwt = require("jsonwebtoken");
exports.auth = (req, res, next) => {
  try {
    const t = (req.headers.authorization || "").replace("Bearer ", "");
    req.userId = jwt.verify(t, process.env.JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ message: "Unauthorized" });
  }
};
exports.wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
exports.errorHandler = (e, req, res, _n) => {
  if (e.name === "ZodError")
    return res
      .status(400)
      .json({ message: "Validation failed", errors: e.errors });
  if (e.name === "CastError")
    return res.status(400).json({ message: "Invalid id" });
  if (e.code === 11000)
    return res.status(409).json({ message: "Duplicate value" });
  res
    .status(e.status || 500)
    .json({ message: e.status ? e.message : "Server error" });
};
