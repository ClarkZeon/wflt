"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  LunchHistoryItem,
  MenuCategory,
  MenuItem,
} from "@/lib/defaultMenus";

type StorageMode = "postgres" | "memory";

const EMOJI_PRESETS = ["🍽️", "🍲", "🍜", "🍣", "🍔", "🍕", "🥗", "🍱", "🌶️", "🍛", "🥪", "🍖"];
const BRAND_ALL = "__ALL__";
const BRAND_NONE = "__NONE__";

export default function WfltApp() {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [history, setHistory] = useState<LunchHistoryItem[]>([]);
  const [storage, setStorage] = useState<StorageMode>("memory");
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | "전체">("전체");
  const [selectedBrand, setSelectedBrand] = useState<string>(BRAND_ALL);
  const [picked, setPicked] = useState<MenuItem | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  // Add menu form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<MenuCategory>("한식");
  const [newBrand, setNewBrand] = useState("");
  const [newEmoji, setNewEmoji] = useState("🍽️");
  const [newTags, setNewTags] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const rollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [menusRes, historyRes] = await Promise.all([
        fetch("/api/menus"),
        fetch("/api/history"),
      ]);
      if (menusRes.ok) {
        const mData = await menusRes.json();
        setMenus(mData.menus ?? []);
        if (mData.storage) setStorage(mData.storage);
      }
      if (historyRes.ok) {
        const hData = await historyRes.json();
        setHistory(hData.history ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    return () => {
      if (rollTimerRef.current) clearInterval(rollTimerRef.current);
    };
  }, [fetchData]);

  // Unique non-empty brands from menus
  const brands = useMemo(() => {
    const set = new Set<string>();
    for (const m of menus) {
      const b = (m.brand ?? "").trim();
      if (b) set.add(b);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "ko"));
  }, [menus]);

  // Reset selectedBrand if the brand no longer exists after deletion
  useEffect(() => {
    if (
      selectedBrand !== BRAND_ALL &&
      selectedBrand !== BRAND_NONE &&
      !brands.includes(selectedBrand)
    ) {
      setSelectedBrand(BRAND_ALL);
    }
  }, [brands, selectedBrand]);

  const filteredMenus = useMemo(() => {
    return menus.filter((m) => {
      const matchCategory =
        selectedCategory === "전체" || m.category === selectedCategory;
      const itemBrand = (m.brand ?? "").trim();
      const matchBrand =
        selectedBrand === BRAND_ALL
          ? true
          : selectedBrand === BRAND_NONE
          ? itemBrand === ""
          : itemBrand === selectedBrand;
      return matchCategory && matchBrand;
    });
  }, [menus, selectedCategory, selectedBrand]);

  const handleRoll = () => {
    if (filteredMenus.length === 0 || isRolling) return;
    setIsRolling(true);
    setSavedToast(null);

    let ticks = 0;
    const totalTicks = 16;

    rollTimerRef.current = setInterval(() => {
      ticks += 1;
      const randomItem =
        filteredMenus[Math.floor(Math.random() * filteredMenus.length)];
      setPicked(randomItem);

      if (ticks >= totalTicks) {
        if (rollTimerRef.current) clearInterval(rollTimerRef.current);
        rollTimerRef.current = null;
        const finalPick =
          filteredMenus[Math.floor(Math.random() * filteredMenus.length)];
        setPicked(finalPick);
        setIsRolling(false);
      }
    }, 65);
  };

  const handleConfirmPick = async () => {
    if (!picked) return;
    const res = await fetch("/api/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        menu_name: picked.name,
        category: picked.category,
        brand: picked.brand ?? "",
        emoji: picked.emoji,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.item) {
        setHistory((prev) => [data.item, ...prev].slice(0, 20));
      }
      const label = picked.brand ? `${picked.name} (${picked.brand})` : picked.name;
      setSavedToast(`오늘 점심 "${label}" 기록 완료!`);
      setTimeout(() => setSavedToast(null), 2500);
    }
  };

  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/menus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          category: newCategory,
          brand: newBrand.trim(),
          emoji: newEmoji,
          tags: newTags,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.menu) {
          setMenus((prev) => [...prev, data.menu]);
        }
        setNewName("");
        setNewBrand("");
        setNewTags("");
        setShowAddForm(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMenu = async (id: number) => {
    const res = await fetch(`/api/menus?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setMenus((prev) => prev.filter((m) => m.id !== id));
      if (picked?.id === id) setPicked(null);
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat("ko-KR", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return "";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-white to-orange-50/40 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-900 text-zinc-900 dark:text-zinc-100">
      <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
        {/* Header */}
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500 text-xl shadow-sm">
                🍽️
              </span>
              <h1 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-white">
                WFLT
              </h1>
            </div>
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
              What&apos;s For Lunch Today? · 오늘 점심은 뭐먹지?
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              storage === "postgres"
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                storage === "postgres" ? "bg-emerald-500" : "bg-amber-400"
              }`}
            />
            {storage === "postgres" ? "Vercel Postgres" : "메모리 모드"}
          </span>
        </header>

        {/* Filters: Menu Category & Brand Category */}
        <section className="mb-6 space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:ring-zinc-800">
          {/* Menu Category */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              메뉴 카테고리
            </p>
            <div className="flex flex-wrap gap-2">
              {(["전체", ...CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                      active
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-zinc-50 text-zinc-600 ring-1 ring-zinc-200 hover:bg-orange-50 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-700"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brand Category */}
          <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              브랜드 / 식당 카테고리
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedBrand(BRAND_ALL)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  selectedBrand === BRAND_ALL
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-zinc-50 text-zinc-600 ring-1 ring-zinc-200 hover:bg-indigo-50 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-700"
                }`}
              >
                전체
              </button>
              <button
                type="button"
                onClick={() => setSelectedBrand(BRAND_NONE)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  selectedBrand === BRAND_NONE
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-zinc-50 text-zinc-600 ring-1 ring-zinc-200 hover:bg-indigo-50 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-700"
                }`}
              >
                일반(브랜드 없음)
              </button>
              {brands.map((brand) => {
                const active = selectedBrand === brand;
                return (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => setSelectedBrand(brand)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                      active
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-zinc-50 text-zinc-600 ring-1 ring-zinc-200 hover:bg-indigo-50 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-700"
                    }`}
                  >
                    🏷️ {brand}
                  </button>
                );
              })}
              {brands.length === 0 && (
                <span className="self-center text-xs text-zinc-400">
                  아래 &ldquo;+ 메뉴 추가&rdquo;에서 브랜드를 입력하면 여기에 표시돼요
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Picker Card */}
        <section className="mb-8 rounded-3xl bg-white p-6 sm:p-8 shadow-sm ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:ring-zinc-800">
          <div className="flex min-h-[180px] flex-col items-center justify-center text-center">
            {loading ? (
              <p className="text-sm text-zinc-400">메뉴를 불러오는 중...</p>
            ) : picked ? (
              <>
                <div
                  className={`text-6xl transition-transform duration-150 ${
                    isRolling ? "scale-110" : "scale-100"
                  }`}
                >
                  {picked.emoji}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                  <span className="rounded-full bg-orange-100 px-3 py-0.5 text-xs font-semibold text-orange-700 dark:bg-orange-950 dark:text-orange-300">
                    {picked.category}
                  </span>
                  {picked.brand && (
                    <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      🏷️ {picked.brand}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
                  {picked.name}
                </h2>
                {picked.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    {picked.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="text-5xl">🎲</div>
                <p className="mt-3 text-base font-medium text-zinc-600 dark:text-zinc-300">
                  아래 버튼을 눌러 오늘의 점심을 뽑아보세요!
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  현재 조건에 맞는 후보 {filteredMenus.length}개
                </p>
              </>
            )}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleRoll}
              disabled={isRolling || filteredMenus.length === 0}
              className="flex-1 rounded-2xl bg-orange-500 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-orange-600 active:scale-[0.99] disabled:opacity-50"
            >
              {isRolling
                ? "고르는 중..."
                : picked
                ? "다시 뽑기 🎲"
                : "오늘 점심 뽑기 🎲"}
            </button>

            {picked && !isRolling && (
              <button
                type="button"
                onClick={handleConfirmPick}
                className="rounded-2xl bg-zinc-900 px-6 py-3.5 text-base font-bold text-white transition hover:bg-zinc-800 active:scale-[0.99] dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                이걸로 결정! ✅
              </button>
            )}
          </div>

          {savedToast && (
            <p className="mt-3 text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
              {savedToast}
            </p>
          )}
        </section>

        {/* Recent History */}
        <section className="mb-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:ring-zinc-800">
          <h3 className="mb-4 text-base font-bold">최근 점심 기록</h3>
          {history.length === 0 ? (
            <p className="text-sm text-zinc-400">
              아직 기록이 없어요. 메뉴를 뽑고 &ldquo;이걸로 결정!&rdquo;을 눌러보세요.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {history.slice(0, 8).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg">{item.emoji}</span>
                    <span className="font-semibold">{item.menu_name}</span>
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                      {item.category}
                    </span>
                    {item.brand && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {item.brand}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-zinc-400">
                    {formatTime(item.picked_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Menu Management */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:ring-zinc-800">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold">
              메뉴 후보 ({filteredMenus.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="rounded-xl bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-600 transition hover:bg-orange-100 dark:bg-orange-950/60 dark:text-orange-300"
            >
              {showAddForm ? "닫기" : "+ 메뉴 추가"}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddMenu}
              className="mb-5 space-y-3 rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-800/60"
            >
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="메뉴 이름 (예: 순대국)"
                  required
                  className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900"
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as MenuCategory)}
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <input
                  type="text"
                  list="brand-suggestions"
                  value={newBrand}
                  onChange={(e) => setNewBrand(e.target.value)}
                  placeholder="브랜드 / 식당 이름 (선택, 예: 정남옥, 신주옥미, 맥도날드)"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
                />
                <datalist id="brand-suggestions">
                  {brands.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {EMOJI_PRESETS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setNewEmoji(em)}
                    className={`h-8 w-8 rounded-lg text-base transition ${
                      newEmoji === em
                        ? "bg-orange-500 ring-2 ring-orange-300"
                        : "bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-700"
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="태그 (쉼표로 구분, 예: 얼큰, 국물, 밥)"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-orange-500 py-2 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
              >
                {submitting ? "추가 중..." : "메뉴 저장"}
              </button>
            </form>
          )}

          {filteredMenus.length === 0 ? (
            <p className="text-sm text-zinc-400">
              선택한 카테고리에 해당하는 메뉴가 없습니다.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {filteredMenus.map((m) => (
                <div
                  key={m.id}
                  className="group inline-flex items-center gap-1.5 rounded-full bg-zinc-100 py-1.5 pl-3 pr-2 text-sm dark:bg-zinc-800"
                >
                  <span>{m.emoji}</span>
                  <span className="font-medium">{m.name}</span>
                  {m.brand && (
                    <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {m.brand}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteMenu(m.id)}
                    aria-label={`${m.name} 삭제`}
                    className="ml-0.5 rounded-full px-1.5 text-xs text-zinc-400 transition hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
