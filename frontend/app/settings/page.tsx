"use client";

import { useEffect, useState } from "react";
import { Check, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import type { TaskPriority, WorkspacePreferences } from "@/types/workspace";

const DEFAULT_PREFS: WorkspacePreferences = {
  theme: "system",
  compact_mode: false,
  default_task_priority: "medium",
  daily_digest_enabled: false,
};

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<WorkspacePreferences>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<WorkspacePreferences>("/api/preferences")
      .then((data) => {
        setPrefs(data);
        setError(null);
      })
      .catch((err) => {
        setError(
          getApiErrorMessage(
            err,
            "Could not load preferences from backend. Showing defaults.",
            "Please sign in at /auth to load and save your preferences."
          )
        );
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const updated = await apiFetch<WorkspacePreferences>("/api/preferences", {
        method: "PATCH",
        body: JSON.stringify(prefs),
      });
      setPrefs(updated);
      setSaved(true);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to save preferences."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-slate-600">
          Customize your Expert Assistant workspace preferences.
        </p>
      </div>

      {error && (
        <p className="text-sm text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-200">
          {error}
        </p>
      )}

      {saved && (
        <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg border border-emerald-200 flex items-center gap-2">
          <Check className="h-4 w-4" /> Preferences saved.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Workspace Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading preferences...</p>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-sm font-medium">Theme</label>
                  <p className="text-xs text-slate-500">
                    Choose your preferred color mode.
                  </p>
                </div>
                <Select
                  value={prefs.theme}
                  onValueChange={(value) => {
                    if (value) {
                      setPrefs((prev) => ({
                        ...prev,
                        theme: value as WorkspacePreferences["theme"],
                      }));
                    }
                  }}
                >
                  <SelectTrigger className="w-full sm:w-40 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="system">System</SelectItem>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-sm font-medium">
                    Default Task Priority
                  </label>
                  <p className="text-xs text-slate-500">
                    Pre-selected priority when creating new tasks.
                  </p>
                </div>
                <Select
                  value={prefs.default_task_priority}
                  onValueChange={(value) => {
                    if (value) {
                      setPrefs((prev) => ({
                        ...prev,
                        default_task_priority: value as TaskPriority,
                      }));
                    }
                  }}
                >
                  <SelectTrigger className="w-full sm:w-40 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-start gap-3 pt-1">
                <Checkbox
                  id="compact-mode"
                  checked={prefs.compact_mode}
                  onCheckedChange={(checked) =>
                    setPrefs((prev) => ({ ...prev, compact_mode: checked }))
                  }
                />
                <label htmlFor="compact-mode" className="text-sm leading-tight">
                  <span className="font-medium block">Compact mode</span>
                  <span className="text-xs text-slate-500">
                    Reduce spacing across task and note lists.
                  </span>
                </label>
              </div>

              <div className="flex items-start gap-3">
                <Checkbox
                  id="daily-digest"
                  checked={prefs.daily_digest_enabled}
                  onCheckedChange={(checked) =>
                    setPrefs((prev) => ({
                      ...prev,
                      daily_digest_enabled: checked,
                    }))
                  }
                />
                <label htmlFor="daily-digest" className="text-sm leading-tight">
                  <span className="font-medium block">Daily digest</span>
                  <span className="text-xs text-slate-500">
                    Include a morning summary of tasks and calendar events.
                  </span>
                </label>
              </div>

              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4 mr-1.5" />
                {saving ? "Saving..." : "Save Preferences"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
