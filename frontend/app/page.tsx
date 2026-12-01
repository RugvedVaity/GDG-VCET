"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  CheckCircle2,
  CalendarClock,
  FileText,
  Sparkles,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import type { CalendarEvent, Note, Task } from "@/types/workspace";

export default function DashboardPage() {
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

  const pendingTasks = tasks.filter((t) => t.status !== "done");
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
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border bg-white p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome to Expert Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1">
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
            <Sparkles className="h-4 w-4 mr-1" /> Ask AI
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Open Tasks</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "—" : pendingTasks.length}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Synced from FastAPI + MongoDB
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Upcoming Events
            </CardTitle>
            <CalendarClock className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "—" : events.length}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Deadlines &amp; sessions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Recent Notes</CardTitle>
            <FileText className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "—" : notes.length}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Ready for Day 2 RAG indexing
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Notes</CardTitle>
            <Link
              href="/notes"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-slate-500">Loading notes...</p>
            ) : recentNotes.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-center text-sm text-slate-500">
                No notes yet.{" "}
                <Link href="/notes" className="text-blue-600 hover:underline">
                  Create your first note
                </Link>
                .
              </div>
            ) : (
              <ul className="space-y-3">
                {recentNotes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-lg border p-3 bg-slate-50/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm truncate">
                        {note.title}
                      </span>
                      <span className="text-xs text-slate-400 shrink-0">
                        {formatDateTime(note.updated_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {note.content}
                    </p>
                    {note.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {note.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="secondary">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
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
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              View calendar <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-slate-500">Loading events...</p>
            ) : upcomingEvents.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-center text-sm text-slate-500">
                No upcoming events scheduled.{" "}
                <Link href="/events" className="text-blue-600 hover:underline">
                  Add an event
                </Link>
                .
              </div>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((event) => (
                  <li
                    key={event.id}
                    className="rounded-lg border p-3 bg-slate-50/50 space-y-1"
                  >
                    <div className="font-medium text-sm">{event.title}</div>
                    <div className="text-xs text-slate-600">
                      {formatDateTime(event.starts_at)}
                    </div>
                    {event.location && (
                      <div className="inline-flex items-center gap-1 text-xs text-slate-500">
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
