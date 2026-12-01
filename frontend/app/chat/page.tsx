"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  FileText,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import type { UploadedDocument } from "@/types/workspace";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Workspace ready! Upload your study PDFs or notes on the left. Tomorrow (Day 2), the AI Team will connect Gemini, RAG embeddings, and tool calling directly to this chat interface.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [docs, setDocs] = useState<UploadedDocument[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    apiFetch<UploadedDocument[]>("/api/documents")
      .then(setDocs)
      .catch(() => {});
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploaded = await apiFetch<UploadedDocument>(
        "/api/documents/upload",
        {
          method: "POST",
          body: formData,
        }
      );
      setDocs((prev) => [uploaded, ...prev]);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Upload failed.",
          "Please sign in at /auth to upload study documents."
        )
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDeleteDoc(id: string) {
    try {
      await apiFetch<void>(`/api/documents/${id}`, { method: "DELETE" });
      setDocs((prev) => prev.filter((doc) => doc.id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete document."));
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput("");
    setError(null);
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), role: "user", content: text },
    ]);

    // Day 1 integration placeholder — replaced by POST /api/chat (RAG + Agent) on Day 2
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: `[Day 1 UI Ready] Received your prompt ("${text}"). Day 2 will ground this answer across your ${docs.length} uploaded document(s) and workspace tasks.`,
        },
      ]);
      setSending(false);
    }, 350);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Assistant</h1>
          <p className="text-sm text-muted-foreground">
            Attach PDF, TXT, or Markdown files and preview the Day 2 chat
            workspace.
          </p>
        </div>
        <Badge variant="secondary" className="w-fit gap-1.5">
          <Sparkles className="h-3 w-3 text-primary" />
          Day 2 AI Integration Ready
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-12rem)] min-h-[460px]">
        <Card className="p-4 flex flex-col gap-3 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm">Knowledge Files</h2>
            <label className="cursor-pointer text-xs font-medium text-primary hover:underline flex items-center gap-1">
              <Paperclip className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Attach"}
              <input
                type="file"
                accept=".pdf,.txt,.md"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
          {docs.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No documents uploaded yet.
            </p>
          ) : (
            <ul className="space-y-2 text-xs">
              {docs.map((d) => (
                <li
                  key={d.id}
                  className="p-2.5 rounded-lg border bg-muted/30 space-y-1"
                  title={d.filename}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 min-w-0 font-medium">
                      <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="truncate">{d.filename}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteDoc(d.id)}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                      aria-label={`Delete ${d.filename}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{formatBytes(d.size_bytes)}</span>
                    <span className="capitalize">{d.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-3 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}
              >
                <div
                  className={`flex gap-2.5 max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <Bot className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                  ) : (
                    <UserIcon className="h-4 w-4 mt-0.5 shrink-0" />
                  )}
                  <span>{m.content}</span>
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Waiting for
                response...
              </div>
            )}
          </div>
          {error && (
            <p className="px-4 py-2 text-xs text-destructive bg-destructive/10 border-t border-destructive/20">
              {error}
            </p>
          )}
          <form onSubmit={handleSend} className="p-3 border-t flex gap-2 bg-card">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Expert Assistant anything..."
            />
            <Button type="submit" disabled={sending || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
