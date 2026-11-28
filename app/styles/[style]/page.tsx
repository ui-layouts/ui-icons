import { styles } from "../../../catalog";
import { slug } from "../../../icon-pages";
import { collection, CollectionPage } from "../../collections";
import { metadata } from "../../seo";

type Props = { params: Promise<{ style: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return styles.map((label) => ({ style: slug(label) }));
}
export async function generateMetadata({ params }: Props) {
  return metadata(collection("styles", (await params).style));
}
export default async function Page({ params }: Props) {
  return <CollectionPage data={collection("styles", (await params).style)} />;
}
