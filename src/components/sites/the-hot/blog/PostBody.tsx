import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Heading } from "../../nokto/ui";
import styles from "./PostBody.module.css";

const components: Components = {
  h2: ({ children }) => <Heading className={styles.heading}>{children}</Heading>,
  h3: ({ children }) => <Heading as="h3" level="h3">{children}</Heading>,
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

function ArticleMarkdown({ children }: { children: string }) {
  return <Markdown remarkPlugins={[remarkGfm]} components={components}>{children}</Markdown>;
}

export function PostBody({ body }: { body: string }) {
  const [article, reviews, faq] = body.split(/(?=^## (?:Khách nói gì|Câu hỏi thường gặp)\r?$)/m);
  const rating = reviews?.match(/(\d+,\d+) sao/)?.[1];

  return (
    <div className={styles.body}>
      <ArticleMarkdown>{article}</ArticleMarkdown>
      {reviews && (
        <section className={styles.reviews}>
          {rating && <span aria-hidden className="font-display text-h1 font-bold leading-display text-accent">{rating}</span>}
          <div className="min-w-0"><ArticleMarkdown>{reviews}</ArticleMarkdown></div>
        </section>
      )}
      {faq && <section className={styles.faq}><ArticleMarkdown>{faq}</ArticleMarkdown></section>}
    </div>
  );
}
