import { NextRequest, NextResponse } from "next/server";
import { addHistory, listHistory } from "@/lib/db";

export async function GET() {
  try {
    const data = await listHistory(20);
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/history error:", error);
    return NextResponse.json(
      { error: "점심 기록을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const menu_name = String(body?.menu_name ?? "").trim();
    const category = String(body?.category ?? "기타").trim();
    const brand = String(body?.brand ?? "").trim();
    const emoji = String(body?.emoji ?? "🍽️").trim() || "🍽️";

    if (!menu_name) {
      return NextResponse.json(
        { error: "메뉴 이름이 필요합니다." },
        { status: 400 }
      );
    }

    const result = await addHistory({ menu_name, category, brand, emoji });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/history error:", error);
    return NextResponse.json(
      { error: "점심 기록을 저장하지 못했습니다." },
      { status: 500 }
    );
  }
}
