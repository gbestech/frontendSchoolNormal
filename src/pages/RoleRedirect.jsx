import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RoleRedirect() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading dashboard...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const role = String(user.role || "")
    .trim()
    .toLowerCase();

  switch (role) {
    case "admin":
      return <Navigate to="/admin" replace />;

    case "teacher":
      return <Navigate to="/teacher" replace />;

    case "parent":
      return <Navigate to="/parent" replace />;

    case "student":
      return <Navigate to="/student" replace />;

    default:
      return <Navigate to="/login" replace />;
  }
}
