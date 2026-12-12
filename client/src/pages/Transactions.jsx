import { useEffect, useState, useCallback } from "react";
import {
  Box,
  Button,
  MenuItem,
  Paper,
  TextField,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Pagination,
  Snackbar,
  Input,
} from "@mui/material";
import api, { errMsg } from "../services/api";
import { inr } from "./Dashboard";
const CATS = [
  "Salary",
  "Freelancing",
  "Business",
  "Gift",
  "Food",
  "Groceries",
  "Transportation",
  "Shopping",
  "Rent",
  "Electricity",
  "Internet",
  "Healthcare",
  "Education",
  "Entertainment",
  "Travel",
  "Other",
];
const blank = {
  type: "expense",
  amount: "",
  description: "",
  category: "Food",
  method: "cash",
  app: "",
  account: "",
  toAccount: "",
  date: new Date().toISOString().slice(0, 10),
  reference: "",
};
const S = ({ l, v, set, o, w = 130 }) => (
  <TextField
    select
    size="small"
    label={l}
    value={v}
    onChange={(e) => set(e.target.value)}
    sx={{ minWidth: w }}
  >
    <MenuItem value="">All</MenuItem>
    {o.map((x) => (
      <MenuItem key={x} value={x}>
        {x}
      </MenuItem>
    ))}
  </TextField>
);
export default function Transactions() {
  const [d, setD] = useState({ items: [], pages: 1 }),
    [acc, setAcc] = useState([]),
    [q, setQ] = useState({
      search: "",
      type: "",
      method: "",
      category: "",
      sort: "-date",
      page: 1,
    }),
    [f, setF] = useState(blank),
    [edit, setEdit] = useState(null),
    [m, setM] = useState("");
  const load = useCallback(
    () =>
      api
        .get("/transactions", {
          params: Object.fromEntries(
            Object.entries(q).filter(([, v]) => v !== ""),
          ),
        })
        .then((r) => setD(r.data)),
    [q],
  );
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    api.get("/accounts").then((r) => {
      setAcc(r.data);
      setF((x) => ({ ...x, account: r.data[0]?._id || "" }));
    });
  }, []);
  const save = async (e) => {
    e.preventDefault();
    const b = { ...f, amount: Number(f.amount) };
    Object.keys(b).forEach((k) => b[k] === "" && delete b[k]);
    if (b.type !== "transfer") delete b.toAccount;
    if (b.method !== "upi") delete b.app;
    try {
      edit
        ? await api.put("/transactions/" + edit, b)
        : await api.post("/transactions", b);
      setM(edit ? "Updated" : "Saved");
      setEdit(null);
      setF({ ...blank, account: f.account });
      load();
    } catch (x) {
      setM(errMsg(x));
    }
  };
  const del = async (id) => {
    if (!confirm("Delete transaction? Balances will be reversed.")) return;
    try {
      await api.delete("/transactions/" + id);
      load();
    } catch (x) {
      setM(errMsg(x));
    }
  };
  const exp = async () => {
    const r = await api.get("/export/csv", { responseType: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(r.data);
    a.download = "transactions.csv";
    a.click();
  };
  const imp = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const p = await api.post("/import/preview", { csv: await file.text() });
      const ok = p.data.filter((x) => x.valid && !x.duplicate);
      if (
        confirm(
          `${ok.length} of ${p.data.length} rows valid and new. Import into first selected account (${acc.find((a) => a._id === f.account)?.name})?`,
        )
      ) {
        const r = await api.post("/import/confirm", {
          accountId: f.account,
          rows: p.data,
        });
        setM(`Imported ${r.data.created}, skipped ${r.data.skipped}`);
        load();
      }
    } catch (x) {
      setM(errMsg(x));
    }
    e.target.value = "";
  };
  const rec = async (id, file) => {
    const fd = new FormData();
    fd.append("receipt", file);
    try {
      await api.post(`/transactions/${id}/receipt`, fd);
      setM("Receipt saved");
      load();
    } catch (x) {
      setM(errMsg(x));
    }
  };
  const viewRec = async (id) => {
    const r = await api.get(`/transactions/${id}/receipt`, {
      responseType: "blob",
    });
    window.open(URL.createObjectURL(r.data));
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Box display="grid" gap={2}>
      <Paper
        component="form"
        onSubmit={save}
        sx={{ p: 2, display: "flex", gap: 1.5, flexWrap: "wrap" }}
      >
        <Typography width="100%" variant="h6">
          {edit ? "Edit" : "Add"} transaction
        </Typography>
        {[
          ["type", ["income", "expense", "transfer"]],
          ["method", ["cash", "upi", "bank"]],
        ].map(([k, o]) => (
          <TextField
            key={k}
            select
            size="small"
            label={k}
            value={f[k]}
            onChange={set(k)}
            sx={{ minWidth: 120 }}
          >
            {o.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
        ))}
        {f.method === "upi" && (
          <TextField
            select
            size="small"
            label="UPI app"
            value={f.app}
            onChange={set("app")}
            sx={{ minWidth: 120 }}
          >
            {["googlepay", "phonepe", "paytm", "other"].map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField
          size="small"
          label="Description"
          value={f.description}
          onChange={set("description")}
          required
        />
        <TextField
          size="small"
          label="Amount"
          type="number"
          value={f.amount}
          onChange={set("amount")}
          required
        />
        {f.type !== "transfer" && (
          <TextField
            select
            size="small"
            label="Category"
            value={f.category}
            onChange={set("category")}
            sx={{ minWidth: 130 }}
          >
            {CATS.map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField
          select
          size="small"
          label={f.type === "transfer" ? "From" : "Account"}
          value={f.account}
          onChange={set("account")}
          sx={{ minWidth: 140 }}
          required
        >
          {acc.map((a) => (
            <MenuItem key={a._id} value={a._id}>
              {a.name}
            </MenuItem>
          ))}
        </TextField>
        {f.type === "transfer" && (
          <TextField
            select
            size="small"
            label="To"
            value={f.toAccount}
            onChange={set("toAccount")}
            sx={{ minWidth: 140 }}
            required
          >
            {acc.map((a) => (
              <MenuItem key={a._id} value={a._id}>
                {a.name}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField
          size="small"
          type="date"
          label="Date"
          InputLabelProps={{ shrink: true }}
          value={f.date}
          onChange={set("date")}
        />
        <TextField
          size="small"
          label="Reference"
          value={f.reference}
          onChange={set("reference")}
        />
        <Button type="submit" variant="contained" disabled={!acc.length}>
          {edit ? "Update" : "Save"}
        </Button>
        {edit && (
          <Button
            onClick={() => {
              setEdit(null);
              setF({ ...blank, account: f.account });
            }}
          >
            Cancel
          </Button>
        )}
        {!acc.length && (
          <Typography color="error">Create an account first.</Typography>
        )}
      </Paper>
      <Paper sx={{ p: 2, display: "flex", gap: 1.5, flexWrap: "wrap" }}>
        <TextField
          size="small"
          label="Search"
          value={q.search}
          onChange={(e) => setQ({ ...q, search: e.target.value, page: 1 })}
        />
        <S
          l="Type"
          v={q.type}
          set={(v) => setQ({ ...q, type: v, page: 1 })}
          o={["income", "expense", "transfer"]}
        />
        <S
          l="Method"
          v={q.method}
          set={(v) => setQ({ ...q, method: v, page: 1 })}
          o={["cash", "upi", "bank"]}
        />
        <S
          l="Category"
          v={q.category}
          set={(v) => setQ({ ...q, category: v, page: 1 })}
          o={CATS}
        />
        <TextField
          select
          size="small"
          label="Sort"
          value={q.sort}
          onChange={(e) => setQ({ ...q, sort: e.target.value })}
          sx={{ minWidth: 140 }}
        >
          {[
            ["-date", "Newest"],
            ["date", "Oldest"],
            ["-amount", "Highest"],
            ["amount", "Lowest"],
          ].map(([v, l]) => (
            <MenuItem key={v} value={v}>
              {l}
            </MenuItem>
          ))}
        </TextField>
        <Button onClick={exp}>Export CSV</Button>
        <Button component="label">
          Import CSV
          <input hidden type="file" accept=".csv" onChange={imp} />
        </Button>
      </Paper>
      <Paper sx={{ overflowX: "auto" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {["Date", "Description", "Category", "Method", "Amount", ""].map(
                (h) => (
                  <TableCell key={h}>{h}</TableCell>
                ),
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {d.items.map((t) => (
              <TableRow key={t._id}>
                <TableCell>{new Date(t.date).toLocaleDateString()}</TableCell>
                <TableCell>{t.description}</TableCell>
                <TableCell>{t.category || t.type}</TableCell>
                <TableCell>
                  {t.method}
                  {t.app && ` (${t.app})`}
                </TableCell>
                <TableCell
                  sx={{
                    color:
                      t.type === "income"
                        ? "success.main"
                        : t.type === "expense"
                          ? "error.main"
                          : "inherit",
                  }}
                >
                  {inr(t.amount)}
                </TableCell>
                <TableCell>
                  <Button
                    size="small"
                    onClick={() => {
                      setEdit(t._id);
                      setF({
                        ...blank,
                        ...t,
                        date: t.date.slice(0, 10),
                        account: t.account,
                        toAccount: t.toAccount || "",
                      });
                    }}
                  >
                    Edit
                  </Button>
                  <Button size="small" color="error" onClick={() => del(t._id)}>
                    Delete
                  </Button>
                  {t.type === "expense" &&
                    (t.receipt ? (
                      <Button size="small" onClick={() => viewRec(t._id)}>
                        Receipt
                      </Button>
                    ) : (
                      <Button size="small" component="label">
                        Attach
                        <input
                          hidden
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) =>
                            e.target.files[0] && rec(t._id, e.target.files[0])
                          }
                        />
                      </Button>
                    ))}
                </TableCell>
              </TableRow>
            ))}
            {!d.items.length && (
              <TableRow>
                <TableCell colSpan={6}>No transactions found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>
      <Pagination
        count={d.pages || 1}
        page={q.page}
        onChange={(_, p) => setQ({ ...q, page: p })}
      />
      <Snackbar
        open={!!m}
        autoHideDuration={3500}
        onClose={() => setM("")}
        message={m}
      />
    </Box>
  );
}
