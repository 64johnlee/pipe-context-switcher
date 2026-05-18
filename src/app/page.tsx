"use client";

import { useState, useEffect } from "react";
import {
  Layers, Plus, Loader2, Trash2, RefreshCw,
  Clock, Tag, FileText, Globe, AlertCircle, Sparkles,
} from "lucide-react";
import type { WorkContext } from "@/lib/context";

const COLOR_CLASSES: Record<WorkContext["color"], string> = {
  blue: "border-blue-500 bg-blue-950/20",
  green: "border-green-500 bg-green-950/20",
  purple: "border-purple-500 bg-purple-950/20",
  orange: "border-orange-500 bg-orange-950/20",
  pink: "border-pink-500 bg-pink-950/20",
  yellow: "border-yellow-500 bg-yellow-950/20",
};

const DOT_CLASSES: Record<WorkContext["color"], string> = {
  blue: "bg-blue-500",
  green: "bg-green-500",
  purple: "bg-purple-500",
  orange: "bg-orange-500",
  pink: "bg-pink-500",
  yellow: "bg-yellow-500",
};

export default function Home() {
  const [contexts, setContexts] = useState<WorkContext[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => { loadContexts(); }, []);

  async function loadContexts() {
    setLoading(true);
    try {
      const res = await fetch("/api/contexts");
      const data = await res.json() as { contexts?: WorkContext[]; error?: string };
      if (!res.ok) throw new Error(data.error);
      setContexts(data.contexts ?? []);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  async function saveContext() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: customName.trim() || undefined }),
      });
      const data = await res.json() as WorkContext & { error?: string };
      if (!res.ok) throw new Error(data.error);
      setContexts((prev) => [data, ...prev]);
      setCustomName("");
      setExpanded(data.id);
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  async function deleteContext(id: string) {
    setDeleting(id);
    try {
      await fetch("/api/contexts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setContexts((prev) => prev.filter((c) => c.id !== id));
      if (expanded === id) setExpanded(null);
    } finally {
      setDeleting(null);
    }
  }

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100">
      <div className="max-w-2xl mx-auto p-6 space-y-5">

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Context Switcher</h1>
            <p className="text-gray-400 text-sm">Save your work context. Resume it later without losing your train of thought.</p>
          </div>
        </div>

        {/* Save current context */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-3">
          <p className="text-sm font-medium text-gray-300">Save current context</p>
          <div className="flex gap-2">
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !saving && saveContext()}
              placeholder="Name this context (optional — AI will generate one)"
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-teal-500"
            />
            <button
              onClick={saveContext}
              disabled={saving}
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shrink-0"
            >
              {saving
                ? <><Loader2 className="w-4 h-4 animate-spin" />Saving…</>
                : <><Plus className="w-4 h-4" />Save Context</>
              }
            </button>
          </div>
          <p className="text-xs text-gray-500">
            Captures your open apps, browser tabs, recent files, and an AI summary of what you're working on.
          </p>
        </div>

        {error && (
          <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 flex gap-3 text-sm text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{error}
          </div>
        )}

        {/* Saved contexts */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-300">
              Saved Contexts <span className="text-gray-600 ml-1">({contexts.length})</span>
            </p>
            <button onClick={loadContexts} className="text-gray-500 hover:text-gray-300 transition-colors">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-gray-600" />
            </div>
          ) : contexts.length === 0 ? (
            <div className="text-center py-12 text-gray-500 text-sm">
              <Layers className="w-8 h-8 mx-auto mb-2 text-gray-700" />
              No saved contexts yet. Click "Save Context" to capture your current work.
            </div>
          ) : (
            contexts.map((ctx) => (
              <div key={ctx.id}
                className={`border rounded-xl overflow-hidden transition-all ${COLOR_CLASSES[ctx.color]}`}>
                {/* Card header */}
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer"
                  onClick={() => setExpanded(expanded === ctx.id ? null : ctx.id)}
                >
                  <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${DOT_CLASSES[ctx.color]}`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white text-sm truncate">{ctx.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{ctx.summary}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(ctx.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteContext(ctx.id); }}
                      disabled={deleting === ctx.id}
                      className="text-gray-600 hover:text-red-400 transition-colors p-1"
                    >
                      {deleting === ctx.id
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <Trash2 className="w-3.5 h-3.5" />
                      }
                    </button>
                  </div>
                </div>

                {/* Expanded details */}
                {expanded === ctx.id && (
                  <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
                    {/* Resume hint */}
                    <div className="flex gap-2 bg-black/20 rounded-lg p-3">
                      <Sparkles className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                      <p className="text-sm text-gray-200">{ctx.resumeHint}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Open apps */}
                      {ctx.apps.length > 0 && (
                        <div>
                          <p className="text-xs text-gray-500 mb-1.5 flex items-center gap-1">
                            <Layers className="w-3 h-3" /> Open apps
                          </p>
                          <div className="space-y-1">
                            {ctx.apps.slice(0, 5).map((app, i) => (
                              <div key={i} className="text-xs text-gray-300 flex items-center gap-1.5">
                                {app.isBrowser ? <Globe className="w-3 h-3 text-blue-400 shrink-0" /> : <Layers className="w-3 h-3 text-gray-500 shrink-0" />}
                                <span className="truncate">{app.appName}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Browser tabs */}
                      {ctx.browserTabs.length > 0 && (
                        <div>
                          <p className="text-xs text-gray-500 mb-1.5 flex items-center gap-1">
                            <Globe className="w-3 h-3" /> Browser tabs
                          </p>
                          <div className="space-y-1">
                            {ctx.browserTabs.slice(0, 4).map((tab, i) => (
                              <p key={i} className="text-xs text-gray-300 truncate">{tab}</p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Key terms */}
                    {ctx.keyTerms.length > 0 && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1.5 flex items-center gap-1">
                          <Tag className="w-3 h-3" /> Key terms
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {ctx.keyTerms.map((term, i) => (
                            <span key={i} className="text-xs bg-white/5 text-gray-300 px-2 py-0.5 rounded-full border border-white/10">
                              {term}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Recent files */}
                    {ctx.recentFiles.length > 0 && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1.5 flex items-center gap-1">
                          <FileText className="w-3 h-3" /> Recent files
                        </p>
                        <div className="space-y-1">
                          {ctx.recentFiles.slice(0, 4).map((file, i) => (
                            <p key={i} className="text-xs text-gray-300 font-mono truncate">{file}</p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-gray-600 text-center">
          Auto-saves every 15 min · Click a context to expand · All data stays local
        </p>
      </div>
    </main>
  );
}
