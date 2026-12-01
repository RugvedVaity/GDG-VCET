"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import type { Task, TaskPriority, TaskStatus } from "@/types/workspace";

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: "in_progress",
  in_progress: "done",
  done: "todo",
};

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

const PRIORITY_VARIANT: Record<
  TaskPriority,
  "secondary" | "outline" | "destructive"
> = {
  low: "outline",
  medium: "secondary",
  high: "destructive",
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Task[]>("/api/tasks")
      .then((data) => {
        if (cancelled) return;
        setTasks(data);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          getApiErrorMessage(
            err,
            "Could not load tasks from backend.",
            "Please sign in at /auth to manage your tasks."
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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const created = await apiFetch<Task>("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          priority,
          status: "todo",
          due_date: dueDate || null,
        }),
      });
      setTasks((prev) => [created, ...prev]);
      setTitle("");
      setDueDate("");
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create task."));
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(task: Task, nextStatus: TaskStatus) {
    try {
      const updated = await apiFetch<Task>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to update task."));
    }
  }

  async function deleteTask(id: string) {
    try {
      await apiFetch<void>(`/api/tasks/${id}`, { method: "DELETE" });
      setTasks((prev) => prev.filter((t) => t.id !== id));
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete task."));
    }
  }

  const filteredTasks = tasks.filter((task) => {
    const matchesPriority =
      priorityFilter === "all" || task.priority === priorityFilter;
    const matchesStatus =
      statusFilter === "all" || task.status === statusFilter;
    return matchesPriority && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-slate-600">
            Track action items, priorities, and deadlines.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              if (value) setStatusFilter(value as "all" | TaskStatus);
            }}
          >
            <SelectTrigger className="w-36 bg-white">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="done">Done</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={priorityFilter}
            onValueChange={(value) => {
              if (value) setPriorityFilter(value as "all" | TaskPriority);
            }}
          >
            <SelectTrigger className="w-36 bg-white">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a Task</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreate}
            className="flex flex-col sm:flex-row gap-3"
          >
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finish FastAPI Pydantic schemas"
              required
              className="flex-1 bg-white"
            />
            <Select
              value={priority}
              onValueChange={(value) => {
                if (value) setPriority(value as TaskPriority);
              }}
            >
              <SelectTrigger className="w-full sm:w-32 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Due date"
              className="w-full sm:w-40 bg-white"
            />
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Add Task"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {loading ? (
          <p className="text-sm text-slate-500">Loading tasks...</p>
        ) : filteredTasks.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-slate-500">
              No tasks match the current filter. Add one above to get started.
            </CardContent>
          </Card>
        ) : (
          filteredTasks.map((task) => (
            <Card key={task.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Checkbox
                    checked={task.status === "done"}
                    onCheckedChange={() =>
                      updateStatus(
                        task,
                        task.status === "done" ? "todo" : "done"
                      )
                    }
                    aria-label={`Toggle ${task.title}`}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={
                          task.status === "done"
                            ? "line-through text-slate-400"
                            : "font-medium"
                        }
                      >
                        {task.title}
                      </span>
                      <Badge variant={PRIORITY_VARIANT[task.priority]}>
                        {task.priority}
                      </Badge>
                    </div>
                    {task.due_date && (
                      <div className="inline-flex items-center gap-1 text-xs text-slate-500 mt-1">
                        <CalendarDays className="h-3 w-3" />
                        Due {task.due_date}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => updateStatus(task, NEXT_STATUS[task.status])}
                  >
                    {STATUS_LABEL[task.status]}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
