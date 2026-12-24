import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api, DEFAULT_API_URL, setApiBaseUrl, setAuthToken, setUnauthorizedHandler } from "@/lib/api";
import type { Account, AuthResult, Registration, UserProfile } from "@/lib/types";

const STORAGE_KEY = "crewplay.app.v1";

interface Persisted {
  deviceId: string;
  token: string | null;
  account: Account | null;
  profile: UserProfile | null;
  registrations: Registration[];
  apiUrl: string;
}

interface AppStateValue extends Persisted {
  ready: boolean;
  signIn: (result: AuthResult) => void;
  updateAccount: (account: Account) => void;
  signOut: () => void;
  saveProfile: (profile: UserProfile) => void;
  addRegistration: (registration: Registration) => void;
  setApiUrl: (url: string) => void;
  reset: () => void;
}

const newDeviceId = () =>
  `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const initial = (): Persisted => ({
  deviceId: newDeviceId(),
  token: null,
  account: null,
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
          // Release builds always use the built-in server address; only dev builds can override it.
          if (!__DEV__) saved.apiUrl = DEFAULT_API_URL;
          setApiBaseUrl(saved.apiUrl);
          setAuthToken(saved.token);
          setState(saved);
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
  }, [state, ready]);

  const signOut = useCallback(() => {
    setAuthToken(null);
    setState((s) => ({ ...initial(), deviceId: s.deviceId, apiUrl: s.apiUrl }));
  }, []);

  const updateAccount = useCallback((account: Account) => setState((s) => ({ ...s, account })), []);

  const signIn = useCallback((result: AuthResult) => {
    setAuthToken(result.token);
    setState((s) => {
      const sameUser = s.account?.id === result.account.id;
      return {
        ...s,
        token: result.token,
        account: result.account,
        profile: result.profile ?? (sameUser ? s.profile : null),
        registrations: sameUser ? s.registrations : [],
      };
    });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  // Refresh the account and server-side preferences once the saved session is loaded.
  const signedIn = ready && Boolean(state.token);
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    api
      .me()
      .then(({ account, profile }) => {
        if (active) setState((s) => ({ ...s, account, profile: profile ?? s.profile }));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [signedIn]);

  const saveProfile = useCallback((profile: UserProfile) => {
    setState((s) => ({ ...s, profile }));
    api.saveProfile(profile).catch(() => undefined);
  }, []);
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
    setAuthToken(null);
    setState({ ...initial(), deviceId: state.deviceId });
  }, [state.deviceId]);

  const value = useMemo(
    () => ({ ...state, ready, signIn, updateAccount, signOut, saveProfile, addRegistration, setApiUrl, reset }),
    [state, ready, signIn, updateAccount, signOut, saveProfile, addRegistration, setApiUrl, reset]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}
