"use client";

import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { track } from "@/lib/analytics";
import { EASE_CINEMA } from "../motion";
import { cx, Heading, Section, Stack, Text } from "../ui";
import { menu, type MenuGroup, type MenuGroupId, type MenuTag } from "./data";
import { findMenuAnchor } from "./menuAnchor";
import { MenuFilter, type MenuFilterOption } from "./MenuFilter";
import { MenuFinder } from "./MenuFinder";
import { MenuItemRow } from "./MenuItemRow";
import { searchMenu } from "./menuSearch";
import { MenuTabs } from "./MenuTabs";
import { MenuViewSwitcher } from "./MenuViewSwitcher";

const ALL = "all";
const TAB_ID_PREFIX = "menu-list-tab";
const lastRowRule = "lg:[&>li]:border-b lg:[&>li]:border-border-subtle";
const panelId = (id: MenuGroupId) => `menu-list-panel-${id}`;

/**
 * One group's category filter and categories. Both groups stay in the HTML (the other one `hidden`), so every dish
 * and price is in the page for search engines and one tab away for visitors; each keeps its own filter.
 */
export function MenuGroupPanel({
  group,
  hidden,
  panelElementId = panelId(group.id),
  labelledBy = `${TAB_ID_PREFIX}-${group.id}`,
  priceList = false,
}: {
  group: MenuGroup;
  hidden: boolean;
  panelElementId?: string;
  labelledBy?: string;
  priceList?: boolean;
}) {
  const reduce = useReducedMotion();
  const t = useTranslations("menu");
  const locale = useLocale();
  const [active, setActive] = useState(ALL);
  const filters: MenuFilterOption[] = useMemo(
    () => [
      { value: ALL, label: t("list.all") },
      ...group.categories.map((category) => ({ value: category.name, label: locale === "vi" ? category.short ?? category.name : t(t.has(`groups.${group.id}.categories.${category.id}.short`) ? `groups.${group.id}.categories.${category.id}.short` : `groups.${group.id}.categories.${category.id}.name`) })),
    ],
    [group, locale, t],
  );
  const categories = useMemo(
    () => (active === ALL ? group.categories : group.categories.filter((category) => category.name === active)),
    [active, group],
  );

  return (
    <div role="tabpanel" id={panelElementId} aria-labelledby={labelledBy} hidden={hidden}>
      <div className="border-b border-border-subtle">
        <Stack className={cx("py-5", priceList && "lg:py-2")}>
          <MenuFilter filters={filters} active={active} onChange={setActive} priceList={priceList} />
        </Stack>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE_CINEMA }}
          className={cx("flex flex-col", priceList && "lg:pt-7")}
        >
          {categories.map((category, index) => (
            <section key={t(`groups.${group.id}.categories.${category.id}.name`)} id={category.anchor} className={cx("scroll-mt-(--anchor-top) border-b border-border-subtle last:border-b-0", priceList && "lg:border-b-0")}>
              <Stack gap={8} className={cx("py-12", priceList ? cx("lg:gap-3 lg:pt-0", index === categories.length - 1 ? "lg:pb-6" : "lg:pb-14") : "lg:py-16")}>
                <Stack gap={3} className={priceList ? "lg:gap-1.5 lg:border-b lg:border-accent/20 lg:pb-2.5" : undefined}>
                  <Heading as="h2" level="category" family="display" className={priceList ? "lg:text-[length:clamp(2rem,min(2.75vw,4.4vh),2.5rem)]" : undefined}>
                    {t(`groups.${group.id}.categories.${category.id}.name`)}
                  </Heading>
                  {category.tagline ? (
                    <Text variant="body" tone="muted" leading="snug" measure="comfort">
                      {t(`groups.${group.id}.categories.${category.id}.tagline`)}
                    </Text>
                  ) : null}
                </Stack>
                {category.items.length > 0 ? (
                  <ul className={cx("flex flex-col divide-y divide-border-subtle", priceList && lastRowRule)}>
                    {category.items.map((item) => (
                      <MenuItemRow key={`${t(`groups.${group.id}.categories.${category.id}.name`)}-${item.name}`} item={item} priceList={priceList} />
                    ))}
                  </ul>
                ) : (
                  <Text variant="body" tone="muted" leading="snug">
                    {t("list.empty")}
                  </Text>
                )}
              </Stack>
            </section>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function MenuList() {
  const t = useTranslations();
  const locale = useLocale() === "en" ? "en" : "vi";
  const groupTabs = menu.groups.map(({ id }) => ({ id, label: t(`menu.groups.${id}.label`), summary: t(`menu.groups.${id}.summary`) }));
  const reduce = useReducedMotion();
  const [groupId, setGroupId] = useState<MenuGroupId>(menu.groups[0].id);

  const [jump, setJump] = useState<ReturnType<typeof findMenuAnchor>>();
  const [resetKeys, setResetKeys] = useState<Partial<Record<MenuGroupId, number>>>({});

  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<MenuTag>();
  const searching = query.trim() !== "" || tag !== undefined;
  const results = searching ? searchMenu(menu.groups, { query, tag, locale }) : [];

  useEffect(() => {
    const openAnchor = () => {
      const target = findMenuAnchor(window.location.hash);
      if (!target) return;

      setQuery("");
      setTag(undefined);
      setGroupId(target.groupId);
      setResetKeys((keys) => ({ ...keys, [target.groupId]: (keys[target.groupId] ?? 0) + 1 }));
      setJump(target);
    };

    const initial = requestAnimationFrame(openAnchor);
    window.addEventListener("hashchange", openAnchor);
    return () => {
      cancelAnimationFrame(initial);
      window.removeEventListener("hashchange", openAnchor);
    };
  }, []);

  useEffect(() => {
    if (jump?.groupId === groupId) document.getElementById(jump.anchor)?.scrollIntoView();
  }, [jump, groupId]);

  const selectGroup = (id: MenuGroupId) => {
    if (id === groupId) return;
    setJump(undefined);
    setGroupId(id);
    track("menu_tab_select", { tab: id, mode: "list" });
  };

  return (
    <Section as="div" padY="none">
      <Stack gap={0} className="pt-32 sm:pt-40 md:pt-44 lg:pt-45 xl:pt-49">
        <motion.header
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE_CINEMA }}
        >
          <Stack gap={6} className="pb-16 lg:gap-2.5 lg:pb-3">
            <Text variant="label" tone="muted">
              {t("menu.list.label")}
            </Text>
            <Heading as="h1" level="h1">
              {t("menu.list.title")}
            </Heading>
            <Text variant="editorial" tone="muted" measure="comfort">
              {t("menu.list.intro")}
            </Text>
            <div className="flex lg:mt-1.5">
              <MenuViewSwitcher active="list" />
            </div>
          </Stack>
        </motion.header>

        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: EASE_CINEMA }}
          className="pb-6 lg:pb-4"
        >
          <MenuFinder query={query} onQueryChange={setQuery} tag={tag} onTagChange={setTag} />
        </motion.div>

        <div hidden={searching}>
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: EASE_CINEMA }}
            className="mb-4 border-t border-border-subtle lg:mb-0"
          >
            <MenuTabs label={t("menu.tabs.label")} tabs={groupTabs} active={groupId} onSelect={selectGroup} idPrefix={TAB_ID_PREFIX} controls={panelId} priceList />
          </motion.div>

          {menu.groups.map((group) => (
            <MenuGroupPanel key={`${group.id}-${resetKeys[group.id] ?? 0}`} group={group} hidden={group.id !== groupId} priceList />
          ))}
        </div>

        {results.length > 0 ? (
          <Stack gap={8} className="pt-2 pb-12 lg:pb-16">
            {results.map((result) => (
              <Stack as="section" gap={1} key={result.groupId}>
                <Text as="h2" variant="small" tone="accent" weight="semibold" uppercase>
                  {t(`menu.groups.${result.groupId}.label`)}
                </Text>
                <ul className={cx("flex flex-col divide-y divide-border-subtle", lastRowRule)}>
                  {result.items.map((item, index) => (
                    <MenuItemRow key={`${item.name}-${index}`} item={item} priceList />
                  ))}
                </ul>
              </Stack>
            ))}
          </Stack>
        ) : null}
        <div role="status">
          {searching && results.length === 0 ? (
            <Text tone="muted" className="pb-12 lg:pb-16">
              {t("menu.list.noResults")}
            </Text>
          ) : null}
        </div>

        <Stack className="pb-12">
          <Text variant="body" leading="snug" tone="faded" balance>
            {t("common.beerOffer")}
          </Text>
          <Text variant="small" tone="subtle" measure="wide" balance>
            {t("menu.list.footnote")}
          </Text>
        </Stack>
      </Stack>
    </Section>
  );
}
