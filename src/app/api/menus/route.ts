import { NextRequest, NextResponse } from "next/server";
import { addMenu, deleteMenu, listMenus } from "@/lib/db";
import { CATEGORIES, MenuCategory } from "@/lib/defaultMenus";

export async function GET() {
  try {
    const data = await listMenus();
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/menus error:", error);
    return NextResponse.json(
      { error: "메뉴 목록을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body?.name ?? "").trim();
    const category = String(body?.category ?? "한식").trim() as MenuCategory;
    const brand = String(body?.brand ?? "").trim();
    const emoji = String(body?.emoji ?? "🍽️").trim() || "🍽️";
    const rawTags = Array.isArray(body?.tags)
      ? body.tags
      : String(body?.tags ?? "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

    if (!name) {
      return NextResponse.json(
        { error: "메뉴 이름을 입력해 주세요." },
        { status: 400 }
      );
    }

    const validCategory: MenuCategory = CATEGORIES.includes(category)
      ? category
      : "한식";

    const result = await addMenu({
      name,
      category: validCategory,
      brand,
      emoji,
      tags: rawTags.slice(0, 5),
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/menus error:", error);
    return NextResponse.json(
      { error: "메뉴를 추가하지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const idParam = req.nextUrl.searchParams.get("id");
    const id = Number(idParam);
    if (!idParam || Number.isNaN(id)) {
      return NextResponse.json(
        { error: "유효한 메뉴 ID가 필요합니다." },
        { status: 400 }
      );
    }
    const result = await deleteMenu(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("DELETE /api/menus error:", error);
    return NextResponse.json(
      { error: "메뉴를 삭제하지 못했습니다." },
      { status: 500 }
    );
  }
}
