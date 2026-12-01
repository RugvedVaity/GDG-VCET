"use client";

import { useState } from "react";
import { Plus, Tag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/components/workspace-provider";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import type { Category } from "@/types/workspace";

const SWATCH_COLORS = [
  "#4f46e5",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
];

export function CategoryManagerDialog() {
  const { categories, refreshCategories } = useWorkspace();
  const [name, setName] = useState("");
  const [color, setColor] = useState(SWATCH_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch<Category>("/api/categories", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), color }),
      });
      setName("");
      await refreshCategories();
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Could not create category.",
          "Sign in at /auth to manage categories."
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await apiFetch<void>(`/api/categories/${id}`, { method: "DELETE" });
      await refreshCategories();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not delete category."));
    }
  }

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <Tag className="h-3.5 w-3.5 mr-1.5" />
            Categories ({categories.length})
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manage Categories</DialogTitle>
          <DialogDescription>
            Organize your tasks and notes with color-coded labels.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p className="text-xs text-destructive bg-destructive/10 p-2.5 rounded-lg border border-destructive/20">
            {error}
          </p>
        )}

        <form onSubmit={handleCreate} className="space-y-3">
          <div className="flex gap-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Category name (e.g. Study, Lab)"
              required
            />
            <Button type="submit" size="sm" disabled={submitting}>
              <Plus className="h-4 w-4 mr-1" />
              Add
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Color:</span>
            {SWATCH_COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                className={`size-5 rounded-full transition-transform ${
                  color === swatch
                    ? "ring-2 ring-ring ring-offset-2 ring-offset-background scale-110"
                    : "opacity-80 hover:opacity-100"
                }`}
                style={{ backgroundColor: swatch }}
                aria-label={`Select color ${swatch}`}
              />
            ))}
          </div>
        </form>

        <div className="max-h-56 overflow-y-auto space-y-1.5 pt-1">
          {categories.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">
              No categories yet. Add one above!
            </p>
          ) : (
            categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 text-sm"
              >
                <span className="flex items-center gap-2 font-medium">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color || "#4f46e5" }}
                  />
                  {cat.name}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleDelete(cat.id)}
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
