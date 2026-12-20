import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { loginAccount, registerAccount } from "../services/api";

const AUTH_STORAGE_KEY = "guided_selling_auth_v1";
const AuthContext = createContext(null);

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.access_token && parsed.email) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredAuth);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }, [user]);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginAccount({ email, password });
    const session = {
      access_token: data.access_token,
      token_type: data.token_type || "bearer",
      role: data.role || "customer",
      email: email.trim().toLowerCase(),
    };
    setUser(session);
    return session;
  }, []);

  const register = useCallback(
    async ({ email, password }) => {
      await registerAccount({ email, password });
      return login({ email, password });
    },
    [login]
  );

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token: user?.access_token || null,
        isAuthenticated: Boolean(user?.access_token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải được dùng bên trong AuthProvider.");
  return ctx;
}
