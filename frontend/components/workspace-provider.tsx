"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiFetch } from "@/lib/api";
import type {
  Category,
  User,
  WorkspacePreferences,
} from "@/types/workspace";

const DEFAULT_PREFERENCES: WorkspacePreferences = {
  theme: "system",
  compact_mode: false,
  default_task_priority: "medium",
  daily_digest_enabled: false,
};

const PREFS_STORAGE_KEY = "expert-assistant-preferences";

interface WorkspaceContextValue {
  user: User | null;
  setUser: (user: User | null) => void;
  preferences: WorkspacePreferences;
  updatePreferences: (
    patch: Partial<WorkspacePreferences>
  ) => Promise<WorkspacePreferences>;
  categories: Category[];
  refreshCategories: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  loadingWorkspace: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(
  undefined
);

function applyThemeAndDensity(prefs: WorkspacePreferences) {
  const root = document.documentElement;
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark =
    prefs.theme === "dark" || (prefs.theme === "system" && prefersDark);

  root.classList.toggle("dark", isDark);
  root.dataset.compact = prefs.compact_mode ? "true" : "false";
}

function readCachedPreferences(): WorkspacePreferences {
  try {
    const cached = localStorage.getItem(PREFS_STORAGE_KEY);
    if (cached) {
      return {
        ...DEFAULT_PREFERENCES,
        ...(JSON.parse(cached) as Partial<WorkspacePreferences>),
      };
    }
  } catch {
    // Ignore invalid localStorage payload
  }
  return DEFAULT_PREFERENCES;
}

async function fetchWorkspaceSnapshot(): Promise<{
  user: User | null;
  preferences: WorkspacePreferences;
  categories: Category[];
}> {
  try {
    const me = await apiFetch<User>("/api/auth/me");
    const [prefsRes, catsRes] = await Promise.allSettled([
      apiFetch<WorkspacePreferences>("/api/preferences"),
      apiFetch<Category[]>("/api/categories"),
    ]);
    const preferences =
      prefsRes.status === "fulfilled" ? prefsRes.value : readCachedPreferences();
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    return {
      user: me,
      preferences,
      categories: catsRes.status === "fulfilled" ? catsRes.value : [],
    };
  } catch {
    return {
      user: null,
      preferences: readCachedPreferences(),
      categories: [],
    };
  }
}

export function WorkspaceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [preferences, setPreferences] =
    useState<WorkspacePreferences>(DEFAULT_PREFERENCES);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);

  const refreshCategories = useCallback(async () => {
    try {
      const list = await apiFetch<Category[]>("/api/categories");
      setCategories(list);
    } catch {
      setCategories([]);
    }
  }, []);

  const refreshWorkspace = useCallback(async () => {
    setLoadingWorkspace(true);
    const snapshot = await fetchWorkspaceSnapshot();
    setUser(snapshot.user);
    setPreferences(snapshot.preferences);
    setCategories(snapshot.categories);
    setLoadingWorkspace(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchWorkspaceSnapshot().then((snapshot) => {
      if (cancelled) return;
      setUser(snapshot.user);
      setPreferences(snapshot.preferences);
      setCategories(snapshot.categories);
      setLoadingWorkspace(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    applyThemeAndDensity(preferences);
    if (preferences.theme !== "system") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => applyThemeAndDensity(preferences);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [preferences]);

  const updatePreferences = useCallback(
    async (
      patch: Partial<WorkspacePreferences>
    ): Promise<WorkspacePreferences> => {
      const optimistic = { ...preferences, ...patch };
      setPreferences(optimistic);
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(optimistic));

      if (!user) {
        return optimistic;
      }

      const saved = await apiFetch<WorkspacePreferences>("/api/preferences", {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setPreferences(saved);
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(saved));
      return saved;
    },
    [preferences, user]
  );

  return (
    <WorkspaceContext.Provider
      value={{
        user,
        setUser,
        preferences,
        updatePreferences,
        categories,
        refreshCategories,
        refreshWorkspace,
        loadingWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  }
  return ctx;
}
