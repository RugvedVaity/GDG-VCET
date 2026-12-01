"use client";

import { useState } from "react";
import { Check, Save } from "lucide-react";
import { CategoryManagerDialog } from "@/components/category-manager-dialog";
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
import { useWorkspace } from "@/components/workspace-provider";
import { getApiErrorMessage } from "@/lib/api";
import type { TaskPriority, WorkspacePreferences } from "@/types/workspace";

export default function SettingsPage() {
  const { user, preferences, updatePreferences, loadingWorkspace } =
    useWorkspace();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function applyChange(patch: Partial<WorkspacePreferences>) {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await updatePreferences(patch);
      setSaved(true);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Failed to save preferences.",
          "Sign in at /auth to sync preferences to MongoDB Atlas."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Customize theme, density, default task priority, and categories.
          </p>
        </div>
        <CategoryManagerDialog />
      </div>

      {!user && !loadingWorkspace && (
        <p className="text-sm text-muted-foreground bg-muted/40 p-3 rounded-lg border">
          Changes apply locally right away. Sign in at{" "}
          <a href="/auth" className="text-primary font-medium hover:underline">
            /auth
          </a>{" "}
          to sync preferences to MongoDB Atlas.
        </p>
      )}

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg border border-destructive/20">
          {error}
        </p>
      )}

      {saved && (
        <p className="text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/20 flex items-center gap-2">
          <Check className="h-4 w-4" /> Preferences updated.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Workspace Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingWorkspace ? (
            <p className="text-sm text-muted-foreground">
              Loading preferences...
            </p>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-sm font-medium">Theme</label>
                  <p className="text-xs text-muted-foreground">
                    Switch between Light, Dark, or your OS preference.
                  </p>
                </div>
                <Select
                  value={preferences.theme}
                  onValueChange={(value) => {
                    if (value) {
                      void applyChange({
                        theme: value as WorkspacePreferences["theme"],
                      });
                    }
                  }}
                >
                  <SelectTrigger className="w-full sm:w-40">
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
                  <p className="text-xs text-muted-foreground">
                    Pre-selected priority when creating new tasks.
                  </p>
                </div>
                <Select
                  value={preferences.default_task_priority}
                  onValueChange={(value) => {
                    if (value) {
                      void applyChange({
                        default_task_priority: value as TaskPriority,
                      });
                    }
                  }}
                >
                  <SelectTrigger className="w-full sm:w-40">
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
                  checked={preferences.compact_mode}
                  onCheckedChange={(checked) =>
                    void applyChange({ compact_mode: checked })
                  }
                />
                <label htmlFor="compact-mode" className="text-sm leading-tight">
                  <span className="font-medium block">Compact mode</span>
                  <span className="text-xs text-muted-foreground">
                    Tighter padding across workspace cards.
                  </span>
                </label>
              </div>

              <div className="flex items-start gap-3">
                <Checkbox
                  id="daily-digest"
                  checked={preferences.daily_digest_enabled}
                  onCheckedChange={(checked) =>
                    void applyChange({ daily_digest_enabled: checked })
                  }
                />
                <label htmlFor="daily-digest" className="text-sm leading-tight">
                  <span className="font-medium block">Daily digest</span>
                  <span className="text-xs text-muted-foreground">
                    Include a morning summary of tasks and calendar events.
                  </span>
                </label>
              </div>

              <Button
                type="button"
                disabled={saving}
                onClick={() => void applyChange(preferences)}
              >
                <Save className="h-4 w-4 mr-1.5" />
                {saving ? "Saving..." : "Sync Preferences"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
