"use client";

import { useEffect, useRef, useState } from "react";
import { categories } from "../catalog";
import { CollectionSelect } from "../components/collection-select";
import { mountGallery } from "../atlas";

const groups = ["All categories", ...categories];

export function GalleryControls() {
  const [group, setGroup] = useState(groups[0]);
  const change = useRef<(index: number) => void>(() => {});
  useEffect(() => {
    const gallery = mountGallery(setGroup);
    change.current = gallery.chooseGroup;
    return gallery.dispose;
  }, []);
  return (
    <CollectionSelect
      options={groups}
      value={group}
      onChange={(name) => change.current(groups.indexOf(name))}
    />
  );
}
