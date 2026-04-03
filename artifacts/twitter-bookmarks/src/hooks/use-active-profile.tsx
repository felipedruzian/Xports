import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useGetProfiles, type Profile } from "@workspace/api-client-react";

const ACTIVE_PROFILE_STORAGE_KEY = "xport.activeProfileId";

type ActiveProfileContextValue = {
  profiles: Profile[];
  activeProfileId: number | null;
  activeProfile: Profile | null;
  isLoading: boolean;
  error: Error | null;
  setActiveProfileId: (profileId: number | null) => void;
};

const ActiveProfileContext = createContext<ActiveProfileContextValue | null>(null);

function readStoredProfileId(): number | null {
  if (typeof window === "undefined") return null;

  try {
    const value = window.localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
    if (!value) return null;
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function ActiveProfileProvider({ children }: { children: ReactNode }) {
  const [activeProfileId, setActiveProfileIdState] = useState<number | null>(() =>
    readStoredProfileId(),
  );
  const profilesQuery = useGetProfiles({
    query: {
      staleTime: 30_000,
    },
  });

  const setActiveProfileId = useCallback((profileId: number | null) => {
    setActiveProfileIdState(profileId);

    if (typeof window === "undefined") return;

    try {
      if (profileId) {
        window.localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, String(profileId));
      } else {
        window.localStorage.removeItem(ACTIVE_PROFILE_STORAGE_KEY);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const profiles = profilesQuery.data ?? [];

    if (profiles.length === 0) {
      if (activeProfileId !== null) {
        setActiveProfileId(null);
      }
      return;
    }

    const activeExists = profiles.some((profile) => profile.id === activeProfileId);
    if (!activeExists) {
      setActiveProfileId(profiles[0].id);
    }
  }, [activeProfileId, profilesQuery.data, setActiveProfileId]);

  const value = useMemo(() => {
    const profiles = profilesQuery.data ?? [];
    return {
      profiles,
      activeProfileId,
      activeProfile:
        profiles.find((profile) => profile.id === activeProfileId) ?? null,
      isLoading: profilesQuery.isLoading,
      error: (profilesQuery.error as Error | null) ?? null,
      setActiveProfileId,
    };
  }, [
    activeProfileId,
    profilesQuery.data,
    profilesQuery.error,
    profilesQuery.isLoading,
    setActiveProfileId,
  ]);

  return (
    <ActiveProfileContext.Provider value={value}>
      {children}
    </ActiveProfileContext.Provider>
  );
}

export function useActiveProfile() {
  const context = useContext(ActiveProfileContext);

  if (!context) {
    throw new Error("useActiveProfile must be used inside ActiveProfileProvider.");
  }

  return context;
}
