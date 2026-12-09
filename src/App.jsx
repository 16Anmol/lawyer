import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, ToastProvider, useAuth } from "./auth/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Pending from "./pages/Pending";
import Requests from "./pages/Requests";
import Queries from "./pages/Queries";
import QueryChat from "./pages/QueryChat";
import Cases from "./pages/Cases";
import CaseDetail from "./pages/CaseDetail";
import Chat from "./pages/Chat";
import Earnings from "./pages/Earnings";
import Profile from "./pages/Profile";

// Full-viewport loader while /me resolves.
function Booting() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontFamily: "var(--display)", fontSize: 22, color: "var(--maroon)" }}>
          LexNLand
        </div>
        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>Loading…</div>
      </div>
    </div>
  );
}

// Verified lawyers get the panel; unverified get the holding screen; the
// signed-out get login. This is the client half of spec §4's rule that only
// verified lawyers receive cases — the server enforces the same via
// requireVerified, so a tampered client still can't touch case routes.
function Guard({ children }) {
  const { lawyer, loading } = useAuth();
  if (loading) return <Booting />;
  if (!lawyer) return <Navigate to="/login" replace />;
  if (lawyer.status !== "verified") return <Navigate to="/pending" replace />;
  return children;
}

function PublicOnly({ children }) {
  const { lawyer, loading } = useAuth();
  if (loading) return <Booting />;
  if (lawyer && lawyer.status === "verified") return <Navigate to="/requests" replace />;
  if (lawyer) return <Navigate to="/pending" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
            <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
            <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/pending" element={<Pending />} />

            <Route element={<Guard><Layout /></Guard>}>
              <Route path="/requests" element={<Requests />} />
              <Route path="/queries" element={<Queries />} />
              <Route path="/queries/:id" element={<QueryChat />} />
              <Route path="/cases" element={<Cases mode="active" />} />
              <Route path="/completed" element={<Cases mode="completed" />} />
              <Route path="/cases/:id" element={<CaseDetail />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/earnings" element={<Earnings />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            <Route path="*" element={<Navigate to="/requests" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
