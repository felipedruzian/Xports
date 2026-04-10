import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { readSessionToken, writeSessionToken, removeSessionToken } from "@workspace/api-client-react";

type AuthContextValue = {
  isAuthenticated: boolean;
  sessionToken: string | null;
  setSessionToken: (token: string) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessionToken, setSessionTokenState] = useState<string | null>(() =>
    readSessionToken(),
  );

  const setSessionToken = useCallback((token: string) => {
    writeSessionToken(token);
    setSessionTokenState(token);
  }, []);

  const logout = useCallback(() => {
    removeSessionToken();
    setSessionTokenState(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: Boolean(sessionToken),
        sessionToken,
        setSessionToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
