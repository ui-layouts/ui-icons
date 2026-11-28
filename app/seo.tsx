import type { Metadata } from "next";
import { catalog, categories, styles } from "../catalog";
import { asset, slug } from "../icon-pages";

export const origin = new URL(
  process.env.SITE_URL || "https://3d-icons-4h3b.vercel.app",
).origin;
export const home = {
  title: "Emoji Atlas | 3D Icons by UI Layouts",
  description: `Browse ${catalog.length} icons in ${categories.length} categories and ${styles.length} visual styles.`,
  url: origin + "/",
  image: origin + asset(catalog[0], styles[0]),
};
export function metadata({
  title,
  description,
  url,
  image,
}: typeof home): Metadata {
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: [image] },
  };
}
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replaceAll("<", "\\u003c"),
      }}
    />
  );
}
export function Directory() {
  return (
    <details className="directory">
      <summary>Browse</summary>
      <nav aria-label="Browse the icon library">
        <a href="/">Emoji Atlas</a>
        <strong>Categories</strong>
        {categories.map((c) => (
          <a key={c} href={"/categories/" + slug(c) + "/"}>
            {c}
          </a>
        ))}
        <strong>Styles</strong>
        {styles.map((s) => (
          <a key={s} href={"/styles/" + slug(s) + "/"}>
            {s}
          </a>
        ))}
      </nav>
    </details>
  );
}
