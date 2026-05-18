import { NextResponse } from "next/server";
import { loadContexts, saveContexts } from "@/lib/context";

export async function GET() {
  try {
    const contexts = await loadContexts();
    return NextResponse.json({ contexts });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = await request.json() as { id: string };
    const contexts = await loadContexts();
    const updated = contexts.filter((c) => c.id !== id);
    await saveContexts(updated);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
