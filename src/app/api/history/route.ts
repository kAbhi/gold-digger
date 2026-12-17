import { NextResponse } from "next/server";
import { readHistory } from "@/lib/github-storage";

export async function GET() {
  try {
    const history = await readHistory();
    return NextResponse.json(history);
  } catch (err) {
    console.error("[history] Failed to read history:", err);
    return NextResponse.json(
      { error: "Failed to read history" },
      { status: 500 }
    );
  }
}
