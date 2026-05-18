import { NextResponse } from "next/server";
import { captureContext, loadContexts, saveContexts } from "@/lib/context";

export async function POST(request: Request) {
  try {
    const { name } = await request.json() as { name?: string };
    const context = await captureContext(name);
    const existing = await loadContexts();
    await saveContexts([context, ...existing]);
    return NextResponse.json(context);
  } catch (error) {
    console.error("[context-switcher] save error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
