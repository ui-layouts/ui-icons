interface CollectionSelectProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

import { createElement as h } from "react";
import { Select } from "@base-ui/react/select";

function icon(name: string) {
  return h(
    "svg",
    { className: "hi", fill: "none", "aria-hidden": true },
    h("use", { href: "#hi-" + name }),
  );
}

export function CollectionSelect({
  options,
  value,
  onChange,
}: CollectionSelectProps) {
  return h(
    Select.Root<string, false>,
    {
      items: options.map((option) => ({ label: option, value: option })),
      value,
      onValueChange: (next) => {
        if (next !== null) onChange(next);
      },
    },
    h(
      Select.Trigger,
      { className: "collection-trigger", "aria-label": "Collection: " + value },
      h(Select.Value),
      h(Select.Icon, { "aria-hidden": true }, icon("down")),
    ),
    h(
      Select.Portal,
      null,
      h(
        Select.Positioner,
        {
          className: "collection-positioner",
          side: "top",
          sideOffset: 6,
          alignItemWithTrigger: false,
        },
        h(
          Select.Popup,
          { className: "collection-popup" },
          h(
            Select.List,
            null,
            options.map((option) =>
              h(
                Select.Item,
                { key: option, value: option, className: "collection-option" },
                h(Select.ItemText, null, option),
                h(Select.ItemIndicator, null, icon("check")),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
