import slugify from "slugify";

export function readHeadings(body: string) {
  const usedIds = new Set<string>();
  const headings: { id: string; text: string; line: number }[] = [];
  let fence = "";

  body.split(/\r?\n/).forEach((line, index) => {
    if (fence) {
      const marker = /^ {0,3}(`+|~+)[ \t]*$/.exec(line)?.[1];
      if (marker?.startsWith(fence)) fence = "";
      return;
    }

    fence = /^ {0,3}(`{3,}(?!`)[^`]*$|~{3,})/.exec(line)?.[1]?.match(/^[`~]+/)?.[0] ?? "";
    const title = /^ {0,3}##[ \t]+(.+)$/.exec(line)?.[1];
    if (!title) return;

    const text = title.replace(/[ \t]+#+[ \t]*$/, "").trim();
    const slug = slugify(text, { lower: true, strict: true, locale: "vi" }) || "section";
    let id = slug;
    for (let count = 2; usedIds.has(id); count++) id = `${slug}-${count}`;
    usedIds.add(id);
    headings.push({ id, text, line: index + 1 });
  });

  return headings;
}

export function getHeadings(body: string) {
  return readHeadings(body).map(({ id, text }) => ({ id, text }));
}
