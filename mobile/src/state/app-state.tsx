import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DEFAULT_API_URL, setApiBaseUrl } from "@/lib/api";
import type { Registration, UserProfile } from "@/lib/types";

const STORAGE_KEY = "crewplay.app.v1";

interface Persisted {
  deviceId: string;
  profile: UserProfile | null;
  registrations: Registration[];
  apiUrl: string;
}

interface AppStateValue extends Persisted {
  ready: boolean;
  saveProfile: (profile: UserProfile) => void;
  addRegistration: (registration: Registration) => void;
  setApiUrl: (url: string) => void;
  reset: () => void;
}

const newDeviceId = () =>
  `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const initial = (): Persisted => ({
  deviceId: newDeviceId(),
  profile: null,
  registrations: [],
  apiUrl: DEFAULT_API_URL,
});

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Persisted>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const saved = { ...initial(), ...(JSON.parse(raw) as Partial<Persisted>) };
          setApiBaseUrl(saved.apiUrl);
          setState(saved);
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
  }, [state, ready]);

  const saveProfile = useCallback(
    (profile: UserProfile) => setState((s) => ({ ...s, profile })),
    []
  );
  const addRegistration = useCallback(
    (registration: Registration) =>
      setState((s) => ({
        ...s,
        registrations: [
          registration,
          ...s.registrations.filter((r) => r.session.id !== registration.session.id),
        ],
      })),
    []
  );
  const setApiUrl = useCallback((url: string) => {
    setApiBaseUrl(url);
    setState((s) => ({ ...s, apiUrl: url.trim().replace(/\/+$/, "") || DEFAULT_API_URL }));
  }, []);
  const reset = useCallback(() => {
    setApiBaseUrl(DEFAULT_API_URL);
    setState({ ...initial(), deviceId: state.deviceId });
  }, [state.deviceId]);

  const value = useMemo(
    () => ({ ...state, ready, saveProfile, addRegistration, setApiUrl, reset }),
    [state, ready, saveProfile, addRegistration, setApiUrl, reset]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}
