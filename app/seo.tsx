import type { Metadata } from "next";
import { catalog, categories, styles } from "../catalog";
import { asset } from "../icon-pages";

export const origin = new URL(
  process.env.SITE_URL || "https://icons.ui-layouts.com",
).origin;
export const home = {
  title: "UI Icons | 3D Icon Library",
  description: `Browse ${catalog.length} UI icons in ${categories.length} categories and ${styles.length} visual styles.`,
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
    openGraph: { siteName: "UI Icons", title, description, url, images: [image] },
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
