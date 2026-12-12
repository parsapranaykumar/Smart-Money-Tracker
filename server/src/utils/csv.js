const q = (v) => {
  v = v == null ? "" : String(v);
  return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
};
exports.toCsv = (rows, cols) =>
  [cols.join(","), ...rows.map((r) => cols.map((c) => q(r[c])).join(","))].join(
    "\n",
  );
exports.parseCsv = (t) => {
  const rows = [];
  let row = [],
    f = "",
    inq = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inq) {
      if (c == '"' && t[i + 1] == '"') {
        f += '"';
        i++;
      } else if (c == '"') inq = false;
      else f += c;
    } else if (c == '"') inq = true;
    else if (c == ",") {
      row.push(f);
      f = "";
    } else if (c == "\n" || c == "\r") {
      if (c == "\r" && t[i + 1] == "\n") i++;
      row.push(f);
      f = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else f += c;
  }
  row.push(f);
  if (row.some((x) => x !== "")) rows.push(row);
  if (!rows.length) return [];
  const h = rows[0].map((x) => x.trim().toLowerCase());
  return rows
    .slice(1)
    .map((r) => Object.fromEntries(h.map((k, i) => [k, (r[i] || "").trim()])));
};
