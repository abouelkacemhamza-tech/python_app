import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./Authcontext";

const PublicRoute = () => {
  const { token } = useAuth();
  return token ? <Navigate to="/dashboard" replace /> : <Outlet />;
};
export default PublicRoute;