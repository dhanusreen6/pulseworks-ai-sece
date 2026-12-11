import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../services/api.js";
import socket, {
  connectSocket,
  disconnectSocket,
} from "../services/socket.js";

const API_URL = "/auth";
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let isMounted = true;

    api
      .get(`${API_URL}/me`)
      .then(({ data }) => {
        if (isMounted) setUser(data.user);
      })
      .catch((error) => {
        if (!isMounted) return;
        if (error.response?.status !== 401) {
          setAuthError(
            error.response?.data?.message ??
              "Unable to verify your session. Check that the API server is running."
          );
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handleSocketAuthError = (error) => {
      if (
        !["TOKEN_EXPIRED", "TOKEN_INVALID", "TOKEN_MISSING"].includes(
          error.data?.code
        )
      ) {
        return;
      }

      localStorage.removeItem("token");
      disconnectSocket();
      setUser(null);
      setAuthError("");
    };

    socket.on("connect_error", handleSocketAuthError);
    return () => socket.off("connect_error", handleSocketAuthError);
  }, []);

  useEffect(() => {
    if (user && localStorage.getItem("token")) {
      connectSocket();
      return () => disconnectSocket();
    }

    disconnectSocket();
    return undefined;
  }, [user]);

  const setAuthenticatedUser = useCallback((authenticatedUser) => {
    setUser(authenticatedUser);
    setAuthError("");
  }, []);

  const logout = useCallback(async () => {
    disconnectSocket();
    localStorage.removeItem("token");
    setUser(null);
    setAuthError("");
    await api.post(`${API_URL}/logout`);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, authError, setAuthenticatedUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
