import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

const ProtectedRoute = () => {
  const { user, isLoading, authError } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-sm text-[#64748B]">
        Checking your session...
      </main>
    );
  }

  if (authError) {
    return (
      <main className="grid min-h-dvh place-items-center px-6">
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700" role="alert">
          {authError}
        </p>
      </main>
    );
  }

  return user ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace state={{ from: location }} />
  );
};

export default ProtectedRoute;
