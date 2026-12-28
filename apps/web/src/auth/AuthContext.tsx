import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  refreshAccessToken,
  setAccessToken,
  setAuthenticationExpiredHandler,
  type AuthResponse,
  type AuthUser,
} from "../api/apiClient";
import { authApi } from "../api/authApi";

type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  signIn: (auth: AuthResponse) => void;
  signOut: () => Promise<string | null>;
  retrySession: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);

  const restoreSession = useCallback(async () => {
    setStatus("loading");

    try {
      const auth = await refreshAccessToken();
      setUser(auth.user);
      setStatus("authenticated");
    } catch (error) {
      setAccessToken(null);
      setUser(null);
      if (
        error instanceof ApiError &&
        (error.status === 400 || error.status === 401)
      ) {
        setStatus("unauthenticated");
      } else {
        setStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    setAuthenticationExpiredHandler(() => {
      setUser(null);
      setStatus("unauthenticated");
    });
    void restoreSession();

    return () => setAuthenticationExpiredHandler(null);
  }, [restoreSession]);

  const signIn = useCallback((auth: AuthResponse) => {
    setAccessToken(auth.accessToken);
    setUser(auth.user);
    setStatus("authenticated");
  }, []);

  const signOut = useCallback(async () => {
    let errorMessage: string | null = null;
    try {
      await authApi.logout();
    } catch (error) {
      errorMessage =
        error instanceof Error ? error.message : "Unable to log out.";
    } finally {
      setAccessToken(null);
      setUser(null);
      setStatus("unauthenticated");
    }

    return errorMessage;
  }, []);

  return (
    <AuthContext.Provider
      value={{ status, user, signIn, signOut, retrySession: restoreSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
