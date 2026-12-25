import type { Locale } from "@/i18n/routing";
import type { MenuGroup, MenuGroupId, MenuItem, MenuTag } from "./data";

const words = (text: string): string[] => text.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu) ?? [];
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");

function matchRank(name: string, query: readonly string[]) {
  const original = words(name);
  const folded = original.map(fold);
  return query.reduce((worst, term) => {
    const normalized = fold(term);
    if (original.includes(term)) return worst;
    if (folded.includes(normalized)) return Math.max(worst, 1);
    if (folded.some(word => word.startsWith(normalized))) return Math.max(worst, 2);
    return Infinity;
  }, 0);
}

export function searchMenu(
  groups: readonly MenuGroup[],
  { query, tag, locale }: { query: string; tag?: MenuTag | null; locale: Locale },
): { groupId: MenuGroupId; items: MenuItem[] }[] {
  const terms = words(query);
  if (query.trim() && terms.length === 0) return [];

  return groups.flatMap(group => {
    const items = group.categories
      .flatMap(category => category.items)
      .filter(item => !tag || item.tags?.includes(tag))
      .map(item => {
        const vietnamese = matchRank(item.name, terms);
        const rank = locale === "en" ? Math.min(vietnamese, matchRank(item.en.name, terms)) : vietnamese;
        return { item, rank };
      })
      .filter(({ rank }) => Number.isFinite(rank))
      .sort((a, b) => a.rank - b.rank)
      .map(({ item }) => item);

    return items.length ? [{ groupId: group.id, items }] : [];
  });
}
