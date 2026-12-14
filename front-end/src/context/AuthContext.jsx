import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./contexts";
import api, { tokenStore } from "../utils/axiosClient";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // Không có token đã lưu thì không cần chờ khôi phục phiên.
  const [loading, setLoading] = useState(() =>
    Boolean(tokenStore.get() || tokenStore.refresh()),
  );

  useEffect(() => {
    const abort = new AbortController();
    if (!tokenStore.get() && !tokenStore.refresh()) return () => abort.abort();
    api
      .get("auth/me", { signal: abort.signal })
      .then((response) => setUser(response.data.data))
      .catch((error) => {
        if (error.code !== "ERR_CANCELED") tokenStore.clear();
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("auth/login", { email, password });
    tokenStore.save(data);
    setUser(data.data);
    return data.data;
  }, []);

  const register = useCallback(async (payload) => {
    await api.post("auth/register", payload);
  }, []);

  // Thu hồi JWT trên server nếu gọi được; dù mất mạng vẫn xóa phiên giao diện.
  const logout = useCallback(async () => {
    let serverRevoked = false;
    try {
      await api.post("auth/logout", {
        refreshToken: tokenStore.refresh() || undefined,
      });
      serverRevoked = true;
    } catch (error) {
      console.warn("Không thể thu hồi token trên server:", error.message);
    } finally {
      tokenStore.clear();
      setUser(null);
    }
    return serverRevoked;
  }, []);

  const value = useMemo(
    () => ({
      user,
      setUser,
      loading,
      login,
      register,
      logout,
      isAuthenticated: Boolean(user),
      isManager: ["manager", "admin"].includes(user?.role),
      isAdmin: user?.role === "admin",
    }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
