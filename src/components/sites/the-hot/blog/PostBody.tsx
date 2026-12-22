import Image from "next/image";
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Heading } from "../../nokto/ui";
import { readHeadings } from "./headings";
import styles from "./PostBody.module.css";

const singlePhotoSizes = "(min-width: 640px) 24rem, calc(100vw - 4rem)";
const pairPhotoSizes = "(min-width: 768px) 24rem, (min-width: 640px) calc((100vw - 7rem) / 2), calc((100vw - 4.75rem) / 2)";
const multiPhotoSizes = "(min-width: 768px) 16rem, calc((100vw - 5rem) / 3)";

function PostPhoto({ src, alt, sizes = singlePhotoSizes }: { src: string; alt: string; sizes?: string }) {
  return (
    <div className={styles.photoFrame}>
      <Image src={src} alt={alt} fill sizes={sizes} className={styles.photo} />
    </div>
  );
}

const components: Components = {
  h3: ({ children }) => <Heading as="h3" level="h3">{children}</Heading>,
  p: ({ children, node }) => {
    const nodes = node?.children ?? [];
    const hasOnlyImages =
      nodes.some((child) => child.type === "element" && child.tagName === "img") &&
      nodes.every((child) => (child.type === "element" && child.tagName === "img") || (child.type === "text" && !child.value.trim()));
    if (!hasOnlyImages) return <p>{children}</p>;

    const images = Children.toArray(children).filter((child): child is ReactElement<{ sizes?: string }> => isValidElement(child));
    if (images.length === 1) return <div className={styles.photoSingle}>{images}</div>;

    const sizes = images.length === 2 ? pairPhotoSizes : multiPhotoSizes;
    return <div className={styles.photoRow}>{images.map((image) => cloneElement(image, { sizes }))}</div>;
  },
  img: ({ src, alt, sizes }) => {
    if (typeof src !== "string" || !src.startsWith("/") || src.startsWith("//")) return null;
    return <PostPhoto src={src} alt={alt ?? ""} sizes={sizes} />;
  },
  table: ({ children }) => <div className={styles.tableFrame}><table>{children}</table></div>,
  th: ({ children }) => <th scope="col" className={children === "Số lượng" ? styles.quantityHeader : undefined}>{children}</th>,
  tr: ({ children }) => {
    const cells = Children.toArray(children);
    const [dish, quantity] = cells;
    if (cells.length !== 4 || !isValidElement<{ children: ReactNode }>(dish) || !isValidElement<{ children: ReactNode }>(quantity)) {
      return <tr>{children}</tr>;
    }

    const count = Number(quantity.props.children);
    if (count < 2 || !Number.isInteger(count)) return <tr>{children}</tr>;

    cells[0] = cloneElement(dish, {}, dish.props.children, <span className="sm:hidden"> × {count}</span>);
    return <tr>{cells}</tr>;
  },
};

export function PostBody({ body }: { body: string }) {
  const headings = readHeadings(body);
  const reviewStart = headings.find(({ text }) => text === "Khách nói gì")?.line;
  const faqStart = headings.find(({ text }) => text === "Câu hỏi thường gặp")?.line;
  const lines = body.split(/\r?\n/);
  const ids = new Map(headings.map(({ line, id }) => [line, id]));
  const reviews = reviewStart && lines.slice(reviewStart - 1, faqStart && faqStart - 1).join("\n");
  const rating = typeof reviews === "string" ? reviews.match(/(\d+,\d+) sao/)?.[1] : undefined;

  const renderMarkdown = (source: string, start: number) => {
    const overrides: Components = {
      ...components,
      h2: ({ children, node }) => (
        <Heading id={ids.get((node?.position?.start.line ?? 0) + start - 1)} className={styles.heading}>
          {children}
        </Heading>
      ),
    };
    return <Markdown remarkPlugins={[remarkGfm]} components={overrides}>{source}</Markdown>;
  };

  return (
    <div className={styles.body}>
      {renderMarkdown(lines.slice(0, (reviewStart ?? faqStart ?? lines.length + 1) - 1).join("\n"), 1)}
      {reviewStart && reviews && (
        <section className={styles.reviews}>
          {rating && <span aria-hidden className="font-display text-h1 font-bold leading-display text-accent">{rating}</span>}
          <div className="min-w-0">{renderMarkdown(reviews, reviewStart)}</div>
        </section>
      )}
      {faqStart && <section className={styles.faq}>{renderMarkdown(lines.slice(faqStart - 1).join("\n"), faqStart)}</section>}
    </div>
  );
}
