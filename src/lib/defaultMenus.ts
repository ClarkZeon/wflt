export type MenuCategory =
  | "한식"
  | "중식"
  | "일식"
  | "양식"
  | "분식"
  | "아시안"
  | "간편식";

export const CATEGORIES: MenuCategory[] = [
  "한식",
  "중식",
  "일식",
  "양식",
  "분식",
  "아시안",
  "간편식",
];

export interface MenuItem {
  id: number;
  name: string;
  category: MenuCategory;
  brand: string;
  emoji: string;
  tags: string[];
  created_at?: string;
}

export interface LunchHistoryItem {
  id: number;
  menu_name: string;
  category: string;
  brand: string;
  emoji: string;
  picked_at: string;
}

export const DEFAULT_MENUS: Omit<MenuItem, "id" | "created_at">[] = [
  { name: "김치찌개", category: "한식", brand: "", emoji: "🍲", tags: ["얼큰", "국물", "밥"] },
  { name: "제육볶음", category: "한식", brand: "", emoji: "🍖", tags: ["매콤", "든든", "밥"] },
  { name: "된장찌개", category: "한식", brand: "", emoji: "🥘", tags: ["구수", "국물", "혼밥"] },
  { name: "비빔밥", category: "한식", brand: "", emoji: "🥗", tags: ["든든", "밥", "건강"] },
  { name: "순대국밥", category: "한식", brand: "", emoji: "🥣", tags: ["국물", "든든", "해장"] },
  { name: "칼국수", category: "한식", brand: "", emoji: "🍜", tags: ["면", "국물", "따뜻"] },
  { name: "짜장면", category: "중식", brand: "", emoji: "🍝", tags: ["면", "가성비", "클래식"] },
  { name: "짬뽕", category: "중식", brand: "", emoji: "🌶️", tags: ["얼큰", "면", "해장"] },
  { name: "돈까스", category: "일식", brand: "", emoji: "🍱", tags: ["바삭", "든든", "혼밥"] },
  { name: "라멘", category: "일식", brand: "", emoji: "🍥", tags: ["면", "국물", "혼밥"] },
  { name: "초밥", category: "일식", brand: "", emoji: "🍣", tags: ["깔끔", "특별식"] },
  { name: "우동", category: "일식", brand: "", emoji: "🍲", tags: ["면", "따뜻", "가성비"] },
  { name: "파스타", category: "양식", brand: "", emoji: "🍝", tags: ["면", "분위기"] },
  { name: "수제버거", category: "양식", brand: "", emoji: "🍔", tags: ["든든", "간편"] },
  { name: "피자", category: "양식", brand: "", emoji: "🍕", tags: ["같이먹기", "든든"] },
  { name: "떡볶이 & 튀김", category: "분식", brand: "", emoji: "🍢", tags: ["매콤", "가성비"] },
  { name: "김밥", category: "분식", brand: "", emoji: "🍙", tags: ["가성비", "빠름", "혼밥"] },
  { name: "라면", category: "분식", brand: "", emoji: "🍜", tags: ["얼큰", "가성비", "빠름"] },
  { name: "팟타이", category: "아시안", brand: "", emoji: "🥢", tags: ["면", "달콤짭짤"] },
  { name: "포케", category: "간편식", brand: "", emoji: "🥑", tags: ["가벼움", "건강", "혼밥"] },
  { name: "샌드위치 & 커피", category: "간편식", brand: "", emoji: "🥪", tags: ["빠름", "가벼움"] },
];
