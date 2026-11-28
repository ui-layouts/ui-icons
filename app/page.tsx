import { catalog } from "../catalog";
import { Gallery } from "./gallery";
import { home, metadata as makeMetadata, JsonLd } from "./seo";

export const metadata = makeMetadata(home);
export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Emoji Atlas",
          url: home.url,
        }}
      />
      <Gallery icon={catalog[0]} />
    </>
  );
}
