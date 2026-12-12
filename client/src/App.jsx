import { useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  Outlet,
} from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Button,
  Container,
  Typography,
  Box,
  IconButton,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  useMediaQuery,
} from "@mui/material";
import { AuthProvider, useAuth } from "./context/Auth";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Accounts from "./pages/Accounts";
import Transactions from "./pages/Transactions";
import { Budgets, Recurring, Reports, Profile } from "./pages/More";
const LINKS = [
  ["/", "Dashboard"],
  ["/transactions", "Transactions"],
  ["/accounts", "Accounts"],
  ["/budgets", "Budgets"],
  ["/recurring", "Recurring"],
  ["/reports", "Reports"],
  ["/profile", "Profile"],
];
function Layout() {
  const { user, logout } = useAuth();
  const mobile = useMediaQuery("(max-width:900px)");
  const [open, setOpen] = useState(false);
  if (!user) return <Navigate to="/login" />;
  return (
    <>
      <AppBar position="static">
        <Toolbar sx={{ gap: 1 }}>
          {mobile && (
            <IconButton
              color="inherit"
              aria-label="menu"
              onClick={() => setOpen(true)}
              sx={{ fontSize: 24 }}
            >
              ☰
            </IconButton>
          )}
          <Typography variant="h6" sx={{ mr: 2 }}>
            Smart Money
          </Typography>
          {!mobile &&
            LINKS.map(([to, l]) => (
              <Button
                key={to}
                color="inherit"
                component={NavLink}
                to={to}
                end={to === "/"}
              >
                {l}
              </Button>
            ))}
          <Box flex={1} />
          {!mobile && <Typography>{user.name}</Typography>}
          {!mobile && (
            <Button color="inherit" onClick={logout}>
              Logout
            </Button>
          )}
        </Toolbar>
      </AppBar>
      <Drawer open={open} onClose={() => setOpen(false)}>
        <List sx={{ width: 240 }}>
          {LINKS.map(([to, l]) => (
            <ListItemButton
              key={to}
              component={NavLink}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
            >
              <ListItemText primary={l} />
            </ListItemButton>
          ))}
          <ListItemButton onClick={logout}>
            <ListItemText primary={`Logout (${user.name})`} />
          </ListItemButton>
        </List>
      </Drawer>
      <Container sx={{ py: 3, px: { xs: 1.5, sm: 3 } }}>
        <Outlet />
      </Container>
    </>
  );
}
export default () => (
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="accounts" element={<Accounts />} />
          <Route path="budgets" element={<Budgets />} />
          <Route path="recurring" element={<Recurring />} />
          <Route path="reports" element={<Reports />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);
