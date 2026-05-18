import { NextResponse } from "next/server";
import { captureContext, loadContexts, saveContexts } from "@/lib/context";
import { pipe } from "@screenpipe/js";

export async function GET() {
  try {
    const context = await captureContext();
    const existing = await loadContexts();

    // Only autosave if context is different enough from last save
    const last = existing[0];
    if (last) {
      const timeSinceLastSave = Date.now() - new Date(last.savedAt).getTime();
      // Skip if last save was less than 10 minutes ago with same primary app
      if (timeSinceLastSave < 10 * 60 * 1000 && last.apps[0]?.appName === context.apps[0]?.appName) {
        return NextResponse.json({ ok: true, status: "skipped_duplicate" });
      }
    }

    await saveContexts([context, ...existing]);

    await pipe.inbox.send({
      title: `💾 Context saved: ${context.name}`,
      body: context.resumeHint,
    });

    return NextResponse.json({ ok: true, context });
  } catch (error) {
    console.error("[context-switcher] autosave error:", error);
    return NextResponse.json({ ok: false, error: String(error) }, { status: 500 });
  }
}
