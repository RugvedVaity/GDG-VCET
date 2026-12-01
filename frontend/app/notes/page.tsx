"use client";

import { useEffect, useState } from "react";
import { Pencil, Search, Trash2, X } from "lucide-react";
import { CategoryBadge } from "@/components/category-badge";
import { CategoryManagerDialog } from "@/components/category-manager-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/components/workspace-provider";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import type { Note } from "@/types/workspace";

function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export default function NotesPage() {
  const { categories } = useWorkspace();
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [categoryId, setCategoryId] = useState<string>("none");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Note[]>("/api/notes")
      .then((data) => {
        if (cancelled) return;
        setNotes(data);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          getApiErrorMessage(
            err,
            "Could not load notes from backend.",
            "Please sign in at /auth to manage your notes."
          )
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setContent("");
    setTagsInput("");
    setCategoryId("none");
  }

  function startEdit(note: Note) {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setTagsInput(note.tags.join(", "));
    setCategoryId(note.category_id ?? "none");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSubmitting(true);

    const payload = {
      title: title.trim(),
      content: content.trim(),
      tags: parseTags(tagsInput),
      category_id: categoryId === "none" ? null : categoryId,
    };

    try {
      if (editingId) {
        const updated = await apiFetch<Note>(`/api/notes/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setNotes((prev) =>
          prev.map((note) => (note.id === editingId ? updated : note))
        );
      } else {
        const created = await apiFetch<Note>("/api/notes", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setNotes((prev) => [created, ...prev]);
      }
      resetForm();
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to save note."));
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteNote(id: string) {
    try {
      await apiFetch<void>(`/api/notes/${id}`, { method: "DELETE" });
      setNotes((prev) => prev.filter((note) => note.id !== id));
      if (editingId === id) resetForm();
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete note."));
    }
  }

  const query = search.trim().toLowerCase();
  const filteredNotes = notes.filter((note) => {
    const matchesCategory =
      categoryFilter === "all" ||
      (categoryFilter === "none"
        ? !note.category_id
        : note.category_id === categoryFilter);
    if (!matchesCategory) return false;
    if (!query) return true;
    return (
      note.title.toLowerCase().includes(query) ||
      note.content.toLowerCase().includes(query) ||
      note.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
          <p className="text-sm text-muted-foreground">
            Capture study notes, categories, and tags for Day 2 RAG search.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CategoryManagerDialog />
          <Select
            value={categoryFilter}
            onValueChange={(value) => {
              if (value) setCategoryFilter(value);
            }}
          >
            <SelectTrigger className="w-36 bg-card">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <SelectItem value="none">Uncategorized</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-muted-foreground absolute left-2.5 top-2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes or tags..."
              className="pl-8 bg-card"
            />
          </div>
        </div>
      </div>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg border border-destructive/20">
          {error}
        </p>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            {editingId ? "Edit Note" : "Create a Note"}
          </CardTitle>
          {editingId && (
            <Button variant="ghost" size="sm" onClick={resetForm}>
              <X className="h-4 w-4 mr-1" /> Cancel
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Note title"
                required
                className="flex-1"
              />
              <Select
                value={categoryId}
                onValueChange={(value) => {
                  if (value) setCategoryId(value);
                }}
              >
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No category</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your markdown or plain-text note..."
              rows={4}
              required
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Tags (comma-separated, e.g. fastapi, mongodb, rag)"
                className="flex-1"
              />
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Save Note"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading notes...</p>
      ) : filteredNotes.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            No notes found. Write one above to build your knowledge base.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotes.map((note) => (
            <Card key={note.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div className="min-w-0">
                  <CardTitle className="text-base truncate">
                    {note.title}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Updated {formatDateTime(note.updated_at)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => startEdit(note)}
                    aria-label={`Edit ${note.title}`}
                  >
                    <Pencil className="h-4 w-4 text-muted-foreground" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => void deleteNote(note.id)}
                    aria-label={`Delete ${note.title}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-foreground/90 whitespace-pre-wrap">
                  {note.content}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <CategoryBadge
                    categoryId={note.category_id}
                    categories={categories}
                  />
                  {note.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
