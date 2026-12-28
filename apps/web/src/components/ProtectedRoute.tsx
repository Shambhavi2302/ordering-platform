import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import type { AuthUser } from "../api/apiClient";

interface ProtectedRouteProps {
  allowedRoles?: AuthUser["role"][];
}

export default function ProtectedRoute({
  allowedRoles,
}: ProtectedRouteProps) {
  const { status, retrySession, user } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return <p role="status">Checking your session...</p>;
  }

  if (status === "error") {
    return (
      <div role="alert">
        <p>Unable to verify your session.</p>
        <button type="button" onClick={retrySession}>
          Try again
        </button>
      </div>
    );
  }

  if (status !== "authenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && (!user || !allowedRoles.includes(user.role))) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
