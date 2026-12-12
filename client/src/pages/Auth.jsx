import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Paper,
  TextField,
  Typography,
  Alert,
} from "@mui/material";
import { useAuth } from "../context/Auth";
import { errMsg } from "../services/api";
export default function Auth({ mode }) {
  const { login, register } = useAuth(),
    nav = useNavigate(),
    [f, setF] = useState({ name: "", email: "", password: "" }),
    [err, setErr] = useState("");
  const reg = mode === "register";
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await (reg ? register(f) : login(f));
      nav("/");
    } catch (x) {
      setErr(errMsg(x));
    }
  };
  return (
    <Box display="flex" justifyContent="center" mt={8}>
      <Paper
        component="form"
        onSubmit={submit}
        sx={{ p: 4, width: 360, display: "grid", gap: 2 }}
      >
        <Typography variant="h5">
          {reg ? "Create account" : "Sign in"}
        </Typography>
        {err && <Alert severity="error">{err}</Alert>}
        {reg && (
          <TextField
            label="Name"
            value={f.name}
            onChange={set("name")}
            required
          />
        )}
        <TextField
          label="Email"
          type="email"
          value={f.email}
          onChange={set("email")}
          required
        />
        <TextField
          label="Password (min 8)"
          type="password"
          value={f.password}
          onChange={set("password")}
          required
        />
        <Button type="submit" variant="contained">
          {reg ? "Register" : "Login"}
        </Button>
        <Link to={reg ? "/login" : "/register"}>
          {reg ? "Have an account? Login" : "New here? Register"}
        </Link>
      </Paper>
    </Box>
  );
}
