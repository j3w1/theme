# @j3w1/ui 5.0.0-alpha.0 — Component API

Theme 5.0.0-alpha.0

## J3Provider

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `selectable` | `boolean \| "all"` | No | Inherited (fallback `true`) |
| `motion` | `"auto" \| "reduce"` | No | Inherited (fallback `"auto"`) |
| `locale` | `string` | No | Inherited (fallback `"en"`) |
| `timeZone` | `string` | No | — |
| `icons` | `Readonly<Record<string, Component>>` | No | — |
| `dev` | `boolean` | No | Inherited (fallback `false`) |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3ScrollArea

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `horizontal` | `boolean` | No | `false` |
| `both` | `boolean` | No | `false` |
| `restore` | `boolean` | No | `true` |
| `scrollKey` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

| Method | Parameters | Returns |
| --- | --- | --- |
| `measure` | — | `void` |
| `toTop` | `behavior?: "instant" \| "smooth"` | `void` |

## J3Stack

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `gap` | `number` | No | — |
| `align` | `"start" \| "center" \| "end" \| "stretch" \| "baseline"` | No | — |
| `justify` | `"start" \| "center" \| "end" \| "space-between" \| "space-around" \| "space-evenly"` | No | — |
| `padding` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3Cluster

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `gap` | `number` | No | — |
| `align` | `"start" \| "center" \| "end" \| "stretch" \| "baseline"` | No | — |
| `justify` | `"start" \| "center" \| "end" \| "space-between" \| "space-around" \| "space-evenly"` | No | — |
| `padding` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3Grid

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `gap` | `number` | No | — |
| `align` | `"start" \| "center" \| "end" \| "stretch" \| "baseline"` | No | — |
| `justify` | `"start" \| "center" \| "end" \| "space-between" \| "space-around" \| "space-evenly"` | No | — |
| `padding` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |
| `columns` | `number \| string` | No | `2` |
| `min` | `number` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3Icon

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `string` | Yes | — |
| `size` | `number` | No | — |
| `brand` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

## J3Kbd

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `variant` | `"quiet" \| "lit"` | No | `"quiet"` |
| `pressed` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3Match

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `text` | `string \| number` | Yes | — |
| `query` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3Button

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"secondary"` |
| `type` | `"button" \| "submit" \| "reset"` | No | `"button"` |
| `disabled` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `icon` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | Inherited (fallback `true`) |

| Slot | Props |
| --- | --- |
| `default` | — |
| `icon` | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3Field

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | Yes | — |
| `hint` | `string` | No | — |
| `error` | `string` | No | — |
| `required` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `count` | `number` | No | — |
| `max` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | `scope: { id: string; labelId: string; describedBy: string \| undefined; invalid: boolean; required: boolean; disabled: boolean }` |

## J3Fieldset

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `legend` | `string` | Yes | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3Checkbox

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `boolean` | No | `false` |
| `indeterminate` | `boolean` | No | `false` |
| `label` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: boolean` |

## J3Switch

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `boolean` | No | `false` |
| `label` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: boolean` |

## J3TextField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `label` | `string` | No | — |
| `type` | `"text" \| "email" \| "url" \| "tel" \| "password" \| "search"` | No | `"text"` |
| `placeholder` | `string` | No | — |
| `readonly` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `clearable` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `modelModifiers` | `{ trim?: boolean; lazy?: boolean }` | No | — |
| `autocomplete` | `string` | No | — |
| `name` | `string` | No | — |
| `inputmode` | `"none" \| "text" \| "decimal" \| "numeric" \| "tel" \| "search" \| "email" \| "url"` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `prefix` | — |
| `suffix` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3Textarea

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `label` | `string` | No | — |
| `placeholder` | `string` | No | — |
| `readonly` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `rows` | `number` | No | `3` |
| `maxLength` | `number` | No | — |
| `lang` | `string` | No | — |
| `modelModifiers` | `{ trim?: boolean; lazy?: boolean }` | No | — |
| `autocomplete` | `string` | No | — |
| `name` | `string` | No | — |
| `inputmode` | `"none" \| "text" \| "decimal" \| "numeric" \| "tel" \| "search" \| "email" \| "url"` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `submit` | `value: string` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3NumberField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `number` | No | — |
| `label` | `string` | No | — |
| `min` | `number` | Yes | — |
| `max` | `number` | Yes | — |
| `step` | `number` | No | `1` |
| `readonly` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `prefix` | — |
| `suffix` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: number` |
| `validity` | `valid: boolean` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |
| `increment` | — | `void` |
| `decrement` | — | `void` |

## J3SearchField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `label` | `string` | No | — |
| `placeholder` | `string` | No | — |
| `readonly` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `count` | `number` | No | — |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `search` | `value: string` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3Wizard

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `steps` | `readonly J3WizardStep[]` | Yes | — |
| `modelValue` | `number` | No | `0` |
| `disabled` | `boolean` | No | `false` |
| `busy` | `boolean` | No | `false` |
| `backLabel` | `string` | No | `"Back"` |
| `nextLabel` | `string` | No | `"Next"` |
| `finishLabel` | `string` | No | `"Finish"` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | `scope: { index: number; step: J3WizardStep \| undefined }` |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `index: number` |
| `finish` | — |

## J3RadioGroup

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string \| number` | No | — |
| `items` | `readonly J3ChoiceItem[]` | No | — |
| `options` | `readonly J3ChoiceItem[]` | No | — |
| `label` | `string` | No | — |
| `legend` | `string` | No | — |
| `hint` | `string` | No | — |
| `error` | `string` | No | — |
| `orientation` | `"vertical" \| "horizontal"` | No | `"vertical"` |
| `disabled` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3ChoiceItem; active: boolean }` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |
| `select` | `item: J3ChoiceItem` |

## J3Segmented

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string \| number` | No | — |
| `label` | `string` | No | — |
| `items` | `readonly J3SegmentedItem[]` | No | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |

## J3FileInput

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `J3FileInputFile[]` | No | — |
| `label` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `accept` | `string` | No | — |
| `maxBytes` | `number` | No | — |
| `maxFiles` | `number` | No | — |
| `hint` | `string` | No | — |
| `dragging` | `boolean` | No | `false` |
| `multiple` | `boolean` | No | `false` |
| `progress` | `readonly number[]` | No | — |
| `compact` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `files: J3FileInputFile[]` |
| `reject` | `file: File` |
| `remove` | `file: J3FileInputFile` |

## J3CopyButton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `text` | `string` | No | — |
| `value` | `string \| number` | No | — |
| `label` | `string` | No | `"Copy"` |
| `showLabel` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `state` | `"copied" \| "error"` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `copy` | `value: string` |
| `error` | `error: unknown` |

## J3ToggleButton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `boolean` | No | `false` |
| `label` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |
| `icon` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | — |
| `loading` | `boolean` | No | `false` |

| Slot | Props |
| --- | --- |
| `default` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: boolean` |
| `click` | `event: MouseEvent` |

## J3ButtonGroup

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3Select

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `options` | `readonly J3SelectItem[]` | No | — |
| `modelValue` | `string \| number \| object` | No | — |
| `disabled` | `boolean` | No | `false` |
| `placeholder` | `string` | No | — |
| `error` | `string` | No | — |
| `searchable` | `boolean` | No | `false` |
| `icon` | `string` | No | — |
| `variant` | `string` | No | — |
| `open` | `boolean` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `trigger` | `scope: { open: boolean; toggle: () => void }` |
| `option` | `scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string \| number) => VNodeChild }` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number \| object` |
| `select` | `option: J3SelectItem` |
| `update:open` | `open: boolean` |

## J3TimePicker

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `mode` | `"time" \| "duration" \| "range"` | No | `"time"` |
| `use24h` | `boolean` | No | `true` |
| `minuteStep` | `number` | No | `30` |
| `options` | `readonly (string \| { value?: string; label?: string })[]` | No | — |
| `start` | `string` | No | `"22:00"` |
| `end` | `string` | No | `"07:00"` |
| `days` | `readonly number[]` | No | — |
| `showDays` | `boolean` | No | `true` |
| `label` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `update:start` | `value: string` |
| `update:end` | `value: string` |
| `update:days` | `value: number[]` |

## J3Range

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `number` | No | — |
| `label` | `string` | No | — |
| `min` | `number` | No | `0` |
| `max` | `number` | No | `100` |
| `step` | `number` | No | `1` |
| `unit` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: number` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3RangeSlider

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `readonly [number, number]` | No | — |
| `label` | `string` | No | — |
| `min` | `number` | No | `0` |
| `max` | `number` | No | `100` |
| `step` | `number` | No | `1` |
| `unit` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: [number, number]` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | `thumb?: "min" \| "max"` | `void` |

## J3Multiselect

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `options` | `readonly J3SelectItem[]` | No | — |
| `modelValue` | `readonly J3SelectValue[]` | No | — |
| `disabled` | `boolean` | No | `false` |
| `placeholder` | `string` | No | — |
| `error` | `string` | No | — |
| `searchable` | `boolean` | No | `false` |
| `icon` | `string` | No | — |
| `variant` | `string` | No | — |
| `open` | `boolean` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `trigger` | `scope: { open: boolean; toggle: () => void }` |
| `option` | `scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string \| number) => VNodeChild }` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: J3SelectValue[]` |
| `select` | `option: J3SelectItem` |
| `update:open` | `open: boolean` |

## J3TagInput

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `readonly string[]` | No | — |
| `label` | `string` | No | — |
| `placeholder` | `string` | No | — |
| `suggestions` | `readonly string[]` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `name` | `string` | No | — |
| `autocomplete` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `tags: string[]` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3InlineEdit

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `label` | `string` | No | — |
| `placeholder` | `string` | No | — |
| `origin` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `maxLength` | `number` | No | — |
| `lang` | `string` | No | — |
| `error` | `string` | No | — |
| `editing` | `boolean` | No | — |
| `name` | `string` | No | — |
| `autocomplete` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `update:editing` | `editing: boolean` |
| `save` | `value: string` |
| `cancel` | — |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3DatePicker

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `label` | `string` | No | — |
| `placeholder` | `string` | No | — |
| `min` | `string` | No | — |
| `max` | `string` | No | — |
| `time` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `update:time` | `value: string` |
| `validity` | `valid: boolean` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3ColorField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `label` | `string` | No | — |
| `placeholder` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `colors` | `readonly string[]` | No | — |
| `opacity` | `boolean` | No | `false` |
| `swatchesOnly` | `boolean` | No | `false` |
| `names` | `Readonly<Record<string, string>>` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| undefined` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3SplitButton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `options` | `readonly J3SplitButtonOption[]` | No | — |
| `loading` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `icon` | `string` | No | — |
| `iconOnly` | `boolean` | No | `false` |
| `variant` | `"primary" \| "outline" \| "danger"` | No | `"primary"` |
| `open` | `boolean` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `icon` | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |
| `select` | `option: J3SplitButtonOption` |
| `update:open` | `open: boolean` |

## J3IconButton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | Yes | — |
| `icon` | `string` | No | — |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"tertiary"` |
| `type` | `"button" \| "submit" \| "reset"` | No | `"button"` |
| `disabled` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | Inherited (fallback `true`) |

| Slot | Props |
| --- | --- |
| `icon` | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3Link

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `href` | `string` | No | — |
| `to` | `J3RouteLocation` | No | — |
| `label` | `string` | No | — |
| `external` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |

## J3VirtualList

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly unknown[]` | Yes | — |
| `itemHeight` | `number` | No | `26` |
| `overscan` | `number` | No | `4` |
| `height` | `number` | No | — |
| `label` | `string` | No | `"Rows"` |
| `itemKey` | `(item: unknown, index: number) => string \| number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: unknown; index: number }` |
| `empty` | — |

| Event | Payload |
| --- | --- |
| `range` | `range: { start: number; end: number }` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `measure` | — | `void` |
| `scrollToIndex` | `index: number, align?: "start" \| "center" \| "end" \| "nearest"` | `void` |

## J3Status

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | — |
| `tone` | `"ok" \| "warn" \| "danger" \| "info" \| "violet" \| "quiet" \| "bright"` | No | — |
| `live` | `boolean` | No | `false` |
| `boxed` | `boolean` | No | `false` |
| `variant` | `"plain" \| "tinted" \| "boxed" \| "solid"` | No | `"tinted"` |
| `size` | `"sm"` | No | — |
| `count` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `glyph` | — |

## J3Thumbnail

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `src` | `string` | No | — |
| `alt` | `string` | No | — |
| `fit` | `"cover" \| "contain"` | No | `"cover"` |
| `state` | `"loading" \| "failed"` | No | — |
| `empty` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `zoom` | `src: string` |
| `error` | — |

## J3Tooltip

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `text` | `string` | No | — |
| `shortcut` | `string` | No | — |
| `open` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3Popover

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `open` | `boolean` | No | — |
| `disabled` | `boolean` | No | `false` |
| `icon` | `string` | No | — |
| `count` | `string \| number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `trigger` | `scope: { toggle: () => void; open: boolean }` |
| `default` | `scope: { close: () => void }` |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |

## J3Text

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `text` | `string \| number` | No | — |
| `kind` | `"span" \| "h1" \| "h2" \| "h3" \| "h4" \| "p" \| "strong" \| "small" \| "code" \| "pre" \| "em"` | No | `"span"` |
| `tone` | `"normal" \| "bright" \| "violet" \| "ok" \| "warn" \| "danger" \| "info" \| "quiet" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | `"normal"` |
| `truncate` | `boolean` | No | `false` |
| `lang` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3RelativeTime

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `time` | `string \| number \| Date` | Yes | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3Splitter

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `number` | No | `42` |
| `min` | `number` | No | `15` |
| `max` | `number` | No | `85` |
| `label` | `string` | No | — |
| `stack` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `first` | — |
| `second` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: number` |

## J3Page

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `description` | `string` | No | — |
| `count` | `string \| number` | No | — |
| `compact` | `boolean` | No | `false` |
| `height` | `number \| string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `header` | — |
| `actions` | — |
| `footer` | — |

## J3PageHeader

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `description` | `string` | No | — |
| `count` | `string \| number` | No | — |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| "1" \| "2" \| "3" \| "4" \| "5" \| "6"` | No | `1` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |
| `leading` | — |

## J3CommandPalette

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `open` | `boolean` | No | `false` |
| `title` | `string` | No | — |
| `items` | `readonly J3CommandPaletteItem[]` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3CommandPaletteItem }` |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |
| `select` | `item: J3CommandPaletteItem` |

## J3Tabs

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `items` | `readonly J3TabsItem[]` | No | — |
| `modelValue` | `string \| number` | No | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3TabsItem; active: boolean }` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |
| `select` | `item: J3TabsItem` |

## J3AppBar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `brand` | `string` | No | — |
| `bottomTabs` | `boolean` | No | `false` |
| `version` | `string` | No | — |
| `appVersion` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `brand` | — |
| `default` | — |
| `actions` | — |
| `place` | — |
| `tabs` | — |
| `agents` | — |
| `route` | — |

## J3WorkspaceSwitcher

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3WorkspaceSwitcherItem[]` | No | — |
| `modelValue` | `string \| number` | No | — |
| `label` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `option` | `scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string \| number) => VNodeChild }` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |
| `select` | `item: J3SelectItem` |

## J3Disclosure

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `open` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `variant` | `"default" \| "summary"` | No | `"default"` |
| `summaryPrefix` | `string` | No | `"Included"` |
| `summaryItems` | `readonly string[]` | No | — |
| `previewCount` | `number` | No | `3` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `summary` | — |
| `default` | — |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |

## J3Tree

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `query` | `string` | No | — |
| `items` | `readonly J3TreeItem[]` | No | — |
| `modelValue` | `string \| number` | No | — |
| `expanded` | `readonly (string \| number)[]` | No | — |
| `label` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3TreeItem; query: string \| undefined }` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |
| `update:expanded` | `expanded: (string \| number)[]` |
| `select` | `item: J3TreeItem` |

## J3Menu

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly (string \| J3MenuItem \| J3MenuDivider)[]` | Yes | — |
| `label` | `string` | No | — |
| `open` | `boolean` | No | — |
| `disabled` | `boolean` | No | `false` |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"secondary"` |
| `icon` | `string` | No | — |
| `searchable` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | `scope: { toggle: () => void; open: boolean; controls: string \| undefined }` |
| `item` | `scope: { item: J3MenuItem; disabled: boolean }` |

| Event | Payload |
| --- | --- |
| `select` | `item: J3MenuItem` |
| `update:open` | `open: boolean` |

## J3Dialog

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `open` | `boolean` | No | `false` |
| `title` | `string` | No | — |
| `label` | `string` | No | — |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` |
| `persistent` | `boolean` | No | `false` |
| `busy` | `boolean` | No | `false` |
| `fullscreenMobile` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `header-actions` | `scope: { close: () => void }` |
| `footer` | `scope: { close: () => void }` |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `open` | — | `void` |
| `close` | — | `void` |

## J3Drawer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `open` | `boolean` | No | `false` |
| `title` | `string` | No | — |
| `side` | `"right" \| "left"` | No | `"right"` |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` |
| `persistent` | `boolean` | No | `false` |
| `busy` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `header-actions` | `scope: { close: () => void }` |
| `footer` | `scope: { close: () => void }` |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `open` | — | `void` |
| `close` | — | `void` |

## J3Badge

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string \| number` | No | — |
| `tone` | `"quiet" \| "ok" \| "warn" \| "danger" \| "info" \| "action" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | `"quiet"` |
| `variant` | `"default" \| "count"` | No | — |
| `removable` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `pressed` | `boolean` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |
| `remove` | — |

## J3Chip

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string \| number` | No | — |
| `tone` | `"quiet" \| "ok" \| "warn" \| "danger" \| "info" \| "violet" \| "bright" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | `"quiet"` |
| `variant` | `"code" \| "version" \| "unit"` | No | — |
| `removable` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `pressed` | `boolean` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |
| `remove` | — |

## J3Avatar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `string` | No | — |
| `src` | `string` | No | — |
| `size` | `number` | No | `28` |
| `presence` | `"online" \| "away" \| "busy" \| "offline"` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3Skeleton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `lines` | `number` | No | `3` |
| `avatar` | `boolean` | No | `false` |
| `label` | `string` | No | `"Loading"` |
| `selectable` | `boolean \| "all"` | No | — |

## J3LoadingIndicator

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | `"Loading"` |
| `size` | `"sm" \| "md" \| "lg"` | No | `"md"` |
| `selectable` | `boolean \| "all"` | No | — |

## J3Progress

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `value` | `number` | No | — |
| `max` | `number` | No | `100` |
| `unit` | `string` | No | `"%"` |
| `items` | `readonly J3ProgressItem[]` | No | — |
| `caption` | `string` | No | — |
| `loadingText` | `string` | No | `"Loading"` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3ProgressItem; index: number }` |

| Event | Payload |
| --- | --- |
| `retry` | `item: J3ProgressItem` |

## J3RouteProgress

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `loading` | `boolean` | No | `false` |
| `state` | `"idle" \| "loading" \| "finish" \| "error"` | No | — |
| `label` | `string` | No | `"Page loading"` |
| `inline` | `boolean` | No | `false` |
| `progress` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3Money

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `amount` | `number` | No | — |
| `currency` | `string` | No | `"USD"` |
| `locale` | `string` | No | — |
| `kind` | `"in" \| "out" \| "neutral" \| "balance" \| "total" \| "own" \| "bill" \| "credit" \| "fee" \| "charge" \| "loan" \| "refund"` | No | — |
| `size` | `"row" \| "list" \| "card" \| "hero"` | No | `"list"` |
| `note` | `string` | No | — |
| `code` | `boolean` | No | `false` |
| `masked` | `boolean` | No | — |
| `tint` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `signed` | `boolean` | No | `false` |
| `flash` | `boolean` | No | `false` |
| `change` | `J3MoneyChange` | No | — |
| `sparkline` | `readonly number[]` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3CurrencyCoin

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `code` | `string` | No | `"USD"` |
| `quote` | `string` | No | — |
| `size` | `number` | No | `24` |
| `showCode` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

## J3EmptyState

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `message` | `string` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"idle"` |
| `inline` | `boolean` | No | `false` |
| `closable` | `boolean` | No | `false` |
| `details` | `string` | No | — |
| `retry` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `close` | — |
| `retry` | — |

## J3ErrorState

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `message` | `string` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"error"` |
| `inline` | `boolean` | No | `false` |
| `closable` | `boolean` | No | `false` |
| `details` | `string` | No | — |
| `retry` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |
| `boundary` | `boolean` | No | `false` |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `close` | — |
| `retry` | — |
| `error` | `err: unknown` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `reset` | — | `void` |

## J3WaitState

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `message` | `string` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"queued"` |
| `inline` | `boolean` | No | `false` |
| `closable` | `boolean` | No | `false` |
| `details` | `string` | No | — |
| `retry` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `close` | — |
| `retry` | — |

## J3Stat

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `value` | `string \| number` | No | — |
| `detail` | `string` | No | — |
| `tone` | `"normal" \| "ok" \| "warn" \| "danger" \| "info" \| "quiet" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | — |
| `status` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | — |
| `currency` | `string` | No | — |
| `moneyKind` | `"in" \| "out" \| "neutral" \| "balance" \| "total" \| "own" \| "bill" \| "credit" \| "fee" \| "charge" \| "loan" \| "refund"` | No | — |
| `framed` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3StatList

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3StatListItem[]` | No | — |
| `title` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `empty` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3DescriptionList

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3DescriptionListItem[] \| Readonly<Record<string, unknown>>` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `value` | `item: J3DescriptionListNormalizedItem` |

## J3Timeline

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3TimelineItem[]` | No | — |
| `current` | `string \| number` | No | — |
| `day` | `boolean` | No | `false` |
| `progress` | `boolean` | No | `false` |
| `stepper` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3TimelineItem }` |

## J3Board

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `columns` | `readonly J3BoardColumn[]` | No | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `move` | `payload: J3BoardMovePayload` |
| `update:columns` | `columns: J3BoardColumn[]` |

## J3Alert

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `message` | `string` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down" \| "danger"` | No | `"info"` |
| `closable` | `boolean` | No | `false` |
| `details` | `string` | No | — |
| `retry` | `boolean` | No | `false` |
| `inline` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `close` | — |
| `retry` | — |

## J3Banner

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `message` | `string` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down" \| "danger"` | No | `"info"` |
| `closable` | `boolean` | No | `false` |
| `details` | `string` | No | — |
| `retry` | `boolean` | No | `false` |
| `inline` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `close` | — |
| `retry` | — |

## J3Toast

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `message` | `string` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down" \| "danger"` | No | `"info"` |
| `closable` | `boolean` | No | `false` |
| `details` | `string` | No | — |
| `retry` | `boolean` | No | `false` |
| `inline` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |
| `duration` | `number` | No | — |
| `progress` | `number` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `close` | — |
| `retry` | — |

## J3Chart

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3ChartItem[]` | No | — |
| `label` | `string` | No | — |
| `type` | `"line" \| "bar" \| "area" \| "forecast" \| "sparkline" \| "scatter" \| "grouped" \| "grouped-bar" \| "donut" \| "treemap" \| "hbar" \| "gauge" \| "multi-line" \| "combo" \| "waterfall" \| "stacked" \| "histogram" \| "candlestick"` | No | `"line"` |
| `max` | `number` | No | — |
| `forecastFrom` | `number` | No | — |
| `unit` | `string` | No | — |
| `height` | `number` | No | — |
| `compact` | `boolean` | No | `false` |
| `grouped` | `boolean` | No | `false` |
| `series` | `readonly J3ChartSeries[]` | No | — |
| `values` | `"all" \| "none"` | No | — |
| `showValues` | `boolean` | No | — |
| `axis` | `boolean` | No | `false` |
| `track` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `detail` | `props: J3ChartDetailSlotProps` |

| Event | Payload |
| --- | --- |
| `select` | `item: J3ChartItem, index: number, seriesIndex: number` |
| `retry` | — |

## J3List

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly unknown[]` | No | — |
| `empty` | `string` | No | — |
| `sortable` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `item` | `scope: { item: unknown; index: number }` |
| `empty` | — |

| Event | Payload |
| --- | --- |
| `select` | `item: unknown` |
| `update:items` | `items: unknown[]` |
| `reorder` | `payload: { from: number; to: number; items: unknown[] }` |

## J3ListRow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `meta` | `string` | No | — |
| `value` | `string \| number` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "warn" \| "fail" \| "down" \| "info"` | No | — |
| `detail` | `string` | No | — |
| `time` | `string` | No | — |
| `count` | `number` | No | — |
| `unread` | `boolean` | No | `false` |
| `active` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `interactive` | `boolean` | No | `false` |
| `href` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `leading` | — |
| `default` | — |
| `meta` | — |
| `trailing` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `select` | — |
| `activate` | `event: MouseEvent` |

## J3ActivityRow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `meta` | `string` | No | — |
| `value` | `string \| number` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "warn" \| "fail" \| "down" \| "info"` | No | — |
| `detail` | `string` | No | — |
| `time` | `string` | No | — |
| `count` | `number` | No | — |
| `unread` | `boolean` | No | `false` |
| `active` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `interactive` | `boolean` | No | `false` |
| `href` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `leading` | — |
| `default` | — |
| `meta` | — |
| `trailing` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `select` | — |
| `activate` | `event: MouseEvent` |

## J3Sparkline

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3ChartItem[]` | No | — |
| `label` | `string` | No | — |
| `type` | `"line" \| "bar"` | No | `"line"` |
| `color` | `J3ChartColorRole` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3ChartItem, index: number, seriesIndex: number` |
| `retry` | — |

## J3StackBar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3StackBarItem[]` | No | — |
| `label` | `string` | No | — |
| `max` | `number` | No | — |
| `empty` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `legend` | `props: J3StackBarLegendSlotProps` |

| Event | Payload |
| --- | --- |
| `select` | `item: J3StackBarItem` |

## J3Gauge

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `value` | `number \| null` | No | — |
| `max` | `number` | No | `100` |
| `label` | `string` | No | — |
| `caption` | `string` | No | — |
| `unit` | `string` | No | `"%"` |
| `valueText` | `string` | No | — |
| `forecast` | `number` | No | — |
| `marker` | `number` | No | — |
| `markerLabel` | `string` | No | — |
| `paceWarning` | `string` | No | — |
| `items` | `readonly J3GaugeItem[]` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3Latency

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `value` | `number \| null` | No | — |
| `label` | `string` | No | — |
| `max` | `number` | No | `500` |
| `items` | `readonly J3ChartItem[]` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3Heatmap

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `items` | `readonly J3HeatmapItem[]` | No | — |
| `columns` | `number` | No | `24` |
| `rowNames` | `readonly string[]` | No | — |
| `offset` | `number` | No | — |
| `calendar` | `boolean` | No | `false` |
| `masked` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3HeatmapItem, index: number` |
| `retry` | — |

## J3Funnel

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `items` | `readonly J3FunnelItem[]` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3FunnelItem, index: number` |
| `retry` | — |

## J3Gantt

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `items` | `readonly J3GanttItem[]` | No | — |
| `max` | `number` | No | — |
| `today` | `number` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3GanttItem, index: number` |
| `retry` | — |

## J3MilestoneTrack

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `items` | `readonly J3MilestoneTrackItem[]` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3MilestoneTrackItem, index: number` |
| `retry` | — |

## J3UptimeBar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `items` | `readonly J3UptimeBarItem[]` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3UptimeBarItem, index: number` |
| `retry` | — |

## J3Table

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `stack` | `boolean` | No | `false` |
| `columns` | `readonly J3TableColumn[]` | No | — |
| `columnSet` | `readonly J3TableRow[]` | No | — |
| `rows` | `readonly J3TableRow[]` | No | — |
| `rowKey` | `string` | No | `"id"` |
| `label` | `string` | No | — |
| `empty` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `showNumbers` | `boolean` | No | `false` |
| `selected` | `readonly J3TableRowKey[]` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `header` | `scope: { column: J3TableColumn }` |
| `filters` | — |
| `cell` | `scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number }` |
| `row` | `scope: { row: J3TableRow; index: number }` |
| `empty` | — |

| Event | Payload |
| --- | --- |
| `retry` | — |

## J3DataTable

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `stack` | `boolean` | No | `false` |
| `columns` | `readonly J3TableColumn[]` | No | — |
| `columnSet` | `readonly J3TableRow[]` | No | — |
| `rows` | `readonly J3TableRow[]` | No | — |
| `rowKey` | `string` | No | — |
| `label` | `string` | No | — |
| `empty` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `showNumbers` | `boolean` | No | `false` |
| `sort` | `J3TableSort` | No | — |
| `selected` | `readonly J3TableRowKey[]` | No | — |
| `selectRows` | `boolean` | No | `false` |
| `filterable` | `boolean` | No | `false` |
| `filters` | `Readonly<Record<string, J3ChoiceValue>>` | No | — |
| `query` | `string` | No | — |
| `pageSize` | `number` | No | — |
| `bulkLabel` | `string` | No | — |
| `virtual` | `boolean` | No | — |
| `height` | `number` | No | — |
| `rowHeight` | `number` | No | — |
| `overscan` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `cell` | `scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number; highlight: (value: unknown) => unknown }` |
| `bulk` | `scope: { selected: readonly J3TableRowKey[] }` |
| `empty` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `update:sort` | `sort: J3TableSort` |
| `update:selected` | `selected: J3TableRowKey[]` |
| `update:query` | `query: string` |
| `update:filters` | `filters: Record<string, J3ChoiceValue>` |
| `bulk` | `selected: J3TableRowKey[]` |
| `retry` | — |

| Method | Parameters | Returns |
| --- | --- | --- |
| `measure` | — | `void` |
| `scrollToIndex` | `index: number, align?: "start" \| "center" \| "end" \| "nearest"` | `void` |

## J3FilterBar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `filters` | `readonly J3TabsItem[]` | No | — |
| `active` | `J3ChoiceValue` | No | — |
| `label` | `string` | No | — |
| `count` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `update:active` | `value: J3ChoiceValue \| undefined` |
| `clear` | — |

## J3Graph

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `nodes` | `readonly J3GraphNode[]` | No | — |
| `links` | `readonly J3GraphLink[]` | No | — |
| `groups` | `readonly J3GraphGroup[]` | No | — |
| `legend` | `readonly J3GraphLegendItem[]` | No | — |
| `modelValue` | `string \| number` | No | — |
| `height` | `number` | No | `400` |
| `label` | `string` | No | — |
| `density` | `"default" \| "compact"` | No | `"default"` |
| `layout` | `"auto" \| "fixed" \| J3GraphLayoutFn` | No | `"auto"` |
| `highlight` | `readonly (string \| number)[]` | No | — |
| `controls` | `boolean \| "external"` | No | `true` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `glyph` | `props: J3GraphSlotProps` |
| `label` | `props: J3GraphSlotProps` |
| `title` | `props: J3GraphSlotProps` |
| `state` | `props: J3GraphSlotProps` |
| `time` | `props: J3GraphSlotProps` |
| `meta` | `props: J3GraphSlotProps` |
| `counts` | `props: J3GraphSlotProps` |
| `legend` | `props: J3GraphLegendSlotProps` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: J3GraphNodeId` |
| `select` | `node: J3GraphNode` |
| `hover` | `nodeId: J3GraphNodeId \| null` |
| `route-failed` | `linkIds: readonly (string \| number)[]` |
| `layout-error` | `error: unknown` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `fit` | — | `void` |
| `focus` | `index: number` | `void` |
| `pulse` | `linkId: string \| number, options?: J3GraphPulseOptions` | `boolean` |
| `zoomIn` | — | `void` |
| `zoomOut` | — | `void` |

| Exposed property | Access | Type |
| --- | --- | --- |
| `zoom` | `readonly property (not callable)` | `number` |

## J3NodeChip

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `title` | `string` | No | — |
| `role` | `string` | No | — |
| `state` | `string` | No | — |
| `time` | `string` | No | — |
| `model` | `string` | No | — |
| `meta` | `string` | No | — |
| `counts` | `string \| number` | No | — |
| `selected` | `boolean` | No | `false` |
| `density` | `"default" \| "compact"` | No | `"default"` |
| `color` | `J3GraphColorRole \| string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `glyph` | `props: J3NodeChipSlotProps` |
| `label` | `props: J3NodeChipSlotProps` |
| `title` | `props: J3NodeChipSlotProps` |
| `state` | `props: J3NodeChipSlotProps` |
| `time` | `props: J3NodeChipSlotProps` |
| `meta` | `props: J3NodeChipSlotProps` |
| `counts` | `props: J3NodeChipSlotProps` |

| Event | Payload |
| --- | --- |
| `select` | — |

## J3FxRate

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `base` | `string` | No | `"USD"` |
| `quote` | `string` | No | `"CNY"` |
| `rate` | `number` | No | `7.2485` |
| `bid` | `number` | No | — |
| `ask` | `number` | No | — |
| `changePct` | `number` | No | — |
| `sparkline` | `readonly number[]` | No | — |
| `asOf` | `string` | No | `"14:02"` |
| `source` | `string` | No | `"Interbank mid"` |
| `ageMinutes` | `number` | No | `2` |
| `stale` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `empty` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `decimals` | `number` | No | `4` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `retry` | — |

## J3FxConverter

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `amount` | `number` | No | `10000` |
| `from` | `string` | No | `"USD"` |
| `to` | `string` | No | `"CNY"` |
| `rates` | `Readonly<Record<string, number>>` | No | — |
| `feePct` | `number` | No | `0.25` |
| `asOf` | `string` | No | `"14:02"` |
| `source` | `string` | No | `"Desk quote"` |
| `ageMinutes` | `number` | No | `3` |
| `stale` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `convert` | `payload: J3FxConvertPayload` |
| `update:amount` | `value: number` |
| `update:from` | `value: string` |
| `update:to` | `value: string` |
| `retry` | — |

## J3AssetRow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `code` | `string` | No | `"USD"` |
| `name` | `string` | No | `"US Dollar Reserve"` |
| `subtitle` | `string` | No | — |
| `amount` | `number` | No | `0` |
| `currency` | `string` | No | `"USD"` |
| `changePct` | `number` | No | — |
| `sparkline` | `readonly number[]` | No | — |
| `initials` | `string` | No | — |
| `interactive` | `boolean` | No | `true` |
| `selected` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `payload: J3AssetRowSelectPayload` |

## J3Watchlist

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3WatchlistItem[]` | No | — |
| `summary` | `readonly J3WatchlistSummaryTile[]` | No | — |
| `tab` | `string` | No | `"Watchlist"` |
| `asOf` | `string` | No | `"14:02"` |
| `source` | `string` | No | `"Delayed 10 min"` |
| `stale` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:tab` | `value: J3WatchlistTab` |
| `select` | `payload: J3AssetRowSelectPayload` |
| `retry` | — |

## J3TimeRange

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string \| number` | No | `"1M"` |
| `options` | `readonly J3SegmentedItem[]` | No | — |
| `label` | `string` | No | `"Time range"` |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |
| `custom` | — |

## J3PriceChart

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | `"Portfolio value"` |
| `mode` | `"area" \| "candlestick"` | No | `"area"` |
| `currency` | `string` | No | `"USD"` |
| `points` | `readonly J3PriceChartPoint[]` | No | — |
| `baseline` | `number` | No | — |
| `range` | `string \| number` | No | `"1M"` |
| `ranges` | `readonly J3SegmentedItem[]` | No | — |
| `asOf` | `string` | No | `"14:02"` |
| `source` | `string` | No | — |
| `stale` | `boolean` | No | `false` |
| `height` | `number` | No | `180` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:range` | `value: string \| number` |
| `select` | `point: J3PriceChartSelectPayload` |
| `retry` | — |

## J3Ledger

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3LedgerItem[]` | No | — |
| `currency` | `string` | No | `"USD"` |
| `grouped` | `boolean` | No | `true` |
| `label` | `string` | No | `"Ledger movements"` |
| `height` | `number` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `empty` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `row: J3LedgerItem` |
| `evidence` | `row: J3LedgerItem` |
| `retry` | — |

## J3Reconcile

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `left` | `J3ReconcileRecord \| null` | No | — |
| `right` | `J3ReconcileRecord \| null` | No | — |
| `state` | `"matched" \| "partial" \| "awaiting" \| "unmatched"` | No | `"matched"` |
| `note` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `confirm` | — |
| `unlink` | — |
| `resolve` | — |
| `retry` | — |

## J3BalanceHero

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | `"Total balance"` |
| `amount` | `number` | No | `0` |
| `currency` | `string` | No | `"USD"` |
| `approxAmount` | `number` | No | — |
| `approxCurrency` | `string` | No | — |
| `change` | `J3MoneyChange` | No | — |
| `sparkline` | `readonly number[]` | No | — |
| `asOf` | `string` | No | — |
| `stale` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `empty` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `retry` | — |
| `privacy` | `masked: boolean` |

## J3AmountField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `number` | No | `0` |
| `currency` | `string` | No | `"USD"` |
| `currencies` | `readonly string[]` | No | — |
| `label` | `string` | No | `"Amount"` |
| `hint` | `string` | No | — |
| `error` | `string` | No | — |
| `max` | `number` | No | — |
| `quickAmounts` | `readonly number[]` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: number` |
| `update:currency` | `currency: string` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3QuickActions

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3QuickActionItem[]` | No | — |
| `stickyMobile` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `label` | `string` | No | `"Quick actions"` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3QuickActionItem` |

## J3AllocationSplit

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | `"Allocation"` |
| `currency` | `string` | No | `"USD"` |
| `items` | `readonly J3AllocationSplitItem[]` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3AllocationSplitItem` |
| `retry` | — |

## J3CashFlow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | `"Cash flow"` |
| `currency` | `string` | No | `"USD"` |
| `periods` | `readonly J3CashFlowPeriod[]` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `period: J3CashFlowPeriod` |
| `retry` | — |

## J3Budget

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | `"Monthly logistics budget"` |
| `spent` | `number` | No | `0` |
| `limit` | `number` | No | `1000` |
| `currency` | `string` | No | `"USD"` |
| `variant` | `"bar" \| "ring" \| "both"` | No | `"both"` |
| `period` | `string` | No | `"Dec 2026 · day 14 of 31"` |
| `pacePct` | `number` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

## J3PnLCalendar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `month` | `string` | No | `"Dec 2026"` |
| `currency` | `string` | No | `"USD"` |
| `days` | `readonly J3PnLDay[]` | No | — |
| `startOffset` | `number` | No | `2` |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `day: J3PnLDay` |

## J3PlatformMark

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `platform` | `string` | No | — |
| `name` | `string` | No | — |
| `size` | `number` | No | `16` |
| `brand` | `boolean` | No | `true` |
| `selectable` | `boolean \| "all"` | No | — |

## J3BarcodeLabel

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `kind` | `"barcode" \| "mark"` | No | `"barcode"` |
| `code` | `string` | No | `"NP00012345"` |
| `pattern` | `string \| RegExp` | No | — |
| `name` | `string` | No | — |
| `category` | `string` | No | — |
| `website` | `string` | No | `"northpier.example"` |
| `destination` | `string` | No | `"LIM, PE"` |
| `symbology` | `"CODE128"` | No | `"CODE128"` |
| `widthMm` | `number` | No | — |
| `heightMm` | `number` | No | — |
| `textScale` | `number` | No | `1` |
| `language` | `"zh" \| "es" \| "en"` | No | `"zh"` |
| `dpi` | `number` | No | `300` |
| `logo` | `string \| Blob \| ImageBitmap` | No | — |
| `label` | `string` | No | — |
| `displayWidth` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |
| `src` | `string` | No | — |

| Event | Payload |
| --- | --- |
| `error` | `message: string` |
| `render` | `result: J3BarcodeRenderResult` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `render` | — | `Promise<void>` |
| `toBlob` | — | `Promise<Blob \| null>` |
| `toSVG` | — | `string` |

## J3DocumentGallery

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3DocumentGalleryItem[]` | No | — |
| `selected` | `readonly string[]` | No | — |
| `view` | `"grid" \| "list"` | No | `"grid"` |
| `height` | `number` | No | `420` |
| `label` | `string` | No | `"Document gallery"` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:selected` | `ids: string[]` |
| `update:view` | `view: J3DocumentCardView` |
| `open` | `item: J3DocumentGalleryItem` |
| `bulk` | `payload: J3DocumentGalleryBulkPayload` |
| `retry` | — |

## J3DocumentCard

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `id` | `string` | No | — |
| `type` | `string` | No | `"PDF"` |
| `title` | `string` | No | `"Document"` |
| `parties` | `string` | No | — |
| `date` | `string` | No | — |
| `account` | `string` | No | — |
| `amount` | `number` | No | — |
| `currency` | `string` | No | `"USD"` |
| `status` | `J3StatusState` | No | `"ok"` |
| `statusLabel` | `string` | No | — |
| `supersededBy` | `string` | No | — |
| `thumb` | `string` | No | — |
| `redacted` | `boolean` | No | `true` |
| `selected` | `boolean` | No | `false` |
| `active` | `boolean` | No | `false` |
| `view` | `"grid" \| "list"` | No | `"grid"` |
| `query` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `open` | `id: string \| undefined` |
| `select` | `id: string \| undefined` |

## J3FileBrowser

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3TreeItem[]` | No | — |
| `modelValue` | `string \| number` | No | — |
| `expanded` | `readonly (string \| number)[]` | No | — |
| `places` | `readonly J3FileBrowserPlace[]` | No | — |
| `treeLabel` | `string` | No | — |
| `footer` | `string` | No | — |
| `explorer` | `boolean` | No | `false` |
| `tabs` | `readonly J3FileBrowserTab[]` | No | — |
| `path` | `readonly J3FileBrowserPathSegment[]` | No | — |
| `rows` | `readonly J3FileBrowserRow[]` | No | — |
| `selected` | `string \| number` | No | — |
| `pinned` | `readonly J3FileBrowserPlace[]` | No | — |
| `total` | `number` | No | — |
| `clipboard` | `boolean` | No | `false` |
| `canBack` | `boolean` | No | `true` |
| `canForward` | `boolean` | No | `false` |
| `canUp` | `boolean` | No | — |
| `currentPlace` | `string` | No | — |
| `stack` | `boolean` | No | `true` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `detail` | `scope: { id: string \| number \| undefined }` |
| `bar` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |
| `update:expanded` | `keys: Array<string \| number>` |
| `open` | `item: J3TreeItem \| J3FileBrowserRow` |
| `place` | `place: J3FileBrowserPlace` |
| `update:selected` | `id: string \| number` |
| `command` | `name: string` |
| `navigate` | `target: J3FileBrowserPathSegment` |
| `tab` | `tab: J3FileBrowserTab` |
| `close-tab` | `tab: J3FileBrowserTab` |

## J3ImageViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3ImageViewerItem[]` | No | — |
| `modelValue` | `number` | No | `0` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `index: number` |
| `retry` | — |

## J3Lightbox

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `open` | `boolean` | No | `false` |
| `title` | `string` | No | — |
| `src` | `string` | No | — |
| `alt` | `string` | No | — |
| `index` | `number` | No | `0` |
| `total` | `number` | No | `0` |
| `zoomed` | `boolean` | No | `false` |
| `preload` | `readonly string[]` | No | — |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` |
| `persistent` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |
| `update:zoomed` | `zoomed: boolean` |
| `previous` | — |
| `next` | — |

## J3RemoteFrame

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `state` | `"connected" \| "connecting" \| "lost" \| "paused" \| "disconnected"` | No | `"disconnected"` |
| `label` | `string` | No | — |
| `device` | `"phone" \| "desktop" \| "none"` | No | `"none"` |
| `src` | `string` | No | — |
| `quality` | `"good" \| "fair" \| "poor"` | No | — |
| `latency` | `number` | No | — |
| `resolution` | `string` | No | — |
| `step` | `string` | No | — |
| `reason` | `string` | No | — |
| `status` | `string \| readonly string[]` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `connect` | — |
| `reconnect` | — |
| `pause` | — |
| `fullscreen` | — |
| `rotate` | — |
| `keyboard` | — |

## J3TextViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | `"Text file"` |
| `text` | `string` | No | — |
| `lineNumbers` | `boolean` | No | `true` |
| `wrap` | `boolean` | No | `true` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `retry` | — |

## J3Code

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `text` | `string` | No | — |
| `lang` | `string` | No | — |
| `language` | `string` | No | — |
| `label` | `string` | No | `"Example"` |
| `lineNumbers` | `boolean` | No | `false` |
| `highlights` | `readonly number[]` | No | — |
| `tabs` | `readonly J3CodeTab[]` | No | — |
| `inline` | `boolean` | No | `false` |
| `copyable` | `boolean` | No | `true` |
| `wrap` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

| Event | Payload |
| --- | --- |
| `copy` | `value: string` |
| `error` | `error: unknown` |

## J3DiffView

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `lines` | `readonly J3DiffLine[]` | No | — |
| `label` | `string` | No | `"Difference"` |
| `language` | `string` | No | — |
| `split` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `line` | `scope: { line: J3DiffLine }` |

## J3Terminal

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `lines` | `readonly J3TerminalLine[]` | No | — |
| `label` | `string` | No | `"Terminal"` |
| `height` | `number` | No | `240` |
| `cursor` | `boolean` | No | `false` |
| `running` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `line` | `scope: { line: J3TerminalLine; index: number }` |

## J3CodeEditor

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `language` | `string` | No | — |
| `label` | `string` | No | — |
| `readonly` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `rows` | `number` | No | `8` |
| `markers` | `J3CodeEditorMarkers` | No | — |
| `activeLine` | `number` | No | — |
| `wrap` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `toolbar` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `save` | `value: string` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3EditorSearch

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `count` | `number` | No | `0` |
| `index` | `number` | No | `0` |
| `replaceText` | `string` | No | — |
| `replaceOpen` | `boolean` | No | `false` |
| `modes` | `readonly J3EditorSearchMode[]` | No | — |
| `readonly` | `boolean` | No | `false` |
| `incomplete` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `update:replaceText` | `value: string` |
| `update:replaceOpen` | `open: boolean` |
| `next` | — |
| `previous` | — |
| `close` | — |
| `options` | `modes: J3EditorSearchMode[]` |
| `replace` | `text: string` |
| `replace-all` | `text: string` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## J3LogViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3LogViewerItem[]` | No | — |
| `height` | `number` | No | `240` |
| `follow` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `line` | `scope: { item: J3LogViewerItem; index: number }` |

| Event | Payload |
| --- | --- |
| `update:follow` | `follow: boolean` |

## J3JsonViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `value` | `unknown` | No | — |
| `label` | `string` | No | — |
| `expandDepth` | `number` | No | `2` |
| `copyable` | `boolean` | No | `true` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `payload: J3JsonSelectPayload` |

## J3Diagnostics

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3DiagnosticItem[]` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3DiagnosticItem; index: number }` |

| Event | Payload |
| --- | --- |
| `select` | `item: J3DiagnosticItem` |

## J3SettingsPanel

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `items` | `readonly J3SettingsItem[]` | No | — |
| `sections` | `readonly J3SettingsSection[]` | No | — |
| `activeSection` | `string` | No | — |
| `footerLink` | `J3SettingsFooterLink` | No | — |
| `unsaved` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `control` | `scope: { item: J3SettingsRow \| J3SettingsItem }` |

| Event | Payload |
| --- | --- |
| `update:activeSection` | `id: string` |
| `change` | `change: J3SettingsChange` |
| `action` | `row: J3SettingsAction` |
| `save` | — |
| `reset` | — |

## J3ExampleFrame

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `playground` | `string` | No | — |
| `code` | `string` | No | — |
| `lang` | `string` | No | `"vue"` |
| `tabs` | `readonly J3CodeTab[]` | No | — |
| `label` | `string` | No | — |
| `lineNumbers` | `boolean` | No | `false` |
| `highlights` | `readonly number[]` | No | — |
| `copyable` | `boolean` | No | `true` |
| `wrap` | `boolean` | No | `false` |
| `expanded` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `source` | — |

| Event | Payload |
| --- | --- |
| `toggle` | `shown: boolean` |

## J3DocsSearch

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3CommandPaletteItem[]` | No | — |
| `open` | `boolean` | No | — |
| `title` | `string` | No | `"Search docs"` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3CommandPaletteItem }` |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |
| `select` | `item: J3CommandPaletteItem` |

## J3VersionSwitch

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `options` | `readonly J3VersionOption[]` | No | — |
| `open` | `boolean` | No | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `option` | `scope: { option: J3VersionOptionObject; disabled: boolean }` |

| Event | Payload |
| --- | --- |
| `select` | `option: J3VersionOptionObject` |
| `update:open` | `open: boolean` |

## J3PageActions

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `text` | `string` | No | — |
| `markdown` | `boolean` | No | `false` |
| `editHref` | `string` | No | — |
| `playground` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `toggle` | `markdown: boolean` |
| `copy` | `text: string` |

## J3DocsLayout

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `wide` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `navigation` | — |
| `default` | — |
| `outline` | — |

## J3DocsOutline

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3DocsOutlineItem[]` | No | — |
| `active` | `string` | No | — |
| `marker` | `J3DocsOutlineMarker` | No | — |
| `prefix` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `extra` | — |

| Event | Payload |
| --- | --- |
| `navigate` | `id: string` |

## J3Pager

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `previous` | `J3PagerLink` | No | — |
| `next` | `J3PagerLink` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3ApiTable

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `string` | No | — |
| `rows` | `readonly J3ApiTableRow[]` | No | — |
| `contract` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

## J3DosAndDonts

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `good` | `string` | No | — |
| `bad` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## J3Callout

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `kind` | `"note" \| "tip" \| "warning" \| "danger" \| "error"` | No | `"note"` |
| `title` | `string` | No | — |
| `text` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3SkipLink

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `href` | `string` | No | `"#main"` |
| `label` | `string` | No | `"Skip to content"` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |

## J3Breadcrumbs

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3BreadcrumbItem[]` | Yes | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3BreadcrumbItem }` |

| Event | Payload |
| --- | --- |
| `select` | `item: J3BreadcrumbItem` |

## J3Panel

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `description` | `string` | No | — |
| `count` | `string \| number` | No | — |
| `compact` | `boolean` | No | `false` |
| `height` | `number \| string` | No | — |
| `label` | `string` | No | — |
| `scrollKey` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `header` | — |
| `actions` | — |
| `default` | — |
| `footer` | — |

## J3Card

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `description` | `string` | No | — |
| `count` | `string \| number` | No | — |
| `compact` | `boolean` | No | `false` |
| `href` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `header` | — |
| `actions` | — |
| `default` | — |
| `footer` | — |

## J3SidebarNav

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `J3SidebarNavItem[]` | No | — |
| `groups` | `J3SidebarNavGroup[]` | No | — |
| `label` | `string` | No | `"Pages"` |
| `modelValue` | `string \| number` | No | — |
| `scrollKey` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3SidebarNavItem }` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |
| `select` | `item: J3SidebarNavItem` |

## J3Prose

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `markdown` | `string` | No | — |
| `copyable` | `boolean` | No | `true` |
| `compact` | `boolean` | No | `false` |
| `as` | `"article" \| "section" \| "div" \| "aside" \| "main"` | No | `"article"` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## J3Pagination

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `number` | No | `1` |
| `pages` | `number` | No | `1` |
| `more` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `page: number` |
| `more` | — |

## J3Toolbar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `items` | `readonly J3ToolbarItem[]` | No | — |
| `modelValue` | `string \| number` | No | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3ToolbarItem; active: boolean }` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |
| `select` | `item: J3ToolbarItem` |

## J3HoverCard

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `delay` | `number` | No | `300` |
| `width` | `number` | No | `300` |
| `maxWidth` | `number` | No | `420` |
| `disabled` | `boolean` | No | `false` |
| `open` | `boolean` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `card` | `scope: { close: () => void }` |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `show` | — | `void` |
| `hide` | — | `void` |

## J3ShortcutsDialog

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `open` | `boolean` | No | `false` |
| `title` | `string` | No | — |
| `items` | `readonly J3Shortcut[]` | No | — |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` |
| `persistent` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |

## J3MessageList

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `messages` | `readonly J3MessageItem[]` | No | — |
| `typing` | `string` | No | — |
| `unread` | `string \| number` | No | — |
| `unreadCount` | `number` | No | — |
| `loading` | `boolean` | No | `false` |
| `hasMore` | `boolean` | No | `false` |
| `height` | `number` | No | `360` |
| `label` | `string` | No | — |
| `selection` | `boolean` | No | `false` |
| `selected` | `readonly (string \| number)[]` | No | — |
| `scrollKey` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `message` | `scope: { message: J3MessageItem; position: J3MessagePosition }` |
| `empty` | — |

| Event | Payload |
| --- | --- |
| `retry` | `message: J3MessageItem` |
| `react` | `message: J3MessageItem, reaction: J3MessageReaction` |
| `zoom` | `message: J3MessageItem, src: string` |
| `older` | — |
| `update:selected` | `selected: (string \| number)[]` |
| `latest` | — |
| `forward` | `message: J3MessageItem` |
| `quote` | `message: J3MessageItem, quote: J3MessageQuote` |

## J3MessageBubble

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `text` | `string` | No | — |
| `own` | `boolean` | No | `false` |
| `sender` | `string` | No | — |
| `senderNote` | `string` | No | — |
| `senderColor` | `string` | No | — |
| `time` | `string` | No | — |
| `state` | `"sending" \| "sent" \| "delivered" \| "read" \| "edited" \| "deleted" \| "held" \| "failed" \| "unclear" \| "marked" \| "draft" \| "stopped"` | No | — |
| `image` | `string` | No | — |
| `images` | `readonly string[]` | No | — |
| `media` | `readonly string[]` | No | — |
| `alt` | `string` | No | — |
| `translation` | `string` | No | — |
| `lang` | `string` | No | — |
| `position` | `"single" \| "first" \| "middle" \| "last"` | No | — |
| `group` | `string` | No | — |
| `reply` | `string` | No | — |
| `quote` | `J3MessageQuote` | No | — |
| `reactions` | `readonly J3MessageReaction[]` | No | — |
| `file` | `string` | No | — |
| `size` | `string` | No | — |
| `error` | `string` | No | — |
| `link` | `J3MessageLink` | No | — |
| `forward` | `boolean` | No | `false` |
| `system` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |
| `meta` | — |

| Event | Payload |
| --- | --- |
| `retry` | — |
| `zoom` | `src: string` |
| `react` | `reaction: J3MessageReaction` |
| `forward` | — |
| `quote` | `quote: J3MessageQuote` |

## J3ChatRow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `query` | `string` | No | — |
| `name` | `string` | No | — |
| `title` | `string` | No | — |
| `avatar` | `string` | No | — |
| `time` | `string` | No | — |
| `preview` | `string` | No | — |
| `detail` | `string` | No | — |
| `meta` | `string` | No | — |
| `sender` | `string` | No | — |
| `media` | `"photo" \| "video" \| "sticker" \| "voice" \| "document" \| "link"` | No | — |
| `own` | `boolean` | No | `false` |
| `delivery` | `"sending" \| "sent" \| "delivered" \| "read"` | No | — |
| `unread` | `boolean` | No | `false` |
| `count` | `number` | No | — |
| `muted` | `boolean` | No | `false` |
| `pinned` | `boolean` | No | `false` |
| `typing` | `boolean` | No | `false` |
| `selected` | `boolean` | No | `false` |
| `active` | `boolean` | No | `false` |
| `href` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `archived` | `boolean` | No | `false` |
| `value` | `string \| number` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "warn" \| "fail" \| "down" \| "info"` | No | — |
| `interactive` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `leading` | — |
| `default` | — |
| `meta` | — |
| `trailing` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `select` | — |
| `activate` | — |

## J3Composer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `modelModifiers` | `{ trim?: boolean }` | No | — |
| `label` | `string` | No | — |
| `state` | `"draft" \| "proposed" \| "approved" \| "held" \| (string & {})` | No | — |
| `placeholder` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `attach` | `boolean` | No | `true` |
| `camera` | `boolean` | No | `true` |
| `emoji` | `boolean` | No | `true` |
| `voice` | `boolean` | No | `true` |
| `readonly` | `boolean` | No | `false` |
| `lang` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `send` | `value: string` |
| `attach` | — |
| `camera` | — |
| `emoji` | — |
| `record` | — |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |
