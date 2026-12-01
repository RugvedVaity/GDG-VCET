"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  MapPin,
  Plus,
  Sparkles,
} from "lucide-react";
import { CategoryBadge } from "@/components/category-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useWorkspace } from "@/components/workspace-provider";
import { apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import type { CalendarEvent, Note, Task } from "@/types/workspace";

export default function DashboardPage() {
  const { user, categories } = useWorkspace();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      apiFetch<Task[]>("/api/tasks"),
      apiFetch<Note[]>("/api/notes"),
      apiFetch<CalendarEvent[]>("/api/events"),
    ]).then(([tRes, nRes, eRes]) => {
      if (tRes.status === "fulfilled") setTasks(tRes.value);
      if (nRes.status === "fulfilled") setNotes(nRes.value);
      if (eRes.status === "fulfilled") setEvents(eRes.value);
      setLoading(false);
    });
  }, []);

  async function toggleTaskDone(task: Task) {
    const nextStatus = task.status === "done" ? "todo" : "done";
    try {
      const updated = await apiFetch<Task>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setTasks((prev) =>
        prev.map((item) => (item.id === task.id ? updated : item))
      );
    } catch {
      // Ignore if session expired; page links to /tasks or /auth
    }
  }

  const pendingTasks = tasks.filter((t) => t.status !== "done");
  const doneCount = tasks.length - pendingTasks.length;
  const completionPct =
    tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  const quickTasks = pendingTasks.slice(0, 5);
  const recentNotes = [...notes]
    .sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    )
    .slice(0, 3);
  const upcomingEvents = [...events]
    .sort(
      (a, b) =>
        new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
    )
    .slice(0, 3);

  return (
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border bg-gradient-to-r from-primary/10 via-card to-card p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {user
              ? `Welcome back, ${user.full_name.split(" ")[0]}`
              : "Welcome to Expert Assistant"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Today&apos;s overview: {pendingTasks.length} open tasks ·{" "}
            {events.length} upcoming events · {notes.length} notes
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" nativeButton={false} render={<Link href="/tasks" />}>
            <Plus className="h-4 w-4 mr-1" /> New Task
          </Button>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/chat" />}
          >
            <Sparkles className="h-4 w-4 mr-1 text-primary" /> Ask AI
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Open Tasks</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold">
                {loading ? "—" : pendingTasks.length}
              </span>
              <span className="text-xs text-muted-foreground">
                {tasks.length > 0 ? `${completionPct}% done` : "No tasks yet"}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Upcoming Events
            </CardTitle>
            <CalendarClock className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "—" : events.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Deadlines &amp; workshop sessions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Recent Notes</CardTitle>
            <FileText className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "—" : notes.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Ready for Day 2 RAG indexing
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Quick Tasks</CardTitle>
          <Link
            href="/tasks"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Manage tasks <ArrowRight className="h-3 w-3" />
          </Link>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading tasks...</p>
          ) : quickTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
              {tasks.length > 0 ? "All caught up!" : "No tasks yet."}{" "}
              <Link href="/tasks" className="text-primary hover:underline">
                Add a task
              </Link>
              .
            </div>
          ) : (
            <ul className="space-y-2">
              {quickTasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-lg border bg-muted/25 px-3 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Checkbox
                      checked={task.status === "done"}
                      onCheckedChange={() => void toggleTaskDone(task)}
                      aria-label={`Complete ${task.title}`}
                    />
                    <span className="text-sm font-medium truncate">
                      {task.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <CategoryBadge
                      categoryId={task.category_id}
                      categories={categories}
                    />
                    <Badge
                      variant={
                        task.priority === "high" ? "destructive" : "secondary"
                      }
                    >
                      {task.priority}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Notes</CardTitle>
            <Link
              href="/notes"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading notes...</p>
            ) : recentNotes.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                No notes yet.{" "}
                <Link href="/notes" className="text-primary hover:underline">
                  Create your first note
                </Link>
                .
              </div>
            ) : (
              <ul className="space-y-3">
                {recentNotes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-lg border p-3 bg-muted/25 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm truncate">
                        {note.title}
                      </span>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {formatDateTime(note.updated_at)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {note.content}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      <CategoryBadge
                        categoryId={note.category_id}
                        categories={categories}
                      />
                      {note.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="secondary">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Upcoming Events</CardTitle>
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View calendar <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading events...</p>
            ) : upcomingEvents.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                No upcoming events scheduled.{" "}
                <Link href="/events" className="text-primary hover:underline">
                  Add an event
                </Link>
                .
              </div>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((event) => (
                  <li
                    key={event.id}
                    className="rounded-lg border p-3 bg-muted/25 space-y-1"
                  >
                    <div className="font-medium text-sm">{event.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(event.starts_at)}
                    </div>
                    {event.location && (
                      <div className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        {event.location}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
