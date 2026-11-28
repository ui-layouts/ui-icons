import { categories } from "../../../catalog";
import { slug } from "../../../icon-pages";
import { collection, CollectionPage } from "../../collections";
import { metadata } from "../../seo";

type Props = { params: Promise<{ category: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return categories.map((label) => ({ category: slug(label) }));
}
export async function generateMetadata({ params }: Props) {
  return metadata(collection("categories", (await params).category));
}
export default async function Page({ params }: Props) {
  return (
    <CollectionPage data={collection("categories", (await params).category)} />
  );
}
