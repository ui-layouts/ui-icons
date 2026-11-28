import { Combobox } from "@base-ui/react/combobox";
import { useRef } from "react";

interface CollectionSelectProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

function Icon({ name }: { name: string }) {
  return <svg className="hi" fill="none" aria-hidden="true"><use href={"#hi-" + name} /></svg>;
}

export function CollectionSelect({ options, value, onChange }: CollectionSelectProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Combobox.Root items={options} value={value} autoHighlight
      onValueChange={next => { if (next) onChange(next); }}>
      <Combobox.Trigger className="collection-trigger" aria-label={"Search categories: " + value}>
        <Icon name="search" />{value}<Icon name="down" />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner className="collection-positioner" side="top" sideOffset={6}>
          <Combobox.Popup className="collection-popup" initialFocus={input}>
            <Combobox.Input ref={input} className="category-query" placeholder="Search categories…" aria-label="Search categories" />
            <Combobox.Empty>No matching categories</Combobox.Empty>
            <Combobox.List className="category-options">
              {(option: string) => <Combobox.Item key={option} value={option} className="collection-option">
                {option}<Combobox.ItemIndicator><Icon name="check" /></Combobox.ItemIndicator>
              </Combobox.Item>}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
