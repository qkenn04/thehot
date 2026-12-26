import { useTranslations } from "next-intl";
import { SearchIcon } from "lucide-react";
import { cx } from "../ui";
import type { MenuTag } from "./data";

const TAGS = ["spicy", "filling"] as const satisfies readonly MenuTag[];

export function MenuFinder({
  query,
  onQueryChange,
  tag,
  onTagChange,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  tag: MenuTag | undefined;
  onTagChange: (tag: MenuTag | undefined) => void;
}) {
  const t = useTranslations("menu.list");

  return (
    <div role="search" className="flex flex-col gap-3 sm:flex-row lg:flex-wrap">
      <label className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-full border border-border px-5 text-muted transition-colors duration-[var(--duration-fast)] focus-within:border-accent lg:min-h-11 lg:flex-[1_1_14rem]">
        <SearchIcon aria-hidden="true" size={16} strokeWidth={1.8} className="shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          aria-label={t("search")}
          placeholder={t("search")}
          enterKeyHint="search"
          autoComplete="off"
          className="h-12 lg:h-11 w-full min-w-0 bg-transparent text-[1rem] text-foreground placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />
      </label>
      <div className="flex flex-wrap gap-3 lg:gap-2">
        {TAGS.map((value) => {
          const pressed = tag === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={pressed}
              onClick={() => onTagChange(pressed ? undefined : value)}
              className={cx(
                "inline-flex min-h-11 items-center justify-center rounded-full border px-5 lg:px-4 text-small transition-colors duration-[var(--duration-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                pressed ? "border-accent bg-accent font-semibold text-accent-foreground" : "border-border text-foreground hover:border-accent",
              )}
            >
              {t(value)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
