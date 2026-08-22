import { createContext, useContext, useEffect, useState } from "react";
import client from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  // Restore session on first load
  useEffect(() => {
    if (!localStorage.getItem("set_token")) {
      setBooting(false);
      return;
    }
    client
      .get("/auth/me")
      .then((r) => setUser(r.data))
      .catch(() => localStorage.removeItem("set_token"))
      .finally(() => setBooting(false));
  }, []);

  const persist = (data) => {
    localStorage.setItem("set_token", data.access_token);
    setUser(data.user);
    return data;
  };

  const login = async (email, password) =>
    persist((await client.post("/auth/login", { email, password })).data);

  const register = async (payload) =>
    persist((await client.post("/auth/register", payload)).data);

  const logout = () => {
    localStorage.removeItem("set_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, booting, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
