import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (roles && !roles.includes(user.role))
    return (
      <main className="page">
        <div className="error"><strong>No permission.</strong><br />Your account ({user.role}) cannot open this page.<br /><Link className="link" to="/admin">Back to orders</Link></div>
      </main>
    );
  return children;
}
