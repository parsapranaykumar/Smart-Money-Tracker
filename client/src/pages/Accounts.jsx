import { useEffect, useState } from "react";
import {
  Box,
  Button,
  MenuItem,
  Paper,
  TextField,
  Typography,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Snackbar,
} from "@mui/material";
import api, { errMsg } from "../services/api";
import { inr } from "./Dashboard";
export default function Accounts() {
  const [l, setL] = useState([]),
    [f, setF] = useState({ name: "", type: "savings", openingBalance: 0 }),
    [m, setM] = useState("");
  const load = () => api.get("/accounts").then((r) => setL(r.data));
  useEffect(() => {
    load();
  }, []);
  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post("/accounts", {
        ...f,
        openingBalance: Number(f.openingBalance),
      });
      setF({ ...f, name: "" });
      load();
    } catch (x) {
      setM(errMsg(x));
    }
  };
  const del = async (id) => {
    if (!confirm("Delete this account?")) return;
    try {
      await api.delete("/accounts/" + id);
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
        sx={{ p: 2, display: "flex", gap: 2, flexWrap: "wrap" }}
      >
        <TextField
          label="Name"
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
          required
        />
        <TextField
          select
          label="Type"
          value={f.type}
          onChange={(e) => setF({ ...f, type: e.target.value })}
          sx={{ minWidth: 140 }}
        >
          {["cash", "savings", "current", "other"].map((x) => (
            <MenuItem key={x} value={x}>
              {x}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Opening balance"
          type="number"
          value={f.openingBalance}
          onChange={(e) => setF({ ...f, openingBalance: e.target.value })}
        />
        <Button type="submit" variant="contained">
          Add account
        </Button>
      </Paper>
      <Paper>
        <List>
          {l.map((a) => (
            <ListItem key={a._id}>
              <ListItemText primary={a.name} secondary={a.type} />
              <Typography mr={2}>{inr(a.balance)}</Typography>
              <Button
                onClick={async () => {
                  const name = prompt("Account name", a.name);
                  if (!name) return;
                  const ob = prompt("Opening balance", a.openingBalance);
                  if (ob === null || isNaN(Number(ob))) return;
                  try {
                    await api.put("/accounts/" + a._id, {
                      name,
                      type: a.type,
                      openingBalance: Number(ob),
                    });
                    load();
                  } catch (x) {
                    setM(errMsg(x));
                  }
                }}
              >
                Edit
              </Button>
              <Button color="error" onClick={() => del(a._id)}>
                Delete
              </Button>
            </ListItem>
          ))}
          {!l.length && <ListItem>No accounts yet.</ListItem>}
        </List>
      </Paper>
      <Snackbar
        open={!!m}
        autoHideDuration={4000}
        onClose={() => setM("")}
        message={m}
      />
    </Box>
  );
}
