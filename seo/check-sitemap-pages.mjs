// Fails when seo/sitemap-pages.json drifts from the real pages in src/app.
// Runs in the Docker `check` stage (no .git there), so it only reads the working tree.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("..", import.meta.url));
const configFile = "seo/sitemap-pages.json";
const appDir = "src/app";
const blogIndex = JSON.parse(readFileSync(join(root, "src/content/blog/index.json"), "utf8"));
const errors = [];

/** Maps a page file under src/app to its URL, or null when the folder is not routable on its own. */
function routeOf(file) {
  const segments = file.split("/").slice(0, -1);
  // Private folders (_x) are not routes; intercepting folders ((.)x, (..)x, (...)x) only overlay another route.
  if (segments.some((s) => s.startsWith("_") || /^\(\.{1,3}\)/.test(s))) return null;
  // Route groups (x) and parallel-route slots @x do not appear in the URL.
  return "/" + segments.filter((s) => !/^\(.+\)$/.test(s) && !s.startsWith("@")).join("/");
}

function isRepoPath(path) {
  return typeof path === "string" && path !== "" && !isAbsolute(path) && normalize(path).split(/[\\/]/)[0] !== "..";
}

/** True when a source is the page file itself or a folder that contains it. */
function covers(source, file) {
  if (!isRepoPath(source)) return false;
  const rest = relative(normalize(source), file);
  return rest === "" || (!isAbsolute(rest) && rest.split(/[\\/]/)[0] !== "..");
}

function fail() {
  console.error(`sitemap-pages: ${errors.length} problem(s) in ${configFile}:\n- ${errors.join("\n- ")}`);
  process.exit(1);
}

let config;
try {
  config = JSON.parse(readFileSync(join(root, configFile), "utf8"));
} catch (error) {
  console.error(`sitemap-pages: cannot read ${configFile}: ${error.message}`);
  process.exit(1);
}

const pages = Array.isArray(config.pages) ? config.pages : [];
const shared = config.shared ?? [];
const exclude = config.exclude ?? [];
const dynamic = config.dynamic ?? [];
if (!Array.isArray(config.pages) || pages.length === 0) errors.push(`"pages" must be a non-empty array.`);
for (const [key, value] of Object.entries({ shared, exclude, dynamic })) {
  if (!Array.isArray(value)) errors.push(`"${key}" must be an array when present.`);
}
if (errors.length > 0) fail();

/** Route -> the page files under src/app that render it. */
const pageFiles = new Map();
for (const file of readdirSync(join(root, appDir), { recursive: true }).map((file) => String(file).replaceAll("\\", "/"))) {
  if (!/(^|\/)page\.(tsx|ts|jsx|js|mdx)$/.test(file)) continue;
  const route = routeOf(file);
  if (route === null) continue;
  const path = route.replace(/^\/\[locale\](?=\/|$)/, "") || "/";
  const english = path === "/" ? "/en" : `/en${path}`;
  let publicRoutes = path === route || path.includes("[") ? [route] : [path, english];
  if (path.startsWith("/blog/") && path !== route) {
    const locale = blogIndex[path.slice("/blog/".length)]?.locale;
    if (locale !== "vi" && locale !== "en") errors.push(`Missing valid blog locale for "${path}".`);
    publicRoutes = [locale === "en" ? english : path];
  }
  for (const publicRoute of publicRoutes) {
    pageFiles.set(publicRoute, [...(pageFiles.get(publicRoute) ?? []), `${appDir}/${file}`]);
  }
}
const routes = new Set(pageFiles.keys());

const listed = new Set();
for (const page of pages) {
  const path = page?.path;
  if (typeof path !== "string" || !path.startsWith("/")) {
    errors.push(`pages: every entry needs a "path" starting with "/" (got ${JSON.stringify(path)}).`);
    continue;
  }
  if (listed.has(path)) errors.push(`pages: "${path}" is listed more than once.`);
  listed.add(path);
  if (path.includes("[")) errors.push(`pages: "${path}" is a dynamic route pattern, not a URL; declare it under "dynamic" instead.`);
  else if (!routes.has(path)) errors.push(`pages: "${path}" has no matching page file in ${appDir} (page removed or renamed?).`);
  if (exclude.includes(path)) errors.push(`"${path}" is in both "pages" and "exclude"; keep it in one.`);
  if (!Array.isArray(page.sources) || page.sources.length === 0) errors.push(`pages: "${path}" needs a non-empty "sources" array.`);
  else if (routes.has(path)) {
    // The page file usually holds visible content too, and its commits must move the page's <lastmod>.
    const files = pageFiles.get(path);
    if (!files.some((file) => page.sources.some((source) => covers(source, file)))) {
      errors.push(`pages: "${path}" sources do not include its page file; add "${files[0]}" (or a folder containing it) to its "sources".`);
    }
  }
}

const sources = [
  ...shared.map((source) => ["shared", source]),
  ...pages.flatMap((page) => (Array.isArray(page?.sources) ? page.sources.map((source) => [page.path, source]) : [])),
];
for (const [owner, source] of sources) {
  if (!isRepoPath(source)) errors.push(`${owner}: source ${JSON.stringify(source)} must be a path relative to the repo root.`);
  else if (["messages/vi.json", "messages/en.json"].some((file) => covers(source, file))) errors.push(`${owner}: declare message keys instead of source "${source}".`);
  else if (!existsSync(join(root, source))) errors.push(`${owner}: source "${source}" does not exist (moved or deleted? update ${configFile}).`);
}

for (const route of [...routes].sort()) {
  const isDynamic = route.includes("[");
  if (isDynamic && !dynamic.includes(route)) {
    errors.push(`Route "${route}" is dynamic; declare it in "dynamic" in ${configFile}.`);
  } else if (!isDynamic && !listed.has(route) && !exclude.includes(route)) {
    errors.push(`Route "${route}" is not declared in ${configFile}; add it to "pages" (with its sources) or to "exclude".`);
  }
}
for (const route of exclude) {
  if (!routes.has(route)) errors.push(`exclude: "${route}" has no matching page file in ${appDir}; remove it.`);
}
for (const route of dynamic) {
  if (!routes.has(route) || !route.includes("[")) errors.push(`dynamic: "${route}" is not a dynamic route in ${appDir}; remove it.`);
}

if (errors.length > 0) fail();

const locales = ["vi", "en"];
const catalogs = Object.fromEntries(locales.map((locale) => [
  locale, JSON.parse(readFileSync(join(root, `messages/${locale}.json`), "utf8")),
]));
const usedTopLevel = new Set();

function catalogValue(catalog, parts) {
  return parts.reduce((value, part) =>
    value && typeof value === "object" && Object.hasOwn(value, part) ? value[part] : undefined, catalog);
}

function validateMessages(owner, messages) {
  if (!messages || typeof messages !== "object" || Array.isArray(messages)) {
    errors.push(`${owner}: declare messages as an object keyed by locale.`);
    return;
  }
  for (const [locale, keys] of Object.entries(messages)) {
    if (!locales.includes(locale) || !Array.isArray(keys) || new Set(keys).size !== keys.length) {
      errors.push(`${owner}: invalid message list for "${locale}".`);
      continue;
    }
    for (const key of keys) {
      const parts = typeof key === "string" ? key.split(".") : [];
      if (!parts.length || !parts.every(Boolean) || catalogValue(catalogs[locale], parts) === undefined) {
        errors.push(`${owner}: unknown message key ${locale}:${JSON.stringify(key)}.`);
      } else {
        usedTopLevel.add(parts[0]);
      }
    }
  }
}

validateMessages("sharedMessages", config.sharedMessages);
for (const page of pages) validateMessages(page.path, page.messages);
if (errors.length > 0) fail();

for (const key of new Set(locales.flatMap((locale) => Object.keys(catalogs[locale])))) {
  if (!usedTopLevel.has(key)) errors.push(`No page or sharedMessages declares namespace "${key}".`);
}

const { config: tsconfig, error: configError } = ts.readConfigFile(join(root, "tsconfig.json"), ts.sys.readFile);
if (configError) throw new Error(ts.flattenDiagnosticMessageText(configError.messageText, "\n"));
const { options } = ts.parseJsonConfigFileContent(tsconfig, ts.sys, root);
const resolutionCache = ts.createModuleResolutionCache(root, (file) => file, options);
const layoutFiles = readdirSync(join(root, appDir), { recursive: true }).map(String)
  .filter((file) => /(^|\/)layout\.(tsx|ts|jsx|js)$/.test(file))
  .map((file) => `${appDir}/${file}`);
const fallbackFiles = ["src/app/[locale]/error.tsx", "src/app/[locale]/not-found.tsx", "src/app/global-not-found.tsx"]
  .filter((file) => existsSync(join(root, file)));
const alternateFile = "src/seo/alternates.ts";
const entries = [...pageFiles.values()].flat().concat(layoutFiles, fallbackFiles, alternateFile);
const program = ts.createProgram(entries.filter((file) => existsSync(join(root, file))).map((file) => join(root, file)),
  { ...options, noLib: true, types: [] });
const checker = program.getTypeChecker();

const englishContent = new Set([
  "src/seo/page-meta.ts",
  "src/seo/structured-data.ts",
  "src/components/sites/nokto/about/content.ts",
  "src/components/sites/nokto/legal/content.ts",
  "src/components/sites/nokto/reservation/content.ts",
  "src/components/sites/the-hot/home/content.ts",
  "src/components/sites/the-hot/home/events.ts",
  "src/components/sites/the-hot/landing/content.ts",
]);

const projectFile = (node) => relative(root, node.getSourceFile().fileName);
const localCode = (node) => projectFile(node).startsWith("src/") && !node.getSourceFile().isDeclarationFile;
const stringValue = (node) => node && ts.isStringLiteralLike(node) ? node.text : undefined;

function resolveSymbol(node) {
  const symbol = checker.getSymbolAtLocation(node);
  return symbol?.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

const alternateSource = program.getSourceFile(join(root, alternateFile));
const localizedPages = alternateSource?.statements.flatMap((statement) => ts.isVariableStatement(statement)
  ? [...statement.declarationList.declarations] : []).find((decl) => decl.name.getText() === "localizedPages")?.initializer;
const localizedKeys = new Map(localizedPages && ts.isAsExpression(localizedPages) && ts.isObjectLiteralExpression(localizedPages.expression)
  ? localizedPages.expression.properties.filter(ts.isPropertyAssignment)
    .map((property) => [stringValue(property.name), stringValue(property.initializer)])
  : []);

function importedName(node, seen = new Set()) {
  if (!node || seen.has(node)) return undefined;
  seen.add(node);
  const decl = checker.getSymbolAtLocation(node)?.declarations?.[0];
  if (decl && ts.isImportSpecifier(decl) && /^next-intl(?:\/server)?$/.test(stringValue(decl.parent.parent.parent.moduleSpecifier))) {
    return (decl.propertyName ?? decl.name).text;
  }
  if (ts.isPropertyAccessExpression(node)) {
    const namespace = checker.getSymbolAtLocation(node.expression)?.declarations?.[0];
    if (namespace && ts.isNamespaceImport(namespace) && /^next-intl(?:\/server)?$/.test(stringValue(namespace.parent.parent.moduleSpecifier))) {
      return node.name.text;
    }
  }
  const resolved = resolveSymbol(node);
  if (resolved?.declarations?.some((declaration) => /\/node_modules\/(next-intl|use-intl)\//.test(declaration.getSourceFile().fileName))) {
    return resolved.name;
  }
  if (decl && ts.isVariableDeclaration(decl) && decl.initializer
    && (ts.isIdentifier(decl.initializer) || ts.isPropertyAccessExpression(decl.initializer))) {
    return importedName(decl.initializer, seen);
  }
}

function initializer(node) {
  const decl = resolveSymbol(node)?.valueDeclaration;
  return decl && ts.isVariableDeclaration(decl) ? decl.initializer : undefined;
}

function keyPrefix(node) {
  const value = stringValue(node);
  if (value !== undefined) return value;
  if (node && ts.isTemplateExpression(node)) {
    const prefix = node.head.text;
    if (prefix) return prefix.includes(".") ? prefix.slice(0, prefix.lastIndexOf(".")) : undefined;
    const first = node.templateSpans[0].expression;
    const init = ts.isIdentifier(first) ? initializer(first) : undefined;
    return init && ts.isTemplateExpression(init) && init.head.text ? keyPrefix(init) : undefined;
  }
  if (node && ts.isElementAccessExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "navMessage") return "nav";
  if (node && ts.isIdentifier(node)) {
    const init = initializer(node);
    if (init && ts.isTemplateExpression(init)) return keyPrefix(init);
  }
}

function messageImport(node, locale) {
  const decl = checker.getSymbolAtLocation(node)?.declarations?.[0];
  const named = decl && ts.isImportSpecifier(decl);
  const namespace = decl && ts.isNamespaceImport(decl);
  const clause = named ? decl.parent.parent : namespace ? decl.parent : decl;
  const source = clause && ts.isImportClause(clause) ? stringValue(clause.parent.moduleSpecifier) : undefined;
  if (source) {
    const target = ts.resolveModuleName(source, node.getSourceFile().fileName, options, ts.sys, resolutionCache).resolvedModule;
    const language = target && /^messages\/(en|vi)\.json$/.exec(relative(root, target.resolvedFileName))?.[1];
    if (language) return { language, parts: named ? [(decl.propertyName ?? decl.name).text] : [], namespace };
    return;
  }
  const init = initializer(node);
  if (init && ts.isConditionalExpression(init) && ts.isBinaryExpression(init.condition)
    && init.condition.left.getText() === "locale" && init.condition.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken
    && locales.includes(stringValue(init.condition.right))) {
    const select = stringValue(init.condition.right) === locale ? init.whenTrue : init.whenFalse;
    if (ts.isIdentifier(select)) return messageImport(select, locale);
  }
}

function collectMessages(files, path, locale) {
  const visited = new Set();
  const modules = new Set();
  const required = new Map();
  const pagePath = path.replace(/^\/en(?=\/|$)/, "") || "/";
  const need = (language, key, node) => {
    required.set(`${language}:${key}`, { language, key, file: projectFile(node) });
  };
  const failAt = (node, problem) => {
    const line = node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1;
    errors.push(`${path}: ${projectFile(node)}:${line}: ${problem}.`);
  };

  function directRead(node, { language, parts, namespace }) {
    let access = node;
    if (namespace && ts.isPropertyAccessExpression(node.parent) && node.parent.expression === node
      && node.parent.name.text === "default") access = node.parent;
    while (access.parent && access.parent.expression === access) {
      access = access.parent;
      if (ts.isPropertyAccessExpression(access)) parts.push(access.name.text);
      else if (ts.isElementAccessExpression(access)) {
        const key = stringValue(access.argumentExpression);
        if (key !== undefined) parts.push(key);
        else {
          const parent = parts.join(".");
          const source = projectFile(node);
          const index = access.argumentExpression;
          if ((source === "src/seo/page-meta.ts" && parent === "meta"
            || source === "src/seo/structured-data.ts" && parent === "schema.breadcrumb")
            && ts.isElementAccessExpression(index) && index.expression.getText() === "localizedPages"
            && index.argumentExpression.getText() === "path") {
            const entry = localizedKeys.get(pagePath);
            if (entry === undefined) failAt(node, "cannot resolve the route key in localizedPages");
            else if (pagePath === "/blog" || (pagePath === "/" && parent === "schema.breadcrumb")) return;
            else parts.push(entry);
          } else if (parts.length === 0) {
            failAt(node, "cannot verify the dynamic message key");
          }
          break;
        }
      } else break;
      const value = catalogValue(catalogs[language], parts);
      if (value !== undefined && (value === null || typeof value !== "object")) break;
    }
    if (parts.length === 0) {
      const parent = node.parent;
      if (ts.isConditionalExpression(parent) && ts.isVariableDeclaration(parent.parent)
        && messageImport(parent.parent.name, locale)) return;
      failAt(node, "cannot determine the key read from the messages catalog");
      return;
    }
    if (englishContent.has(projectFile(node)) && language !== locale) return;
    if (projectFile(node) === "src/components/sites/nokto/legal/content.ts"
      && ["terms", "privacy"].includes(parts[0]) && pagePath !== `/${parts[0]}`) return;
    need(language, parts.join("."), node);
  }

  function visitModule(source) {
    if (modules.has(source)) return;
    modules.add(source);
    for (const statement of source.statements) {
      if (ts.isImportDeclaration(statement) && !statement.importClause) {
        const target = resolveSymbol(statement.moduleSpecifier)?.valueDeclaration;
        if (target && ts.isSourceFile(target) && localCode(target)) visitModule(target);
      } else if (ts.isExpressionStatement(statement)) {
        visit(statement);
      }
    }
  }

  function visit(node) {
    if (visited.has(node) || !localCode(node) || ts.isTypeNode(node) || ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
    visited.add(node);
    visitModule(node.getSourceFile());
    if (ts.isCallExpression(node)) {
      const helper = importedName(node.expression);
      if (helper === "getMessages" || helper === "useMessages") failAt(node, "cannot verify a whole-catalog read");
      if (helper === "useTranslations" || helper === "getTranslations") {
        const arg = node.arguments[0];
        const namespace = arg && ts.isObjectLiteralExpression(arg)
          ? arg.properties.find((property) => ts.isPropertyAssignment(property) && property.name.getText() === "namespace")?.initializer
          : arg;
        const localeArg = arg && ts.isObjectLiteralExpression(arg)
          ? arg.properties.find((property) => ts.isPropertyAssignment(property) && property.name.getText() === "locale")?.initializer
          : undefined;
        const key = stringValue(namespace);
        const explicitLocale = stringValue(localeArg);
        if (explicitLocale && !locales.includes(explicitLocale)) failAt(node, "unsupported translation locale");
        else if (key) need(explicitLocale ?? locale, key, node);
        else if (arg) failAt(node, "translation namespace must be a string literal");
        else {
          const binding = ts.isAwaitExpression(node.parent) ? node.parent.parent : node.parent;
          if (!ts.isVariableDeclaration(binding) || !ts.isIdentifier(binding.name)) {
            failAt(node, "an unscoped translator must be bound to a variable");
          }
        }
      } else {
        const target = ts.isPropertyAccessExpression(node.expression) ? node.expression.expression : node.expression;
        const init = ts.isIdentifier(target) ? initializer(target) : undefined;
        const declared = init && ts.isAwaitExpression(init) ? init.expression : init;
        if (declared && ts.isCallExpression(declared) && !declared.arguments.length
          && ["useTranslations", "getTranslations"].includes(importedName(declared.expression))) {
          const arg = node.arguments[0];
          const key = keyPrefix(arg);
          if (key) need(locale, key, node);
          else if (projectFile(node) === "src/app/[locale]/not-found.tsx" && arg?.getText() === "messageKey") {
            need(locale, "nav", node);
          } else failAt(node, "cannot determine the key used by the unscoped translator");
        }
      }
    }
    if (ts.isIdentifier(node) && node.parent.name !== node) {
      const catalog = messageImport(node, locale);
      if (catalog) directRead(node, catalog);
      else for (const decl of resolveSymbol(node)?.declarations ?? []) visit(decl);
    }
    ts.forEachChild(node, visit);
  }

  for (const file of files) {
    const source = program.getSourceFile(join(root, file));
    if (!source) continue;
    visitModule(source);
    const sourceSymbol = checker.getSymbolAtLocation(source);
    for (const symbol of sourceSymbol ? checker.getExportsOfModule(sourceSymbol) : []) {
      const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      for (const declaration of target.declarations ?? []) visit(declaration);
    }
  }
  return required.values();
}

function checkReads(files, path, locale, declared) {
  for (const { language, key, file } of collectMessages(files, path, locale)) {
    if (!(declared[language] ?? []).some((prefix) => key === prefix || key.startsWith(`${prefix}.`))) {
      errors.push(`${path} (${locale}): missing message key ${language}:${key}, read by ${file}.`);
    }
  }
}

const commonLayouts = layoutFiles.filter((file) => [appDir, `${appDir}/[locale]`].includes(dirname(file)));
for (const locale of locales) {
  checkReads([...commonLayouts, ...fallbackFiles], "sharedMessages", locale, { [locale]: config.sharedMessages[locale] });
}
for (const page of pages) {
  const files = pageFiles.get(page.path);
  const locale = /^\/en(?:\/|$)/.test(page.path) ? "en" : "vi";
  const nestedLayouts = layoutFiles.filter((layout) => !commonLayouts.includes(layout)
    && files.some((file) => covers(dirname(layout), file)));
  checkReads([...files, ...nestedLayouts], page.path, locale, {
    ...page.messages,
    [locale]: [...(page.messages[locale] ?? []), ...(config.sharedMessages[locale] ?? [])],
  });
}

if (errors.length > 0) fail();
console.log(
  `sitemap-pages: OK, ${routes.size} routes = ${listed.size} in sitemap + ${exclude.length} excluded + ${dynamic.length} dynamic; all ${sources.length} source entries exist and every page lists its page file.`,
);
