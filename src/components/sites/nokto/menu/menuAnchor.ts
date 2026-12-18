import { menu } from "./data";

export function findMenuAnchor(hash: string) {
  const anchor = hash.slice(1);
  const group = menu.groups.find(({ categories }) => categories.some((category) => category.anchor === anchor));
  if (group) return { groupId: group.id, anchor };
}
