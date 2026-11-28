import type { MetadataRoute } from "next";
import { catalog, categories, styles } from "../catalog";
import { iconPath, slug } from "../icon-pages";
import { origin } from "./seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    ...catalog.map((i) => iconPath(i)),
    ...categories.map((c) => "/categories/" + slug(c) + "/"),
    ...styles.map((s) => "/styles/" + slug(s) + "/"),
  ].map((path) => ({ url: origin + path }));
}
