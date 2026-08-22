import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** Layout-matching skeleton, not a spinner. */
function FullPageSkeleton() {
  return (
    <div className="grid min-h-[100dvh] place-items-center">
      <div className="w-64 space-y-3">
        <div className="h-8 w-40 animate-pulse rounded-[10px] bg-line" />
        <div className="h-4 w-full animate-pulse rounded bg-line/70" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-line/70" />
      </div>
    </div>
  );
}

export default function ProtectedRoute() {
  const { user, booting } = useAuth();
  if (booting) return <FullPageSkeleton />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
