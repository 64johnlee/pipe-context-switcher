import { pipe } from "@screenpipe/js";
import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";

export const WorkContextSchema = z.object({
  id: z.string(),
  name: z.string().describe("Short task name"),
  summary: z.string().describe("2-3 sentence summary of what you were working on"),
  apps: z.array(z.object({
    appName: z.string(),
    windowName: z.string(),
    isBrowser: z.boolean(),
  })).describe("Open apps and windows at time of save"),
  browserTabs: z.array(z.string()).describe("Browser tab titles visible on screen"),
  recentFiles: z.array(z.string()).describe("File paths or names recently accessed"),
  keyTerms: z.array(z.string()).max(8).describe("Key terms, variables, or topics from work context"),
  resumeHint: z.string().describe("One sentence hint on how to resume this task"),
  savedAt: z.string(),
  color: z.enum(["blue", "green", "purple", "orange", "pink", "yellow"]),
});

export type WorkContext = z.infer<typeof WorkContextSchema>;

const BROWSER_APPS = ["chrome", "firefox", "safari", "edge", "brave", "arc"];

function isBrowserApp(appName: string): boolean {
  return BROWSER_APPS.some((b) => appName.toLowerCase().includes(b));
}

// In-memory store (persists for the lifetime of the Next.js server process)
// screenpipe keeps the pipe running so this is reliable between requests
let _contextStore: WorkContext[] = [];
let _storeInitialized = false;

export async function loadContexts(): Promise<WorkContext[]> {
  if (!_storeInitialized) {
    // Try to load from screenpipe settings on first access
    try {
      const settings = await pipe.settings.getAll();
      const raw = settings as Record<string, unknown>;
      const custom = raw?.customSettings;
      if (custom && typeof custom === "object") {
        const cs = (custom as Record<string, unknown>).contextSwitcher;
        if (cs && typeof cs === "object") {
          const saved = (cs as Record<string, unknown>).contexts;
          if (Array.isArray(saved)) {
            _contextStore = saved as WorkContext[];
          }
        }
      }
    } catch {
      // Settings not available or empty — start fresh
    }
    _storeInitialized = true;
  }
  return _contextStore;
}

export async function saveContexts(contexts: WorkContext[]): Promise<void> {
  _contextStore = contexts.slice(0, 20);
}

// Capture the current work context from screen activity
export async function captureContext(name?: string): Promise<WorkContext> {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const now = new Date().toISOString();

  const screenData = await pipe.queryScreenpipe({
    startTime: fiveMinutesAgo,
    endTime: now,
    limit: 100,
    contentType: "ocr",
  });

  const items = (screenData?.data ?? []).filter(
    (item): item is typeof item & { type: "OCR" } => item.type === "OCR"
  );

  // Build unique app/window list
  const appMap = new Map<string, { windowName: string; isBrowser: boolean }>();
  const browserTabs: string[] = [];
  const filePatterns = /([A-Za-z]:\\[^\n"<>|?*]+|\/[^\n"<>|?*: ]+\.[a-z]{1,6})/g;
  const recentFilesSet = new Set<string>();

  for (const item of items) {
    const appName = item.content.appName ?? "Unknown";
    const windowName = item.content.windowName ?? "";
    const text = item.content.text ?? "";
    const browser = isBrowserApp(appName);

    if (!appMap.has(appName)) {
      appMap.set(appName, { windowName, isBrowser: browser });
    }

    if (browser && windowName && !browserTabs.includes(windowName)) {
      browserTabs.push(windowName);
    }

    const matches = text.match(filePatterns) ?? [];
    for (const match of matches.slice(0, 3)) {
      if (match.length > 5 && match.length < 100) {
        recentFilesSet.add(match);
      }
    }
  }

  const apps = Array.from(appMap.entries()).map(([appName, data]) => ({
    appName,
    windowName: data.windowName,
    isBrowser: data.isBrowser,
  }));

  const recentFiles = Array.from(recentFilesSet).slice(0, 8);

  const screenContext = items
    .slice(0, 60)
    .map((item) => `[${item.content.appName}] ${item.content.windowName}: ${item.content.text?.slice(0, 150)}`)
    .join("\n")
    .slice(0, 8000);

  const settings = await pipe.settings.getAll();
  const aiModel = settings?.aiModel ?? "gpt-4o-mini";
  const openaiKey = settings?.openaiApiKey ?? process.env.OPENAI_API_KEY;

  if (!openaiKey) {
    throw new Error("No OpenAI API key. Please add it in screenpipe settings.");
  }

  const openai = createOpenAI({ apiKey: openaiKey });

  const COLORS: WorkContext["color"][] = ["blue", "green", "purple", "orange", "pink", "yellow"];
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];

  const { object } = await generateObject({
    model: openai(aiModel),
    schema: WorkContextSchema.omit({ id: true, savedAt: true, apps: true, browserTabs: true, recentFiles: true, color: true }),
    prompt: `Analyze this screen activity and generate a work context snapshot.

Screen activity (last 5 min):
${screenContext}

Open apps: ${apps.map((a) => `${a.appName} — ${a.windowName}`).join(", ")}
Browser tabs: ${browserTabs.slice(0, 5).join(", ")}
Recent files: ${recentFiles.join(", ")}

Generate:
- name: short task name (3-5 words)${name ? ` — user named it "${name}"` : ""}
- summary: what the user was working on
- keyTerms: important code variables, filenames, topics
- resumeHint: one sentence on how to pick this back up`,
  });

  return {
    ...object,
    id: `ctx-${Date.now()}`,
    apps,
    browserTabs: browserTabs.slice(0, 8),
    recentFiles,
    savedAt: now,
    color,
  };
}
