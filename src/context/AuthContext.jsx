import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { authApi } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (error) {
      console.error("Error loading saved user:", error);
      localStorage.removeItem("user");
      return null;
    }
  });

  const [loading, setLoading] = useState(true);

  // SAVE USER
  const saveUser = useCallback((userData) => {
    if (!userData) {
      setUser(null);
      localStorage.removeItem("user");
      return;
    }

    const updatedUser = {
      ...userData,
      assigned_classes: Array.isArray(userData.assigned_classes)
        ? userData.assigned_classes
        : [],
      assigned_class_count: Array.isArray(userData.assigned_classes)
        ? userData.assigned_classes.length
        : 0,
      children: Array.isArray(userData.children) ? userData.children : [],
      children_count: Array.isArray(userData.children)
        ? userData.children.length
        : 0,
    };

    setUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
  }, []);

  // REFRESH USER
  const refreshUser = useCallback(async () => {
    try {
      const response = await authApi.me();

      if (!response.data?.success || !response.data?.user) {
        throw new Error("Your session is invalid.");
      }

      saveUser(response.data.user);

      return response.data.user;
    } catch (error) {
      console.error(
        "Unable to refresh user:",
        error.response?.data || error.message,
      );

      throw error;
    }
  }, [saveUser]);

  // CHECK EXISTING PHP SESSION
  useEffect(() => {
    let mounted = true;

    const checkAuthentication = async () => {
      try {
        const response = await authApi.me();

        if (!response.data?.success || !response.data?.user) {
          throw new Error("Your session has expired.");
        }

        if (mounted) {
          saveUser(response.data.user);
        }
      } catch (error) {
        console.error(
          "Authentication check failed:",
          error.response?.data || error.message,
        );

        // Clear only when the server confirms the session is invalid.
        if (
          mounted &&
          error.response &&
          [401, 403].includes(error.response.status)
        ) {
          setUser(null);
          localStorage.removeItem("user");
        } else if (mounted && !error.response) {
          // Network error: retain saved user temporarily.
          console.error("PHP server could not be reached.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    checkAuthentication();

    return () => {
      mounted = false;
    };
  }, [saveUser]);

  // LOGIN
  const login = async (email, password) => {
    try {
      const response = await authApi.login(email, password);

      if (!response.data?.success || !response.data?.user) {
        return {
          ok: false,
          error: response.data?.error || "Login failed.",
        };
      }

      saveUser(response.data.user);

      return {
        ok: true,
        user: response.data.user,
      };
    } catch (error) {
      console.error("Login error:", error.response?.data || error.message);

      return {
        ok: false,
        error:
          error.response?.data?.error ||
          (error.request
            ? "Cannot connect to the PHP server."
            : error.message) ||
          "Login failed.",
      };
    }
  };

  // LOGOUT
  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error("Logout error:", error.response?.data || error.message);
    } finally {
      setUser(null);
      localStorage.removeItem("user");
    }
  };

  const value = {
    user,
    setUser: saveUser,
    loading,
    login,
    logout,
    refreshUser,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }

  return context;
}
