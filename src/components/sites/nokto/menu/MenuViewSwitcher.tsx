import { useTranslations } from "next-intl";
import { BookOpen, List } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { trackAttrs } from "@/lib/analytics";
import { cx } from "../ui";

const views = [
  { value: "book", href: "/menu", icon: BookOpen },
  { value: "list", href: "/menu/list", icon: List },
] as const;

/** Both menus belong to the same site and remain one click apart. */
export function MenuViewSwitcher({
  active,
  onSelect,
}: {
  active: "list" | "book";
  onSelect?: (value: "list" | "book") => void;
}) {
  const t = useTranslations("menu.views");
  return (
    <nav aria-label={t("label")} className="inline-flex max-w-full self-start gap-1 border border-border bg-background/60 p-1">
      {views.map(({ value, href, icon: Icon }) => (
        <Link
          key={value}
          href={href}
          {...(active === value ? {} : trackAttrs("menu_view_mode", { mode: value }))}
          aria-current={active === value ? "page" : undefined}
          onClick={
            onSelect && value !== active
              ? (event) => {
                  event.preventDefault();
                  onSelect(value);
                }
              : undefined
          }
          className={cx(
            "inline-flex min-h-11 items-center justify-center gap-2 px-3 text-small font-semibold transition-colors duration-[var(--duration-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:px-4",
            active === value ? "bg-accent/10 text-accent" : "text-muted hover:bg-surface hover:text-foreground",
          )}
        >
          <Icon aria-hidden size={16} strokeWidth={1.5} />
          {t(value)}
        </Link>
      ))}
    </nav>
  );
}
