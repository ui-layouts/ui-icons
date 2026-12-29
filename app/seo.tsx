import type { Metadata } from "next";
import { catalog, categories, styles } from "../catalog";

export const origin = new URL(
  process.env.SITE_URL || "https://icons.ui-layouts.com",
).origin;
export const home = {
  title: "UI Icons | 3D Icon Library",
  description: `Browse ${catalog.length} UI icons in ${categories.length} categories and ${styles.length} visual styles.`,
  url: origin + "/",
  image: origin + "/og-image.jpg",
};
export function metadata({
  title,
  description,
  url,
  image,
}: typeof home): Metadata {
  const isHome = image === home.image;
  const imageAlt = "UI Icons is open source. A black GitHub mark sits above the announcement, surrounded by colorful icons.";
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "UI Icons",
      title,
      description,
      url,
      images: [
        isHome
          ? { url: image, width: 1200, height: 630, alt: imageAlt, type: "image/jpeg" }
          : { url: image },
      ],
    },
    twitter: {
      card: isHome ? "summary_large_image" : "summary",
      title,
      description,
      images: [isHome ? { url: image, alt: imageAlt } : { url: image }],
    },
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
