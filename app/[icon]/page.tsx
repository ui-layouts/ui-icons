import { notFound } from "next/navigation";
import { catalog } from "../../catalog";
import { iconMetadata } from "../../icon-pages";
import { Gallery } from "../gallery";
import { origin, metadata, JsonLd } from "../seo";

type Props = { params: Promise<{ icon: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return catalog.map((icon) => ({ icon: icon.id }));
}
async function getIcon(params: Props["params"]) {
  const { icon } = await params;
  return catalog.find((item) => item.id === icon) ?? notFound();
}
export async function generateMetadata({ params }: Props) {
  return metadata(iconMetadata(await getIcon(params), origin));
}
export default async function IconPage({ params }: Props) {
  const icon = await getIcon(params);
  return (
    <>
      <JsonLd data={iconMetadata(icon, origin).schema} />
      <Gallery icon={icon} />
    </>
  );
}
