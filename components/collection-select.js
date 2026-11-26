import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Select } from '@base-ui/react/select';

function icon(name) {
  return h('svg', { className: 'hi', fill: 'none', 'aria-hidden': true },
    h('use', { href: '#hi-' + name }));
}

export function CollectionSelect({ options, value, onChange }) {
  return h(Select.Root, { items: options, value, onValueChange: onChange },
    h(Select.Trigger, { className: 'collection-trigger', 'aria-label': 'Collection: ' + value },
      h(Select.Value), h(Select.Icon, { 'aria-hidden': true }, icon('down'))),
    h(Select.Portal, null,
      h(Select.Positioner, { className: 'collection-positioner', side: 'top', sideOffset: 6, alignItemWithTrigger: false },
        h(Select.Popup, { className: 'collection-popup' },
          h(Select.List, null, options.map(option =>
            h(Select.Item, { key: option, value: option, className: 'collection-option' },
              h(Select.ItemText, null, option), h(Select.ItemIndicator, null, icon('check')))))))));
}

export function mount(element, options, onChange) {
  const root = createRoot(element);
  return value => root.render(h(CollectionSelect, { options, value, onChange }));
}
