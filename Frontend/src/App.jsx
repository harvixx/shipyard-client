import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Toaster } from "sonner";
import { AnimatePresence } from "framer-motion";
import { attemptSilentRefresh, setAuthData, clearAuth, fetchUser } from "./store/slices/authSlice";
import Login from "./pages/Login";
import AuthCallback from "./pages/AuthCallback";
import Dashboard from "./pages/Dashboard";
import NewProject from "./pages/NewProject";
import ProjectDetails from "./pages/ProjectDetails";
import Settings from "./pages/Settings";
import Landing from "./pages/Landing";
import Documentation from "./pages/Documentation";
import PublicDocs from "./pages/PublicDocs";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import ErrorBoundary from "./components/common/ErrorBoundary";

function AnimatedRoutes() {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/documentation" element={<PublicDocs />} />
        
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/projects/new" element={<NewProject />} />
            <Route path="/projects/:id" element={<ProjectDetails />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/docs" element={<Documentation />} />
          </Route>
        </Route>
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(attemptSilentRefresh());

    const handleUnauthorized = () => {
      dispatch(clearAuth());
    };

    const handleTokenRefreshed = (e) => {
      dispatch(setAuthData(e.detail.accessToken));
      dispatch(fetchUser());
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    window.addEventListener("auth:token-refreshed", handleTokenRefreshed);

    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
      window.removeEventListener("auth:token-refreshed", handleTokenRefreshed);
    };
  }, [dispatch]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster richColors position="top-center" theme="dark" closeButton />
        <AnimatedRoutes />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;