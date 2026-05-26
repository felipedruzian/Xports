import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  readSessionToken,
  removeSessionToken,
  useStartSession,
  writeSessionToken,
} from "@workspace/api-client-react";

type AuthContextValue = {
  isAuthenticated: boolean;
  sessionToken: string | null;
  isStarting: boolean;
  error: Error | null;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessionToken, setSessionTokenState] = useState<string | null>(() =>
    readSessionToken(),
  );
  const [error, setError] = useState<Error | null>(null);
  const startedRef = useRef(false);
  const startSession = useStartSession();

  useEffect(() => {
    if (sessionToken) return;
    if (startedRef.current) return;
    startedRef.current = true;
    startSession.mutate(undefined, {
      onSuccess: (data) => {
        writeSessionToken(data.sessionToken);
        setSessionTokenState(data.sessionToken);
      },
      onError: (err) => {
        setError(err as unknown as Error);
        startedRef.current = false;
      },
    });
  }, [sessionToken, startSession]);

  const logout = useCallback(() => {
    removeSessionToken();
    setSessionTokenState(null);
    startedRef.current = false;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: Boolean(sessionToken),
        sessionToken,
        isStarting: startSession.isPending,
        error,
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
