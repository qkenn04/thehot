import { useTranslations } from "next-intl";
import { cx } from "../ui";

export type MenuFilterOption = { value: string; label: string };

const buttonBase =
  "inline-flex min-h-11 min-w-11 items-center justify-center text-small uppercase tracking-[var(--tracking-label)] transition-colors duration-[var(--duration-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const underlineBase =
  "relative pb-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-px after:w-full after:bg-accent after:origin-left after:transition-transform after:duration-500 after:ease-cinema";

/** Category toggles; the active one is accent-coloured with a drawn-in underline. */
export function MenuFilter({
  filters,
  active,
  onChange,
  priceList = false,
}: {
  filters: MenuFilterOption[];
  active: string;
  onChange: (value: string) => void;
  priceList?: boolean;
}) {
  const t = useTranslations("menu.list");
  return (
    <nav aria-label={t("filterLabel")}>
      <ul className={cx("flex flex-wrap items-center gap-x-4 gap-y-0 sm:gap-x-8", priceList && "lg:gap-x-4 xl:gap-x-5")}>
        {filters.map((filter) => {
          const pressed = filter.value === active;
          return (
            <li key={filter.value}>
              <button
                type="button"
                onClick={() => onChange(filter.value)}
                aria-pressed={pressed}
                className={cx(
                  buttonBase,
                  pressed ? "text-accent" : "text-muted hover:text-foreground",
                )}
              >
                <span className={cx(underlineBase, pressed ? "after:scale-x-100" : "after:scale-x-0")}>
                  {filter.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
