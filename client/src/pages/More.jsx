import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Paper,
  TextField,
  Typography,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Snackbar,
} from "@mui/material";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
} from "recharts";
import api, { errMsg } from "../services/api";
import { inr } from "./Dashboard";
export function Budgets() {
  const [l, setL] = useState([]),
    [f, setF] = useState({ category: "Food", limit: "" }),
    [m, setM] = useState("");
  const load = () => api.get("/budgets").then((r) => setL(r.data));
  useEffect(() => {
    load();
  }, []);
  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post("/budgets", { ...f, limit: Number(f.limit) });
      load();
    } catch (x) {
      setM(errMsg(x));
    }
  };
  return (
    <Box display="grid" gap={2}>
      <Paper
        component="form"
        onSubmit={add}
        sx={{ p: 2, display: "flex", gap: 2 }}
      >
        <TextField
          label="Category"
          value={f.category}
          onChange={(e) => setF({ ...f, category: e.target.value })}
        />
        <TextField
          label="Monthly limit"
          type="number"
          value={f.limit}
          onChange={(e) => setF({ ...f, limit: e.target.value })}
          required
        />
        <Button type="submit" variant="contained">
          Add budget
        </Button>
      </Paper>
      <Paper>
        <List>
          {l.map((b) => (
            <ListItem key={b._id}>
              <ListItemText
                primary={`${b.category} — ${inr(b.spent)} of ${inr(b.limit)} (${b.percent}%)`}
                secondary={
                  b.status === "exceeded"
                    ? "Budget exceeded!"
                    : b.status === "warning"
                      ? "80% used"
                      : "On track"
                }
              />
              <Button
                color="error"
                onClick={async () => {
                  await api.delete("/budgets/" + b._id);
                  load();
                }}
              >
                Delete
              </Button>
            </ListItem>
          ))}
        </List>
      </Paper>
      <Snackbar
        open={!!m}
        autoHideDuration={3500}
        onClose={() => setM("")}
        message={m}
      />
    </Box>
  );
}
export function Recurring() {
  const [l, setL] = useState([]),
    [acc, setAcc] = useState([]),
    [f, setF] = useState({
      type: "expense",
      description: "",
      amount: "",
      category: "Rent",
      frequency: "monthly",
      startDate: new Date().toISOString().slice(0, 10),
      account: "",
    }),
    [m, setM] = useState("");
  const load = () => api.get("/recurring").then((r) => setL(r.data));
  useEffect(() => {
    load();
    api.get("/accounts").then((r) => {
      setAcc(r.data);
      setF((x) => ({ ...x, account: r.data[0]?._id || "" }));
    });
  }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post("/recurring", { ...f, amount: Number(f.amount) });
      load();
    } catch (x) {
      setM(errMsg(x));
    }
  };
  return (
    <Box display="grid" gap={2}>
      <Paper
        component="form"
        onSubmit={add}
        sx={{ p: 2, display: "flex", gap: 1.5, flexWrap: "wrap" }}
      >
        {[
          ["type", ["income", "expense"]],
          ["frequency", ["daily", "weekly", "monthly", "yearly"]],
        ].map(([k, o]) => (
          <TextField
            key={k}
            select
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
        <TextField
          label="Description"
          value={f.description}
          onChange={set("description")}
          required
        />
        <TextField
          label="Amount"
          type="number"
          value={f.amount}
          onChange={set("amount")}
          required
        />
        <TextField
          select
          label="Account"
          value={f.account}
          onChange={set("account")}
          sx={{ minWidth: 140 }}
        >
          {acc.map((a) => (
            <MenuItem key={a._id} value={a._id}>
              {a.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          type="date"
          label="Start"
          InputLabelProps={{ shrink: true }}
          value={f.startDate}
          onChange={set("startDate")}
        />
        <Button type="submit" variant="contained">
          Add
        </Button>
        <Button
          onClick={async () => {
            const r = await api.post("/recurring/process");
            setM(`Generated ${r.data.created}`);
            load();
          }}
        >
          Process due now
        </Button>
      </Paper>
      <Paper>
        <List>
          {l.map((r) => (
            <ListItem key={r._id}>
              <ListItemText
                primary={`${r.description} — ${inr(r.amount)} ${r.frequency}`}
                secondary={`Next due ${new Date(r.nextDue).toLocaleDateString()} • ${r.active ? "active" : "inactive"}`}
              />
              <Button
                onClick={async () => {
                  await api.put("/recurring/" + r._id, { active: !r.active });
                  load();
                }}
              >
                {r.active ? "Pause" : "Resume"}
              </Button>
              <Button
                color="error"
                onClick={async () => {
                  await api.delete("/recurring/" + r._id);
                  load();
                }}
              >
                Cancel
              </Button>
            </ListItem>
          ))}
        </List>
      </Paper>
      <Snackbar
        open={!!m}
        autoHideDuration={3500}
        onClose={() => setM("")}
        message={m}
      />
    </Box>
  );
}
export function Reports() {
  const [d, setD] = useState(null),
    [p, setP] = useState({ group: "month", from: "", to: "" });
  const prm = Object.fromEntries(Object.entries(p).filter(([, v]) => v));
  useEffect(() => {
    api.get("/reports", { params: prm }).then((r) => setD(r.data));
  }, [p]);
  const pdf = async () => {
    const r = await api.get("/reports/pdf", {
      params: prm,
      responseType: "blob",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(r.data);
    a.download = "report.pdf";
    a.click();
  };
  if (!d) return null;
  return (
    <Box display="grid" gap={2}>
      <Paper sx={{ p: 2, display: "flex", gap: 2, flexWrap: "wrap" }}>
        <TextField
          select
          size="small"
          label="Group by"
          value={p.group}
          onChange={(e) => setP({ ...p, group: e.target.value })}
          sx={{ minWidth: 120 }}
        >
          {["day", "week", "month", "year"].map((x) => (
            <MenuItem key={x} value={x}>
              {x}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          type="date"
          label="From"
          InputLabelProps={{ shrink: true }}
          value={p.from}
          onChange={(e) => setP({ ...p, from: e.target.value })}
        />
        <TextField
          size="small"
          type="date"
          label="To"
          InputLabelProps={{ shrink: true }}
          value={p.to}
          onChange={(e) => setP({ ...p, to: e.target.value })}
        />
        <Button variant="contained" onClick={pdf}>
          Download PDF
        </Button>
      </Paper>
      <Paper sx={{ p: 2, height: 320 }}>
        <Typography variant="h6">Income vs expense by {p.group}</Typography>
        <ResponsiveContainer>
          <BarChart data={d.monthly}>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="income" fill="#2e7d32" />
            <Bar dataKey="expense" fill="#d32f2f" />
          </BarChart>
        </ResponsiveContainer>
      </Paper>
      <Paper sx={{ p: 2, height: 320 }}>
        <Typography variant="h6">Spending by category</Typography>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={d.byCategory.map((x) => ({
                name: x._id || "Other",
                value: x.total,
              }))}
              dataKey="value"
              nameKey="name"
              label
            />
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </Paper>
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6">Spending by method</Typography>
        {d.byMethod.map((x) => (
          <Typography key={x._id}>
            {x._id}: {inr(x.total)}
          </Typography>
        ))}
      </Paper>
    </Box>
  );
}
export function Profile() {
  const [n, setN] = useState(""),
    [pw, setPw] = useState(""),
    [m, setM] = useState("");
  useEffect(() => {
    api.get("/profile").then((r) => setN(r.data.name));
  }, []);
  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put("/profile", { name: n, ...(pw && { password: pw }) });
      const u = JSON.parse(localStorage.getItem("user"));
      localStorage.setItem("user", JSON.stringify({ ...u, name: n }));
      setPw("");
      setM("Profile updated");
    } catch (x) {
      setM(errMsg(x));
    }
  };
  return (
    <Paper
      component="form"
      onSubmit={save}
      sx={{ p: 3, maxWidth: 400, display: "grid", gap: 2 }}
    >
      <Typography variant="h6">Profile</Typography>
      <TextField
        label="Name"
        value={n}
        onChange={(e) => setN(e.target.value)}
        required
      />
      <TextField
        label="New password (optional, min 8)"
        type="password"
        value={pw}
        onChange={(e) => setPw(e.target.value)}
      />
      <Button type="submit" variant="contained">
        Save
      </Button>
      <Snackbar
        open={!!m}
        autoHideDuration={3500}
        onClose={() => setM("")}
        message={m}
      />
    </Paper>
  );
}
