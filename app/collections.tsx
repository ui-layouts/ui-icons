import { catalog, categories, styles, type Style } from "../catalog";
import { asset, iconPath, previewAsset, slug } from "../icon-pages";
import { notFound } from "next/navigation";
import { JsonLd, origin } from "./seo";

export function collection(type: "categories" | "styles", key: string) {
  const labels = type === "categories" ? categories : styles;
  const label = labels.find((label) => slug(label) === key) ?? notFound();
  const icons =
    type === "categories"
      ? catalog.filter((icon) => icon.categories.includes(label))
      : catalog;
  const style: Style = styles.find((style) => style === label) ?? styles[0];
  const title = label + " Icons | UI Icons";
  const url = origin + "/" + type + "/" + key + "/";
  return {
    label,
    icons,
    style,
    title,
    url,
    image: origin + asset(icons[0], style),
    description: `Browse ${icons.length} ${label} icons and open an icon to preview and download its artwork.`,
  };
}
export function CollectionPage({
  data,
}: {
  data: ReturnType<typeof collection>;
}) {
  const { label, icons, style, url } = data;
  return (
    <main className="collection-page">
      <a href="/" aria-label="UI Icons homepage">UI Icons</a>
      <h1>{label} Icons</h1>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: label + " Icons",
          url,
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: icons.length,
            itemListElement: icons.map((icon, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: icon.name,
              url: origin + iconPath(icon, style),
            })),
          },
        }}
      />
      <div className="icon-grid">
        {icons.map((icon) => (
          <a key={icon.id} href={iconPath(icon, style)}>
            <img
              loading="lazy"
              width="80"
              height="80"
              src={previewAsset(icon, style)}
              alt=""
            />
            <span>{icon.name}</span>
          </a>
        ))}
      </div>
    </main>
  );
}
