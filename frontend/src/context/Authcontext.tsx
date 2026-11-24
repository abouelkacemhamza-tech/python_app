/* eslint-disable react-refresh/only-export-components */
import { getUser, type User } from "@/api/auth";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type AuthContextType = {
  user: User | null;
  setUser: (user: User | null) => void;
  token: string | null;
  setAuthToken: (token: string) => void;
  clearAuthToken: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token")
  );

  const [user, setUser] = useState<User | null>(null);

  const setAuthToken = (token: string) => {
    setToken(token);
    localStorage.setItem("token", token);
  };

  const clearAuthToken = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
  }, []);

  useEffect(() => {
    window.addEventListener("auth:unauthorized", clearAuthToken);
    return () => {
      window.removeEventListener("auth:unauthorized", clearAuthToken);
    };
  }, [clearAuthToken]);

  useEffect(() => {
    if (!token) return;

    const fetchUser = async () => {
      try {
        const data = await getUser();
        setUser(data);
      } catch (error) {
        console.error("Failed to fetch user data:", error);
        setUser(null);
      }
    };

    fetchUser();
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, setUser, token, setAuthToken, clearAuthToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
