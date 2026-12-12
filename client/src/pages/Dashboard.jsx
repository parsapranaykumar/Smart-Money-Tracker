import { useEffect, useState } from "react";
import {
  Grid,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  LinearProgress,
  Box,
} from "@mui/material";
import api from "../services/api";
export const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const Card = ({ t, v, c }) => (
  <Grid item xs={12} sm={6} md={3}>
    <Paper sx={{ p: 2 }}>
      <Typography color="text.secondary">{t}</Typography>
      <Typography variant="h5" color={c}>
        {inr(v)}
      </Typography>
    </Paper>
  </Grid>
);
export default function Dashboard() {
  const [d, setD] = useState(null),
    [b, setB] = useState([]);
  useEffect(() => {
    api.get("/dashboard").then((r) => setD(r.data));
    api.get("/budgets").then((r) => setB(r.data));
  }, []);
  if (!d) return <LinearProgress />;
  return (
    <Grid container spacing={2}>
      <Card t="Total balance" v={d.totalBalance} />
      <Card t="Cash" v={d.cashBalance} />
      <Card t="Income" v={d.totalIncome} c="success.main" />
      <Card t="Expenses" v={d.totalExpense} c="error.main" />
      <Grid item xs={12} md={6}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">Accounts</Typography>
          {d.accounts.length ? (
            d.accounts.map((a) => (
              <ListItem key={a._id}>
                <ListItemText primary={a.name} secondary={a.type} />
                {inr(a.balance)}
              </ListItem>
            ))
          ) : (
            <Typography>No accounts yet — add one.</Typography>
          )}
        </Paper>
      </Grid>
      <Grid item xs={12} md={6}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">Recent</Typography>
          <List>
            {d.recent.map((t) => (
              <ListItem key={t._id}>
                <ListItemText
                  primary={t.description}
                  secondary={new Date(t.date).toLocaleDateString()}
                />
                <Typography
                  color={
                    t.type === "income"
                      ? "success.main"
                      : t.type === "expense"
                        ? "error.main"
                        : "inherit"
                  }
                >
                  {inr(t.amount)}
                </Typography>
              </ListItem>
            ))}
          </List>
        </Paper>
      </Grid>
      <Grid item xs={12}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">Budgets</Typography>
          {b.map((x) => (
            <Box key={x._id} my={1}>
              <Typography>
                {x.category}: {inr(x.spent)} / {inr(x.limit)}{" "}
                {x.status !== "ok" && `(${x.status})`}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={Math.min(100, x.percent)}
                color={
                  x.status === "ok"
                    ? "primary"
                    : x.status === "warning"
                      ? "warning"
                      : "error"
                }
              />
            </Box>
          ))}
        </Paper>
      </Grid>
    </Grid>
  );
}
