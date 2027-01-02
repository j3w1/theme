# @j3w1/ui 5.8.1 — Component API

Theme 5.8.1

## J3Provider

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `selectable` | `boolean \| "all"` | No | Inherited (fallback `true`) | Inherit selection or choose true, false or all. |
| `motion` | `"auto" \| "reduce"` | No | Inherited (fallback `"auto"`) | Animation preference for this scope. |
| `locale` | `string` | No | Inherited (fallback `"en"`) | Language of dates, times and sorting. Numbers read 1,234,567.89 in every locale. |
| `timeZone` | `string` | No | — | Time zone for the times in this scope, such as Asia/Shanghai. Left unset, the reader's own zone is used. |
| `icons` | `Readonly<Record<string, Component>>` | No | — | Icons available in this scope. |
| `dev` | `boolean` | No | Inherited (fallback `false`) | Development messages in the console, off by default: J3Graph logs each region colour it lightens (once per colour per mount). See Getting started › Installation › Configuration. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3Page

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `description` | `string` | No | — | Explanation below the heading. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `compact` | `boolean` | No | `false` | Add the class j3-page--compact for your own styles. The page looks the same without them. |
| `height` | `number \| string` | No | — | Height of the visible area in pixels. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `header` | — | Provide custom header content. |
| `actions` | — | Provide custom actions content. |
| `footer` | — | Content below the main body. |

## J3PageHeader

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `description` | `string` | No | — | Explanation below the heading. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| "1" \| "2" \| "3" \| "4" \| "5" \| "6"` | No | `1` | Heading level in the document hierarchy. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Replace the title text. It stays inside the heading. |
| `actions` | — | Provide custom actions content. |
| `leading` | — | Provide custom leading content. |

## J3Panel

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `description` | `string` | No | — | Explanation below the heading. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `compact` | `boolean` | No | `false` | Use smaller internal spacing. |
| `height` | `number \| string` | No | — | Height of the visible area in pixels. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `scrollKey` | `string` | No | — | Remember the scroll position for each history entry under this key. Without a key, nothing is kept. It needs a height. |
| `refreshing` | `boolean` | No | `false` | Set while replacing content in place to keep the scroll position until the refreshed content is back. It has an effect only with height and a scrollKey. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `header` | — | Provide custom header content. |
| `actions` | — | Provide custom actions content. |
| `default` | — | Main content supplied by the caller. |
| `footer` | — | Content below the main body. |

## J3Splitter

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `number` | No | `42` | Parent value for modelValue. |
| `min` | `number` | No | `15` | Lower bound of the control. |
| `max` | `number` | No | `85` | Upper bound of the control. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `stack` | `boolean` | No | `false` | Stack content on narrow screens. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `first` | — | Provide custom first content. |
| `second` | — | Provide custom second content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` | Write the new value to modelValue. |

## J3ScrollArea

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `horizontal` | `boolean` | No | `false` | Scroll along the horizontal axis. |
| `both` | `boolean` | No | `false` | Allow scrolling on both axes. |
| `restore` | `boolean` | No | `true` | Set it to false to stop keeping the scroll position. It has an effect only with a scrollKey. |
| `scrollKey` | `string` | No | — | Remember the scroll position for each history entry under this key. Without a key, nothing is kept. |
| `refreshing` | `boolean` | No | `false` | Set while replacing content in place to keep the scroll position until the refreshed content is back. It has an effect only with a scrollKey and restore. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `measure` | — | `void` | Recalculate the scroll range after layout changes. |
| `toTop` | `behavior?: "instant" \| "smooth"` | `void` | Return to the start of the scroll area. |

## J3Stack

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `gap` | `number` | No | — | Space between adjacent children in pixels. |
| `align` | `"start" \| "center" \| "end" \| "stretch" \| "baseline"` | No | — | Alignment across the short axis. |
| `justify` | `"start" \| "center" \| "end" \| "space-between" \| "space-around" \| "space-evenly"` | No | — | Alignment along the main axis. |
| `padding` | `number` | No | — | Inner spacing in pixels. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3Cluster

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `gap` | `number` | No | — | Space between adjacent children in pixels. |
| `align` | `"start" \| "center" \| "end" \| "stretch" \| "baseline"` | No | — | Alignment across the short axis. |
| `justify` | `"start" \| "center" \| "end" \| "space-between" \| "space-around" \| "space-evenly"` | No | — | Alignment along the main axis. |
| `padding` | `number` | No | — | Inner spacing in pixels. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `wrap` | `boolean` | No | `true` | Wrap items onto additional rows when width runs out. On by default; set false to keep one row (flex-wrap: nowrap). |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3Grid

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `gap` | `number` | No | — | Space between adjacent children in pixels. |
| `align` | `"start" \| "center" \| "end" \| "stretch" \| "baseline"` | No | — | Alignment across the short axis. |
| `justify` | `"start" \| "center" \| "end" \| "space-between" \| "space-around" \| "space-evenly"` | No | — | Alignment along the main axis. |
| `padding` | `number` | No | — | Inner spacing in pixels. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `columns` | `number \| string` | No | `2` | Column definitions or number of tracks. |
| `min` | `number` | No | — | Smallest column width in pixels. The grid then fits as many equal columns as it can. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3Card

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `description` | `string` | No | — | Explanation below the heading. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `compact` | `boolean` | No | `false` | Use smaller internal spacing. |
| `href` | `string` | No | — | Destination opened on activation. A refused address, such as javascript:, leaves a plain card without a link. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `header` | — | Provide custom header content. |
| `actions` | — | Provide custom actions content. |
| `default` | — | Main content supplied by the caller. |
| `footer` | — | Content below the main body. |

## J3Text

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string \| number` | No | — | Text to display. |
| `kind` | `"span" \| "h1" \| "h2" \| "h3" \| "h4" \| "p" \| "strong" \| "small" \| "code" \| "pre" \| "em"` | No | `"span"` | Select the presentation for this content. |
| `tone` | `"normal" \| "bright" \| "violet" \| "ok" \| "warn" \| "danger" \| "info" \| "quiet" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | `"normal"` | Choose violet or bright for emphasis, or use a semantic status tone. |
| `truncate` | `boolean` | No | `false` | Shorten long text to one line. |
| `lang` | `string` | No | — | Language of the supplied content. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3Prose

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `markdown` | `string` | No | — | Markdown text to render. Left unset, the default slot is shown. |
| `copyable` | `boolean` | No | `true` | Set false to disable copying inline values. |
| `compact` | `boolean` | No | `false` | Use smaller internal spacing. |
| `as` | `"article" \| "section" \| "div" \| "aside" \| "main"` | No | `"article"` | HTML element used for the outer container. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3Kbd

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `variant` | `"quiet" \| "lit"` | No | `"quiet"` | The default and quiet keys have black faces. Set lit to opt into the backlit treatment. |
| `pressed` | `boolean` | No | `false` | Show the key held down, with a lit legend. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3Match

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string \| number` | Yes | — | Text to display. |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3RelativeTime

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `time` | `string \| number \| Date` | Yes | — | The moment to show, as a date, a timestamp or a date string. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3Icon

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | Yes | — | Movement symbols include incoming, outgoing, credit, refund and transfer. |
| `size` | `number` | No | — | Size variant or display dimension. |
| `brand` | `boolean` | No | `false` | Draw a brand mark in its own colours. Without it, most marks take the text colour. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3PlatformMark

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `platform` | `string` | No | — | Platform key of a built-in or registered mark. It takes priority over name. |
| `name` | `string` | No | — | Alternate registry key when platform is omitted. |
| `size` | `number` | No | `16` | Size variant or display dimension. |
| `brand` | `boolean` | No | `true` | Use the real brand colours. Set false for one theme colour. Black-and-white marks stay white. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3Button

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"secondary"` | Choose primary, secondary, tertiary or danger. Reserve primary for the main action. |
| `type` | `"button" \| "submit" \| "reset"` | No | `"button"` | Use submit inside a form. Reset restores native form defaults. |
| `disabled` | `boolean` | No | `false` | Remove the action from the tab order. Explain the prerequisite nearby. |
| `loading` | `boolean` | No | `false` | Keep the label width, set aria-busy and suppress clicks. |
| `icon` | `string` | No | — | Place a named icon before the label. The #icon slot takes priority. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Name the action with a verb. |
| `icon` | — | Place a named icon before the label. The #icon slot takes priority. |
| `mark` | — | Place a registered J3PlatformMark before the label. Keep the normal button colours. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3IconButton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | Yes | — | Visible or accessible name of the control. |
| `icon` | `string` | No | — | Registered icon name. |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"tertiary"` | Choose a visual treatment. |
| `type` | `"button" \| "submit" \| "reset"` | No | `"button"` | Use submit or reset inside a form. The default is button. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `icon` | — | Draw your own symbol. It replaces the icon prop. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3SplitButton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `options` | `readonly J3SplitButtonOption[]` | No | — | Selectable choices in display order. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `icon` | `string` | No | — | Name of the primary symbol. |
| `iconOnly` | `boolean` | No | `false` | Show only the primary icon. Keep label for assistive technology. |
| `variant` | `"primary" \| "outline" \| "danger"` | No | `"primary"` | Choose primary, outline or danger. |
| `open` | `boolean` | No | — | Parent value for open. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `icon` | — | Draw your own symbol in the main half. It replaces the icon prop. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |
| `select` | `option: J3SplitButtonOption` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

## J3ToggleButton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `boolean` | No | `false` | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `icon` | `string` | No | — | Registered icon name. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | — | Choose a visual treatment. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` | Write the new value to modelValue. |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

## J3ButtonGroup

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3CopyButton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Clipboard payload for a standalone button. |
| `value` | `string \| number` | No | — | Display this value and copy it from the trailing icon. |
| `label` | `string` | No | `"Copy"` | Visible or accessible name of the control. |
| `showLabel` | `boolean` | No | `false` | Keep the label visible while the icon shows the result. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `state` | `"copied" \| "error"` | No | — | Show the copied or error result without writing to the clipboard. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `copy` | `value: string` | Emits the copied value. |
| `error` | `error: unknown` | Emits the error returned by the operation. |

## J3Link

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `href` | `string` | No | — | Destination opened on activation. |
| `to` | `J3RouteLocation` | No | — | Destination of the action. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `variant` | `"default" \| "navigation"` | No | `"default"` | Visual role: default underlined prose link, or navigation link in rose without an underline. |
| `external` | `boolean` | No | `false` | Open the destination in a new tab. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

## J3TextField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Each edit emits update:modelValue with the new string. Use .trim to strip outer spaces. |
| `label` | `string` | No | — | Identifies the input even when it has a value. |
| `type` | `"text" \| "email" \| "url" \| "tel" \| "password" \| "search"` | No | `"text"` | Kind of text to enter. Phones choose their keyboard from it. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `readonly` | `boolean` | No | `false` | Allow focus and copying, with no edits. |
| `disabled` | `boolean` | No | `false` | Skip the field while the action is unavailable. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `clearable` | `boolean` | No | `false` | Offer a clear action when the value can change. |
| `loading` | `boolean` | No | `false` | Show a small arc while checking the input. |
| `error` | `string` | No | — | Attach an explanation with aria-describedby and set aria-invalid. |
| `modelModifiers` | `{ trim?: boolean; lazy?: boolean }` | No | — | Use .trim to send the value without outer spaces, or .lazy to send it on change instead of on each edit. |
| `autocomplete` | `string` | No | — | Autofill hint for the browser, such as username or off. |
| `name` | `string` | No | — | Name the value submits under in a form. |
| `inputmode` | `"none" \| "text" \| "decimal" \| "numeric" \| "tel" \| "search" \| "email" \| "url"` | No | — | Keyboard a phone shows when type does not choose the right one. |
| `selectable` | `boolean \| "all"` | No | — | Controls the label. Input values stay selectable. |

| Slot | Props | Description |
| --- | --- | --- |
| `prefix` | — | Add a unit or icon outside the editable value. |
| `suffix` | — | Add a unit or icon outside the editable value. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3Textarea

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `rows` | `number` | No | `3` | Rows of content to show. |
| `maxLength` | `number` | No | — | Maximum length of the entered text. |
| `lang` | `string` | No | — | Language of the supplied content. |
| `modelModifiers` | `{ trim?: boolean; lazy?: boolean }` | No | — | Use .trim to send the value without outer spaces, or .lazy to send it on change instead of on each edit. |
| `autocomplete` | `string` | No | — | Autofill hint for the browser, such as username or off. |
| `name` | `string` | No | — | Name the value submits under in a form. |
| `inputmode` | `"none" \| "text" \| "decimal" \| "numeric" \| "tel" \| "search" \| "email" \| "url"` | No | — | Keyboard a phone shows when the default one does not fit. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `submit` | `value: string` | Fires when the user requests submit. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3NumberField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `number` | No | — | The number. Left unset, the field shows the minimum. Only a number in range and on a step is emitted. |
| `label` | `string` | No | — | Names the input and the increase and decrease buttons. |
| `min` | `number` | Yes | — | Set inclusive bounds. The last reachable step can fall below max. |
| `max` | `number` | Yes | — | Set inclusive bounds. The last reachable step can fall below max. |
| `step` | `number` | No | `1` | Increment between allowed values, counted from min. It must be above 0. |
| `readonly` | `boolean` | No | `false` | Allow copying and focus. Block edits and both buttons. |
| `disabled` | `boolean` | No | `false` | Skip the whole control in the tab order. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Controls the label. Input values stay selectable. |

| Slot | Props | Description |
| --- | --- | --- |
| `prefix` | — | Keep units outside the numeric value. |
| `suffix` | — | Keep units outside the numeric value. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` | Write the new value to modelValue. |
| `validity` | `valid: boolean` | Emits the validation result. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |
| `increment` | — | `void` | Move one step within bounds. |
| `decrement` | — | `void` | Move one step within bounds. |

## J3SearchField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `count` | `number` | No | — | Number of associated items. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `search` | `value: string` | Fires when the user requests search. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3TagInput

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `readonly string[]` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `suggestions` | `readonly string[]` | No | — | Optional list of strings. Type to filter or press Down to browse suggestions. Enter picks the current item. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `name` | `string` | No | — | Name that each tag submits under in a form. |
| `autocomplete` | `string` | No | — | Autofill hint for the browser, such as username or off. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `tags: string[]` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3InlineEdit

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `origin` | `string` | No | — | Where the value comes from. It shows as a chip beside the value, with the full text in a tooltip. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `maxLength` | `number` | No | — | Maximum length of the entered text. |
| `lang` | `string` | No | — | Language of the supplied content. |
| `error` | `string` | No | — | Display the supplied error message. |
| `editing` | `boolean` | No | — | Control edit mode from the parent. Left unset, the component keeps its own state. |
| `name` | `string` | No | — | Name of the text field while it is being edited. At rest there is no field, so a form sends nothing for it. |
| `autocomplete` | `string` | No | — | Autofill hint for the browser, such as username or off. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `update:editing` | `editing: boolean` | Write the new value to editing. |
| `save` | `value: string` | Fires when the user requests save. |
| `cancel` | — | Fires when the user requests cancel. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3Checkbox

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `boolean` | No | `false` | Parent value for modelValue. |
| `indeterminate` | `boolean` | No | `false` | Show a partial selection or unknown progress. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` | Write the new value to modelValue. |

## J3RadioGroup

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `items` | `readonly J3ChoiceItem[]` | No | — | Ordered entries to display. |
| `options` | `readonly J3ChoiceItem[]` | No | — | Selectable choices in display order. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `legend` | `string` | No | — | Visible name of the group. It takes the place of label. Inside a J3Field, the field's label is shown instead. |
| `hint` | `string` | No | — | One line of guidance below the options. Error replaces it. |
| `error` | `string` | No | — | Display the supplied error message. |
| `orientation` | `"vertical" \| "horizontal"` | No | `"vertical"` | Vertical by default. Choose horizontal for a few short options. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3ChoiceItem; active: boolean }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3ChoiceItem` | Emits the chosen entry. |

## J3Switch

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `boolean` | No | `false` | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` | Write the new value to modelValue. |

## J3Segmented

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3SegmentedItem[]` | No | — | Ordered entries to display. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |

## J3Select

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `options` | `readonly J3SelectItem[]` | No | — | Selectable choices in display order. |
| `modelValue` | `string \| number \| object` | No | — | Parent value for modelValue. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `error` | `string` | No | — | Display the supplied error message. |
| `searchable` | `boolean` | No | `false` | Allow filtering the available choices. |
| `icon` | `string` | No | — | Registered icon name. |
| `variant` | `string` | No | — | Choose a visual treatment. |
| `open` | `boolean` | No | — | Parent value for open. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `trigger` | `scope: { open: boolean; toggle: () => void }` | Provide custom trigger content. |
| `option` | `scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string \| number) => VNodeChild }` | Provide custom option content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number \| object` | Write the new value to modelValue. |
| `select` | `option: J3SelectItem` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

## J3Multiselect

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `options` | `readonly J3SelectItem[]` | No | — | Selectable choices in display order. |
| `modelValue` | `readonly J3SelectValue[]` | No | — | Parent value for modelValue. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `error` | `string` | No | — | Display the supplied error message. |
| `searchable` | `boolean` | No | `false` | Allow filtering the available choices. |
| `icon` | `string` | No | — | Registered icon name. |
| `variant` | `string` | No | — | Choose a visual treatment. |
| `open` | `boolean` | No | — | Parent value for open. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `trigger` | `scope: { open: boolean; toggle: () => void }` | Provide custom trigger content. |
| `option` | `scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string \| number) => VNodeChild }` | Provide custom option content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: J3SelectValue[]` | Write the new value to modelValue. |
| `select` | `option: J3SelectItem` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

## J3DatePicker

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| J3DateRangeValue` | No | — | Parent value for modelValue. |
| `range` | `boolean` | No | `false` | Enables single-field date range selection with a { start, end } model. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `min` | `string` | No | — | Lower bound of the control. |
| `max` | `string` | No | — | Upper bound of the control. |
| `disabledDates` | `readonly string[] \| ((iso: string) => boolean)` | No | — | ISO date list or predicate returning true for unavailable days when range is set. |
| `maxSpan` | `number` | No | — | Maximum inclusive span length in days when range is set. |
| `presets` | `readonly J3DateRangePreset[] \| false` | No | — | Optional quick picks shown when range is set and a non-empty list is passed; hidden when omitted, empty, or false. |
| `startName` | `string` | No | — | Form field name for the submitted ISO start date when range is set (defaults to <name>-start when name is set). |
| `endName` | `string` | No | — | Form field name for the submitted ISO end date when range is set (defaults to <name>-end when name is set). |
| `time` | `string` | No | — | Optional v-model:time in HH:mm opens a companion J3TimePicker. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| J3DateRangeValue` | Write the new value to modelValue. |
| `update:time` | `value: string` | Write the new value to time. |
| `validity` | `valid: boolean` | Emits the validation result. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3MonthPicker

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `J3MonthPickerValue` | No | — | Parent value for modelValue. |
| `mode` | `"multiple" \| "single" \| "span"` | No | `"multiple"` | Selection mode: multiple (default, sorted YYYY-MM array), single (YYYY-MM string), or span ({ start, end }). |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `min` | `string` | No | — | Lower bound of the control. |
| `max` | `string` | No | — | Upper bound of the control. |
| `disabledMonths` | `readonly string[] \| ((month: string) => boolean)` | No | — | YYYY-MM list or predicate returning true for unavailable months. |
| `presets` | `readonly J3MonthPreset[] \| false` | No | — | Quick picks above the month grid. Defaults to This month, Last 3 months, This quarter and This year (or This month in single mode); pass false or [] to hide. |
| `startName` | `string` | No | — | Form field name for the submitted start month in span mode (defaults to <name>-start when name is set). |
| `endName` | `string` | No | — | Form field name for the submitted end month in span mode (defaults to <name>-end when name is set). |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: J3MonthPickerValue` | Write the new value to modelValue. |
| `validity` | `valid: boolean` | Emits the validation result. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3FollowUpPicker

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `J3FollowUpValue \| null` | No | — | Chosen follow-up { date, time? } or null when empty. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | `"Set follow-up"` | Hint shown while the input is empty. |
| `variant` | `"field" \| "button"` | No | `"field"` | Trigger presentation: field (default) or compact button. |
| `dateOnly` | `boolean` | No | `false` | Omits time selection and stores only local YYYY-MM-DD dates. |
| `now` | `Date \| string \| J3FollowUpClock` | No | — | Reference current local time (Date, ISO string or { date, time }) for quick choices, relative wording and overdue detection. |
| `timeZone` | `string` | No | — | Optional IANA time zone (such as Asia/Shanghai) for interpreting Date or instant now values. |
| `choices` | `readonly J3FollowUpChoice[]` | No | — | Custom quick choices overriding Later today, Tomorrow, This weekend and Next week. |
| `defaultTimes` | `Partial<J3FollowUpDefaultTimes>` | No | — | Overrides default HH:mm times for the built-in quick choices. |
| `defaultTime` | `string` | No | `"09:00"` | Initial HH:mm time when picking an exact date without a prior time. |
| `workingDays` | `readonly number[]` | No | — | Working weekday numbers (0 = Sunday .. 6 = Saturday); defaults to Monday through Friday. |
| `pastChoices` | `"hide" \| "disable"` | No | `"hide"` | Hide or disable quick choices that are already in the past. |
| `min` | `string` | No | — | Lower bound of the control. |
| `max` | `string` | No | — | Upper bound of the control. |
| `disabledDays` | `readonly (string \| number)[] \| ((isoDate: string) => boolean)` | No | — | Disabled ISO dates, weekday numbers (0 = Sunday .. 6 = Saturday) or predicate function. |
| `use24h` | `boolean` | No | `true` | Use 24-hour clock labels when true (default) or 12-hour AM/PM when false. |
| `minuteStep` | `number` | No | `30` | Minute interval for the exact time list (default 30). |
| `dateName` | `string` | No | — | Optional hidden form input name for the chosen ISO YYYY-MM-DD date. |
| `timeName` | `string` | No | — | Optional hidden form input name for the chosen HH:mm time. |
| `open` | `boolean` | No | — | Controlled open state of the follow-up popover. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: J3FollowUpValue \| null` | Write the new value to modelValue. |
| `update:open` | `open: boolean` | Write the new value to open. |
| `change` | `value: J3FollowUpValue \| null` | Emitted when the user picks or clears a follow-up value. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |
| `clear` | — | `void` | Clears the chosen follow-up and returns focus to the trigger. |

## J3TimePicker

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `mode` | `"time" \| "duration" \| "range"` | No | `"time"` | Select the interaction or display mode. |
| `use24h` | `boolean` | No | `true` | Show times on the 24-hour clock. Set it to false for AM and PM. |
| `minuteStep` | `number` | No | `30` | Interval between times in minutes. |
| `options` | `readonly (string \| { value?: string; label?: string })[]` | No | — | Selectable choices in display order. |
| `start` | `string` | No | `"22:00"` | Parent value for start. |
| `end` | `string` | No | `"07:00"` | Parent value for end. |
| `days` | `readonly number[]` | No | — | Chosen weekdays in range mode, from 0 for Sunday to 6 for Saturday. |
| `showDays` | `boolean` | No | `true` | Include weekday controls. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `update:start` | `value: string` | Write the new value to start. |
| `update:end` | `value: string` | Write the new value to end. |
| `update:days` | `value: number[]` | Write the new value to days. |

## J3ColorField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `colors` | `readonly string[]` | No | — | Ordered colour choices. |
| `opacity` | `boolean` | No | `false` | Keep the alpha byte even at 100%. The picker accepts six or eight hex digits. |
| `swatchesOnly` | `boolean` | No | `false` | Show only the named radio tiles for a fixed palette. |
| `names` | `Readonly<Record<string, string>>` | No | — | Map hex values to accessible colour names. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| undefined` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3Range

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `number` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `min` | `number` | No | `0` | Lower bound of the control. |
| `max` | `number` | No | `100` | Upper bound of the control. |
| `step` | `number` | No | `1` | Increment between allowed values. |
| `unit` | `string` | No | — | Unit printed beside the value. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3RangeSlider

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `readonly [number, number]` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `min` | `number` | No | `0` | Lower bound of the control. |
| `max` | `number` | No | `100` | Upper bound of the control. |
| `step` | `number` | No | `1` | Increment between allowed values. |
| `unit` | `string` | No | — | Unit printed beside the value. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: [number, number]` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | `thumb?: "min" \| "max"` | `void` | Focus the underlying control. |

## J3FileInput

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `J3FileInputFile[]` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `accept` | `string` | No | — | Allowed file extensions and MIME types. |
| `maxBytes` | `number` | No | — | Maximum file size in bytes. |
| `maxFiles` | `number` | No | — | Maximum number of files accepted. |
| `hint` | `string` | No | — | Help text below the control. |
| `dragging` | `boolean` | No | `false` | Show the active drop area. |
| `multiple` | `boolean` | No | `false` | Allow more than one selection. |
| `progress` | `readonly number[]` | No | — | Upload progress of each file in percent, in the order of the files. |
| `compact` | `boolean` | No | `false` | Show one Choose file button with the file name beside it, without the drop area and the file list. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `files: J3FileInputFile[]` | Write the new value to modelValue. |
| `reject` | `file: File` | Emits each file that was refused. |
| `remove` | `file: J3FileInputFile` | Fires when the user requests remove. |

## J3Field

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | Yes | — | Visible or accessible name of the control. |
| `hint` | `string` | No | — | Help text below the control. |
| `error` | `string` | No | — | Display the supplied error message. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `count` | `number` | No | — | Current length of the value. It shows beside the label as count / max when max is set. |
| `max` | `number` | No | — | Highest allowed length. It turns the counter on, and the counter turns red above it. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | `scope: { id: string; labelId: string; describedBy: string \| undefined; invalid: boolean; required: boolean; disabled: boolean }` | Main content supplied by the caller. |

## J3Fieldset

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `legend` | `string` | Yes | — | Text that names the group of fields. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3Wizard

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `steps` | `readonly J3WizardStep[]` | Yes | — | Ordered stages of the workflow. |
| `modelValue` | `number` | No | `0` | Parent value for modelValue. |
| `disabled` | `boolean` | No | `false` | Block the Next and Finish button. Back still works. |
| `busy` | `boolean` | No | `false` | Show progress and ignore repeated actions. |
| `backLabel` | `string` | No | `"Back"` | Text of the Back button. |
| `nextLabel` | `string` | No | `"Next"` | Text of the Next button. |
| `finishLabel` | `string` | No | `"Finish"` | Text of the forward button on the last step. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | `scope: { index: number; step: J3WizardStep \| undefined }` | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `index: number` | Write the new value to modelValue. |
| `finish` | — | Fires when the user requests finish. |

## J3AppBar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `brand` | `string` | No | — | Workspace or app name at the start of the bar. The #brand slot replaces it. |
| `bottomTabs` | `boolean` | No | `false` | Place slotted tabs above the bottom safe area on phones. |
| `version` | `string` | No | — | Older way to pass an app version. Only its app part is added after the theme version. Use appVersion instead. |
| `appVersion` | `string` | No | — | The app version keeps its own version numbers. Outer spaces are trimmed and a blank version adds no suffix. |
| `stamp` | `boolean` | No | `true` | Shows the version stamp. Set it to false to leave out the stamp, its tooltip and its More menu, for example when the page shows the version itself. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `brand` | — | Replace the brand name with your own content. |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |
| `place` | — | Provide custom place content. |
| `tabs` | — | Destinations shown in the tab strip. |
| `agents` | — | Provide custom agents content. |
| `route` | — | Place for an inline J3RouteProgress. It draws a 2 px line right under the bar, takes no clicks and is no row for other content. |

## J3WorkspaceSwitcher

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3WorkspaceSwitcherItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `option` | `scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string \| number) => VNodeChild }` | Provide custom option content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3SelectItem` | Emits the chosen entry. |

## J3SidebarNav

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `J3SidebarNavItem[]` | No | — | Flat list of links or buttons. A disabled entry cannot navigate. |
| `groups` | `J3SidebarNavGroup[]` | No | — | Sections with id, label, optional icon, open, count and nested items. A caption row has only caption. Groups replace items. |
| `label` | `string` | No | `"Pages"` | Visible or accessible name of the control. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `scrollKey` | `string` | No | — | Remember the scroll position for each history entry under this key. Without a key, nothing is kept. |
| `refreshing` | `boolean` | No | `false` | Set while replacing items or groups in place to keep the scroll position until the refreshed content is back. It has an effect only with a scrollKey. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3SidebarNavItem }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3SidebarNavItem` | Returns the original item after updating the model. Modified link clicks stay native. |

## J3NavRail

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `J3NavRailItem[]` | No | — | Primary destinations shown in the vertical rail or horizontal phone strip. Each item can carry failed, needsYou/badge, or working marks (most urgent wins) and locked to stay fixed. |
| `utilityItems` | `J3NavRailItem[]` | No | — | Secondary utility destinations pinned at the bottom of the rail or trailing in the phone strip. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `label` | `string` | No | `"Workspace navigation"` | Visible or accessible name of the control. |
| `mode` | `"auto" \| "wide" \| "tablet" \| "fold" \| "bottom"` | No | `"auto"` | Layout mode: auto switches wide (>= 1280), tablet (>= 900), fold (>= 600), and bottom (< 600). |
| `searchShortcut` | `string` | No | — | Optional shortcut text (such as Ctrl+K) that shows a top Search button in rail modes; closed phones keep search in the page header. |
| `searchLabel` | `string` | No | `"Search"` | Label for the top Search button in vertical rail modes. |
| `reorderable` | `boolean` | No | `false` | Enable Button order sheet/dialog (drag with live preview, Pin/Up/Down, Reset), vertical rail direct drag, right-click menu, and Alt+Arrow keys. |
| `order` | `(string \| number)[]` | No | — | Controlled order of primary item ids for the vertical rail (v-model:order). |
| `bottomOrder` | `(string \| number)[]` | No | — | Controlled order of primary item ids for the closed-phone bottom bar (v-model:bottomOrder). |
| `reorderOpen` | `boolean` | No | `false` | Controls the built-in Button order sheet/dialog (v-model:reorderOpen). |
| `reorderLabel` | `string` | No | `"Button order"` | Heading for the Button order sheet/dialog. |
| `storage` | `J3StorageInput` | No | — | Optional app-supplied storage (or lazy getter) to remember item order per device, stored separately for rail and bottom scopes. |
| `storageKey` | `string` | No | `"j3-nav-rail-order"` | Storage key prefix used when saving item order. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3NavRailItem; active: boolean; mode: "wide" \| "tablet" \| "fold" \| "bottom" }` | Replace the icon and word inside a destination button. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3NavRailItem` | Emits the chosen entry. |
| `search` | — | — |
| `update:order` | `order: (string \| number)[]` | — |
| `update:bottomOrder` | `order: (string \| number)[]` | — |
| `update:reorderOpen` | `open: boolean` | — |
| `reorder` | `order: (string \| number)[], scope: "rail" \| "bottom"` | — |
| `reorder-error` | `error: unknown, scope: "rail" \| "bottom"` | — |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `openReorder` | — | `void` | Open the Button order sheet/dialog. |
| `closeReorder` | — | `void` | Close the Button order sheet/dialog. |
| `resetOrder` | `scope?: "rail" \| "bottom"` | `void` | Reset button order to the default item sequence for the active or named scope. |

## J3SkipLink

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `href` | `string` | No | `"#main"` | Destination opened on activation. |
| `label` | `string` | No | `"Skip to content"` | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

## J3Tabs

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3TabsItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3TabsItem; active: boolean }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3TabsItem` | Emits the chosen entry. |

## J3Breadcrumbs

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3BreadcrumbItem[]` | Yes | — | Ordered entries to display. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3BreadcrumbItem }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3BreadcrumbItem` | Emits the chosen entry. |

## J3Pagination

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `number` | No | `1` | Parent value for modelValue. |
| `pages` | `number` | No | `1` | Available pages or total page count. |
| `more` | `boolean` | No | `false` | Show one Show more button instead of page numbers. On touch the button is always shown, as Load more. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `page: number` | Write the new value to modelValue. |
| `more` | — | Emits the request for the next page. |

## J3Toolbar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3ToolbarItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3ToolbarItem; active: boolean }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3ToolbarItem` | Emits the chosen entry. |

## J3Disclosure

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `variant` | `"default" \| "summary"` | No | `"default"` | Choose a visual treatment. |
| `summaryPrefix` | `string` | No | `"Included"` | Text introducing the summary. |
| `summaryItems` | `readonly string[]` | No | — | Entries included in the collapsed summary. |
| `previewCount` | `number` | No | `3` | Number of entries shown before expansion. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `summary` | — | Summary displayed before the details. |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

## J3Tree

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `items` | `readonly J3TreeItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `expanded` | `readonly (string \| number)[]` | No | — | Parent value for expanded. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3TreeItem; query: string \| undefined }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `update:expanded` | `expanded: (string \| number)[]` | Write the new value to expanded. |
| `select` | `item: J3TreeItem` | Emits the chosen entry. |

## J3Menu

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly (string \| J3MenuItem \| J3MenuDivider)[]` | Yes | — | Ordered entries to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `open` | `boolean` | No | — | Parent value for open. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"secondary"` | Choose a visual treatment. |
| `icon` | `string` | No | — | Registered icon name. |
| `searchable` | `boolean` | No | `false` | Allow filtering the available choices. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | `scope: { toggle: () => void; open: boolean; controls: string \| undefined }` | Replace the default trigger button with your own control. |
| `item` | `scope: { item: J3MenuItem; disabled: boolean }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3MenuItem` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

## J3CommandPalette

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `items` | `readonly J3CommandPaletteItem[]` | No | — | Commands with a label or title, details, group, icon, tags and an optional shortcut: a list of up to four key names, such as ["Ctrl", "C"]. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3CommandPaletteItem }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |
| `select` | `item: J3CommandPaletteItem` | Emits the chosen entry. |

## J3Badge

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string \| number` | No | — | Visible or accessible name of the control. |
| `tone` | `"quiet" \| "ok" \| "warn" \| "danger" \| "info" \| "action" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | `"quiet"` | Semantic colour treatment. |
| `variant` | `"default" \| "count"` | No | — | Choose a visual treatment. |
| `removable` | `boolean` | No | `false` | Show a remove action. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `pressed` | `boolean` | No | — | Current toggle state. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |
| `remove` | — | Fires when the user requests remove. |

## J3Chip

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string \| number` | No | — | Visible or accessible name of the control. |
| `tone` | `"quiet" \| "ok" \| "warn" \| "danger" \| "info" \| "violet" \| "bright" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | `"quiet"` | Choose violet or bright for emphasis, or use a semantic status tone. |
| `variant` | `"code" \| "version" \| "unit"` | No | — | Use unit for a non-interactive currency code beside an amount. |
| `removable` | `boolean` | No | `false` | Show a remove action. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `pressed` | `boolean` | No | — | Current toggle state. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |
| `remove` | — | Fires when the user requests remove. |

## J3Status

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "merged" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "needs-you" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | — | Current interaction or workflow state. |
| `tone` | `"ok" \| "warn" \| "danger" \| "info" \| "violet" \| "quiet" \| "bright" \| "working" \| "attention" \| "review" \| "merged" \| "queued"` | No | — | Choose violet or bright for emphasis, or use a semantic status tone. |
| `live` | `boolean` | No | `false` | Pulse the single status symbol. |
| `boxed` | `boolean` | No | `false` | Use a framed status treatment. |
| `variant` | `"plain" \| "tinted" \| "boxed" \| "solid"` | No | `"tinted"` | Choose tinted, plain, boxed or solid. |
| `size` | `"sm"` | No | — | Use sm in dense tables. |
| `count` | `number` | No | — | Use a number to add a bold count. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `glyph` | — | Provide custom glyph content. |

## J3Avatar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | No | — | Name of the displayed item. |
| `src` | `string` | No | — | Local or application-supplied media source. |
| `size` | `number` | No | `28` | Size variant or display dimension. |
| `presence` | `"online" \| "away" \| "busy" \| "offline"` | No | — | Availability of the person. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3Stat

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `value` | `string \| number` | No | — | Current value to display. |
| `detail` | `string` | No | — | Secondary text for this record. |
| `change` | `string` | No | — | — |
| `changeTone` | `"gain" \| "loss" \| "neutral"` | No | — | — |
| `comparison` | `string` | No | — | — |
| `animate` | `boolean` | No | `false` | — |
| `tone` | `"normal" \| "heading" \| "ok" \| "warn" \| "danger" \| "info" \| "quiet" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | — | Semantic colour treatment. |
| `status` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | — | Use ok, warn, fail or working for a leading glyph and matching label and value. |
| `currency` | `string` | No | — | Format a numeric value as a neutral currency amount. |
| `moneyKind` | `"in" \| "out" \| "neutral" \| "balance" \| "total" \| "own" \| "bill" \| "credit" \| "fee" \| "charge" \| "loan" \| "refund"` | No | — | Use in or out to mark a movement. |
| `framed` | `boolean` | No | `false` | Opt into a standalone frame. Nested cards supply their own. |
| `error` | `string` | No | — | Display the supplied error message. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `footer` | — | Content below the main body. |

## J3StatList

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3StatListItem[]` | No | — | Ordered entries to display. |
| `title` | `string` | No | — | Heading for the content. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3List

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly unknown[]` | No | — | Ordered entries to display. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `sortable` | `boolean` | No | `false` | Show reorder handles. Drag or use the arrow keys to move a row. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selected` | `readonly (string \| number)[]` | No | — | Current selection. |
| `itemKey` | `(item: unknown, index: number) => string \| number` | No | — | — |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `item` | `scope: { item: unknown; index: number }` | Provide custom item content. |
| `empty` | — | Message shown when there are no records. |
| `selectionActions` | `scope: { selected: readonly (string \| number)[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: unknown` | Emits the chosen entry. |
| `update:items` | `items: unknown[]` | Write the new value to items. |
| `update:selected` | `selected: (string \| number)[]` | Write the new value to selected. |
| `reorder` | `payload: { from: number; to: number; items: unknown[] }` | Emits the original index, target index and ordered items. |

## J3ListRow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `meta` | `string` | No | — | Supporting information for the entry. |
| `value` | `string \| number` | No | — | Current value to display. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "warn" \| "fail" \| "down" \| "info"` | No | — | Current interaction or workflow state. |
| `detail` | `string` | No | — | Secondary text for this record. |
| `time` | `string` | No | — | Short time displayed with the entry. |
| `count` | `number` | No | — | Number of associated items. |
| `unread` | `boolean` | No | `false` | First unread entry or unread state. |
| `active` | `boolean` | No | `false` | Current item or active state. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `interactive` | `boolean` | No | `false` | Enable selection and keyboard interaction. |
| `href` | `string` | No | — | Make the row a link. Nested controls remain separate. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `leading` | — | Provide custom leading content. |
| `default` | — | Main content supplied by the caller. |
| `meta` | — | Supporting information for the entry. |
| `trailing` | — | Provide custom trailing content. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | — | Fires when an interactive, linked or @activate row is pressed. Listening to select alone does not make the row pressable. A disabled row does not fire. |
| `activate` | `event: MouseEvent` | Fires with the click event when the row is pressed, just before select. |

## J3ActivityRow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `meta` | `string` | No | — | Supporting information for the entry. |
| `value` | `string \| number` | No | — | Current value to display. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "warn" \| "fail" \| "down" \| "info"` | No | — | Current interaction or workflow state. |
| `detail` | `string` | No | — | Secondary text for this record. |
| `time` | `string` | No | — | Short time displayed with the entry. |
| `count` | `number` | No | — | Number of associated items. |
| `unread` | `boolean` | No | `false` | First unread entry or unread state. |
| `active` | `boolean` | No | `false` | Current item or active state. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `interactive` | `boolean` | No | `false` | Enable selection and keyboard interaction. |
| `href` | `string` | No | — | Make the row a link. Nested controls remain separate. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `leading` | — | Provide custom leading content. |
| `default` | — | Main content supplied by the caller. |
| `meta` | — | Supporting information for the entry. |
| `trailing` | — | Provide custom trailing content. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | — | Fires when an interactive, linked or @activate row is pressed. Listening to select alone does not make the row pressable. A disabled row does not fire. |
| `activate` | `event: MouseEvent` | Fires with the click event when the row is pressed, just before select. |

## J3VirtualList

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly unknown[]` | Yes | — | Ordered entries to display. |
| `itemHeight` | `number` | No | `26` | Height of each virtual row in pixels. |
| `overscan` | `number` | No | `4` | Extra rows to mount outside the viewport. |
| `height` | `number` | No | — | Height of the visible area in pixels. |
| `label` | `string` | No | `"Rows"` | Visible or accessible name of the control. |
| `itemKey` | `(item: unknown, index: number) => string \| number` | No | — | Return a unique key for each item, so a row keeps its state when the list changes. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selected` | `readonly (string \| number)[]` | No | — | Current selection. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: unknown; index: number }` | Provide custom item content. |
| `empty` | — | Message shown when there are no records. |
| `selectionActions` | `scope: { selected: readonly (string \| number)[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `range` | `range: { start: number; end: number }` | Emits the range of visible rows. |
| `update:selected` | `selected: (string \| number)[]` | Write the new value to selected. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `measure` | — | `void` | Measure the list again after its size changes. |
| `scrollToIndex` | `index: number, align?: "start" \| "center" \| "end" \| "nearest"` | `void` | Bring the requested row into view. |

## J3DescriptionList

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3DescriptionListItem[] \| Readonly<Record<string, unknown>>` | No | — | Ordered entries to display. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `value` | `item: J3DescriptionListNormalizedItem` | Current value to display. |

## J3Timeline

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3TimelineItem[]` | No | — | Ordered entries to display. |
| `current` | `string \| number` | No | — | Identifier of the current step. |
| `day` | `boolean` | No | `false` | Draw a 24-hour lane for each item from its start and end hours. |
| `progress` | `boolean` | No | `false` | Mark items as done, current or pending. |
| `stepper` | `boolean` | No | `false` | Lay the steps out in a compact horizontal row with connecting lines. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3TimelineItem }` | Provide custom item content. |

## J3Board

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Accessible name for the task board. |
| `columns` | `readonly J3BoardColumn[]` | No | — | Ordered stages with a label, limit and task list. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `move` | `payload: J3BoardMovePayload` | Emits the task and source and destination indices. |
| `update:columns` | `columns: J3BoardColumn[]` | Write the new value to columns. |

## J3Table

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `stack` | `boolean` | No | `false` | Show column labels beside the values of each record on phones. |
| `columns` | `readonly J3TableColumn[]` | No | — | Use key and label for each column. Set numeric for amounts, width for a fixed track or fill on one text column. |
| `columnSet` | `readonly J3TableRow[]` | No | — | Pass the full set of rows to share widths across alternate views. |
| `rows` | `readonly J3TableRow[]` | No | — | Rows of content to show. |
| `rowKey` | `string` | No | `"id"` | Property that uniquely identifies each row. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `showNumbers` | `boolean` | No | `false` | Show row numbers. |
| `selected` | `readonly J3TableRowKey[]` | No | — | Current selection. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `header` | `scope: { column: J3TableColumn }` | Provide custom header content. |
| `filters` | — | Extra header rows below the column names. |
| `cell` | `scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number }` | Provide custom cell content. |
| `row` | `scope: { row: J3TableRow; index: number }` | Provide custom row content. |
| `empty` | — | Message shown when there are no records. |
| `selectionActions` | `scope: { selected: readonly J3TableRowKey[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |
| `update:selected` | `selected: J3TableRowKey[]` | Write the new value to selected. |

## J3DataTable

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `stack` | `boolean` | No | `false` | Switch to labelled records on phones and retain sorting and filters. |
| `columns` | `readonly J3TableColumn[]` | No | — | Use key and label for each column. Set numeric for amounts, width for a fixed track or fill on one text column. |
| `columnSet` | `readonly J3TableRow[]` | No | — | Pass the full set of rows to share widths across alternate views. |
| `rows` | `readonly J3TableRow[]` | No | — | Rows of content to show. |
| `rowKey` | `string` | No | — | Property that uniquely identifies each row. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `showNumbers` | `boolean` | No | `false` | Show row numbers. |
| `showNumbersToggle` | `boolean` | No | `true` | Show the toolbar switch that lets readers toggle row numbers. Turn it off to set showNumbers from the application only. |
| `sort` | `J3TableSort` | No | — | Parent value for sort. |
| `selected` | `readonly J3TableRowKey[]` | No | — | Current selection. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selectRows` | `boolean` | No | `false` | Allow the user to select records. |
| `filterable` | `boolean` | No | `false` | Offer filters above the records. |
| `filters` | `Readonly<Record<string, J3ChoiceValue>>` | No | — | Available filters or current filter values. |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `pageSize` | `number` | No | — | Rows to load at a time. |
| `bulkLabel` | `string` | No | — | Label for the command applied to selected rows. |
| `virtual` | `boolean` | No | — | Render only the rows near the visible area: automatic above 200 rows, true for any count, false for never. Needs rowKey with unique IDs and plain read-only cells: no #cell slot and no stack. |
| `height` | `number` | No | — | Height of the visible area in pixels. |
| `rowHeight` | `number` | No | — | Estimated row height in pixels, used until a row is measured. |
| `overscan` | `number` | No | — | Extra rows rendered above and below the visible ones. The default is 4. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `cell` | `scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number; highlight: (value: unknown) => unknown }` | Provide custom cell content. |
| `bulk` | `scope: { selected: readonly J3TableRowKey[] }` | Provide custom bulk content. |
| `selectionActions` | `scope: { selected: readonly J3TableRowKey[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |
| `empty` | — | Message shown when there are no records. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:sort` | `sort: J3TableSort` | Write the new value to sort. |
| `update:selected` | `selected: J3TableRowKey[]` | Write the new value to selected. |
| `update:query` | `query: string` | Write the new value to query. |
| `update:filters` | `filters: Record<string, J3ChoiceValue>` | Write the new value to filters. |
| `bulk` | `selected: J3TableRowKey[]` | Emits the selected row identifiers. |
| `retry` | — | Emits the request to retry the operation. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `measure` | — | `void` | Measure the visible area and rows again after a size change. |
| `scrollToIndex` | `index: number, align?: "start" \| "center" \| "end" \| "nearest"` | `void` | Scroll to a displayed row by zero-based index, with an optional alignment. |

## J3FilterBar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `filters` | `readonly J3TabsItem[]` | No | — | Available filters or current filter values. |
| `active` | `J3ChoiceValue` | No | — | Current item or active state. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `count` | `number` | No | — | Number of associated items. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `update:active` | `value: J3ChoiceValue \| undefined` | Write the new value to active. |
| `clear` | — | Fires when the user requests clear. |

## J3Chart

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3ChartItem[]` | No | — | Ordered entries to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `type` | `"line" \| "bar" \| "area" \| "forecast" \| "sparkline" \| "scatter" \| "grouped" \| "grouped-bar" \| "donut" \| "treemap" \| "hbar" \| "gauge" \| "multi-line" \| "combo" \| "waterfall" \| "stacked" \| "histogram" \| "candlestick"` | No | `"line"` | Line and forecast cover the entire plot width from first to last point. |
| `max` | `number` | No | — | Upper bound of the control. |
| `forecastFrom` | `number` | No | — | First point drawn as a forecast. |
| `unit` | `string` | No | — | Unit printed beside the value. |
| `height` | `number` | No | — | Also sets a treemap’s height (default 160 px). Tile area follows the value. Keep room between neighbouring targets. |
| `compact` | `boolean` | No | `false` | Draw a small inline chart without the header, table toggle, frame or axis row. |
| `grouped` | `boolean` | No | `false` | Use grouped or type="grouped" with bars or values per category. |
| `series` | `readonly J3ChartSeries[]` | No | — | Give each series a readable label in column order. |
| `values` | `"all" \| "none"` | No | — | On bar and grouped bar charts, all labels every bar and none hides the labels. Omitted, charts that are not compact and have up to 24 bars are labelled unless showValues is false. |
| `showValues` | `boolean` | No | — | Label measured bars. A forecast above the current value draws a soft cap in the series colour. |
| `comparison` | `readonly J3ChartItem[]` | No | — | — |
| `axis` | `boolean` | No | `false` | Draw numeric ticks and the category axis. |
| `track` | `boolean` | No | `false` | Draw a thin row with the item’s track percentage, from 0 to 100. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `detail` | `props: J3ChartDetailSlotProps` | Replace the readout of the active point. Receives item, index and seriesIndex. Gauge charts do not use it. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3ChartItem, index: number, seriesIndex: number` | Receive the item, category index and series index. The plot is one continuous pointer target. |
| `retry` | — | Emits the request to retry the operation. |

## J3Sparkline

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3ChartItem[]` | No | — | Ordered entries to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `type` | `"line" \| "bar" \| "area"` | No | `"line"` | Choose line or bar. Use the arrows to inspect a dense series. |
| `full` | `boolean` | No | `false` | — |
| `color` | `J3ChartColorRole` | No | — | Theme colour role of the line or bars. Other CSS colours are ignored. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3ChartItem, index: number, seriesIndex: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3StackBar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3StackBarItem[]` | No | — | Ordered entries to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `max` | `number` | No | — | Upper bound of the control. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `legend` | `props: J3StackBarLegendSlotProps` | Labelled key for the displayed series. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3StackBarItem` | Emits the chosen entry. |

## J3Heatmap

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3HeatmapItem[]` | No | — | Labelled measurements in column order. |
| `columns` | `number` | No | `24` | Number of intervals across the grid. |
| `rowNames` | `readonly string[]` | No | — | Labels for successive rows. |
| `offset` | `number` | No | — | Blank cells before the first day. |
| `calendar` | `boolean` | No | `false` | Lay out dated results by weekday. |
| `masked` | `boolean` | No | `false` | Hide currency values. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3HeatmapItem, index: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3Funnel

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3FunnelItem[]` | No | — | Stages in process order, each with a label and a count. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3FunnelItem, index: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3Graph

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `nodes` | `readonly J3GraphNode[]` | No | — | Set color for an identity colour: the card keeps a quiet 1 px border and paints its role icon in that colour (lightened to 3:1 on black when weak). Pass children on a node to list its workers indented below it on one thin left line (at most fleetLimit, then +N more). |
| `links` | `readonly J3GraphLink[]` | No | — | Set id, from, to and label. From two children on, a parent automatically shares one curved trunk with a small round port at the parent edge; other links route around intervening nodes. color reaches the line, its arrow and its signal; signalColor sets the signal alone. |
| `groups` | `readonly J3GraphGroup[]` | No | — | Use { id, label, nodes } and an optional parent id for one nested level. color draws the region frame and label; a colour under 3:1 (frame) or 4.5:1 (label) on black is lightened to it. |
| `legend` | `readonly J3GraphLegendItem[]` | No | — | Use { color, label } for a 12 × 3 px line key. All node states appear too. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `height` | `number` | No | `400` | Height of the visible area in pixels. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `density` | `"default" \| "compact"` | No | `"default"` | Compact uses 8 px insets and a 6 px node gap. |
| `layout` | `"auto" \| "fixed" \| J3GraphLayoutFn` | No | `"auto"` | Use fixed for absolute positions or supply a function of { width, height, nodes, groups, measure }. Return { nodes, groups } with id, x, y and width, plus height for groups. measure(id) gives the rendered card height. Resizing repacks the map. |
| `highlight` | `readonly (string \| number)[]` | No | — | Pass an array of node ids to keep a chain bright. An empty array clears the highlight. |
| `controls` | `boolean \| "external"` | No | `true` | Use true for built-in controls or external for a custom toolbar. All other values disable interaction, fit and zoom. |
| `fleetLimit` | `number` | No | `3` | Maximum indented child rows shown under a node before +N more (default 3). |
| `phoneList` | `boolean` | No | — | Show the whole hierarchy as an indented list on phone widths (automatic when any node has children). |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `glyph` | `props: J3GraphSlotProps` | Provide custom glyph content. |
| `label` | `props: J3GraphSlotProps` | Visible or accessible name of the control. |
| `title` | `props: J3GraphSlotProps` | Heading for the content. |
| `state` | `props: J3GraphSlotProps` | Current interaction or workflow state. |
| `time` | `props: J3GraphSlotProps` | Short time displayed with the entry. |
| `meta` | `props: J3GraphSlotProps` | Supporting information for the entry. |
| `counts` | `props: J3GraphSlotProps` | Summary counts below the title. |
| `legend` | `props: J3GraphLegendSlotProps` | Use { color, label } for a 12 × 3 px line key. All node states appear too. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: J3GraphNodeId` | Write the new value to modelValue. |
| `select` | `node: J3GraphNode` | Emits the chosen entry. |
| `hover` | `nodeId: J3GraphNodeId \| null` | Emits the node id on hover or focus and null on leave or blur. |
| `route-failed` | `linkIds: readonly (string \| number)[]` | Reports unroutable link ids as an array, using the link index for a missing id. |
| `layout-error` | `error: unknown` | Emits the thrown error and keeps the previous placement. Use a stable layout function to avoid repacking on data updates. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `fit` | — | `void` | Centre all nodes, regions and routes up to 100%. |
| `focus` | `index: number` | `void` | Focus the underlying control. |
| `pulse` | `linkId: string \| number, options?: J3GraphPulseOptions` | `boolean` | Call pulse(linkId) once per event; pulse(linkId, { kind: 'fail' \| 'question' }) or pulse(linkId, { color }) colours that signal. Reduced motion suppresses the signal. |
| `zoomIn` | — | `void` | Zoom in around the centre. |
| `zoomOut` | — | `void` | Zoom out around the centre. |

| Exposed property | Access | Type | Description |
| --- | --- | --- | --- |
| `zoom` | `readonly property (not callable)` | `number` | Current zoom ratio. 1 means 100%. |

## J3NodeChip

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `title` | `string` | No | — | Heading for the content. |
| `role` | `string` | No | — | Role icon and fallback label shown with this item. |
| `state` | `string` | No | — | Current interaction or workflow state. |
| `time` | `string` | No | — | Short time displayed with the entry. |
| `model` | `string` | No | — | Model identifier shown in supporting text. |
| `meta` | `string` | No | — | Supporting information for the entry. |
| `counts` | `string \| number` | No | — | Summary counts below the title. |
| `context` | `string \| number` | No | — | Real context usage shown only when provided (never invented). |
| `tokens` | `string \| number` | No | — | Real token usage shown only when provided (never invented). |
| `selected` | `boolean` | No | `false` | Current selection. |
| `density` | `"default" \| "compact"` | No | `"default"` | Compact puts the title and top-right status together, then one activity line and optional real usage counts. |
| `color` | `J3GraphColorRole \| string` | No | — | Identity colour painted on the role icon while the card keeps a quiet border. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `glyph` | `props: J3NodeChipSlotProps` | Provide custom glyph content. |
| `label` | `props: J3NodeChipSlotProps` | Visible or accessible name of the control. |
| `title` | `props: J3NodeChipSlotProps` | Heading for the content. |
| `state` | `props: J3NodeChipSlotProps` | Current interaction or workflow state. |
| `time` | `props: J3NodeChipSlotProps` | Short time displayed with the entry. |
| `meta` | `props: J3NodeChipSlotProps` | Supporting information for the entry. |
| `counts` | `props: J3NodeChipSlotProps` | Summary counts below the title. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | — | Fires when the chip is pressed. |

## J3Gantt

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3GanttItem[]` | No | — | Tasks with a label, start, end and optional progress from zero to one. |
| `max` | `number` | No | — | End of the shared time scale. |
| `today` | `number` | No | — | Current position in schedule units. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3GanttItem, index: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3MilestoneTrack

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3MilestoneTrackItem[]` | No | — | Stops with a planned date, an actual date or estimate, and a delay in days. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3MilestoneTrackItem, index: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3Gauge

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` | No | — | Current value to display. |
| `max` | `number` | No | `100` | Upper bound of the control. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `caption` | `string` | No | — | Short supporting text. |
| `unit` | `string` | No | `"%"` | Unit printed beside the value. |
| `valueText` | `string` | No | — | Text shown instead of the automatic reading. |
| `forecast` | `number` | No | — | Expected future reading. |
| `marker` | `number` | No | — | Position of the reference mark. |
| `markerLabel` | `string` | No | — | Caption describing the reference mark. |
| `paceWarning` | `string` | No | — | Warning shown when usage exceeds the expected pace. |
| `tone` | `"ok" \| "warn" \| "danger"` | No | — | Optional status tone (ok, warn or danger) for the bar and reading, paired with a glyph and spoken state. |
| `items` | `readonly J3GaugeItem[]` | No | — | Ordered entries to display. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3Latency

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` | No | — | Current value to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `max` | `number` | No | `500` | Upper bound of the control. |
| `items` | `readonly J3ChartItem[]` | No | — | Ordered entries to display. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3UptimeBar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3UptimeBarItem[]` | No | — | Checks in chronological order with state, response time and label. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3UptimeBarItem, index: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3Alert

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "merged" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "needs-you" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down" \| "danger"` | No | `"info"` | Current interaction or workflow state. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when the user requests close. |
| `retry` | — | Emits the request to retry the operation. |

## J3Banner

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "merged" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "needs-you" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down" \| "danger"` | No | `"info"` | Current interaction or workflow state. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when the user requests close. |
| `retry` | — | Emits the request to retry the operation. |

## J3Toast

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "merged" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "needs-you" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down" \| "danger"` | No | `"info"` | Current interaction or workflow state. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `duration` | `number` | No | — | Duration in milliseconds. |
| `progress` | `number` | No | — | Current completion value. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when Dismiss is pressed or the duration ends. |
| `retry` | — | Emits the request to retry the operation. |

## J3Progress

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `value` | `number` | No | — | Current value to display. |
| `max` | `number` | No | `100` | Upper bound of the control. |
| `unit` | `string` | No | `"%"` | Unit printed beside the value. |
| `items` | `readonly J3ProgressItem[]` | No | — | Ordered entries to display. |
| `caption` | `string` | No | — | Short supporting text. |
| `loadingText` | `string` | No | `"Loading"` | Message announced while loading. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3ProgressItem; index: number }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | `item: J3ProgressItem` | Emits the request to retry the operation. |

## J3RouteProgress

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `state` | `"idle" \| "loading" \| "finish" \| "error"` | No | — | Current interaction or workflow state. |
| `label` | `string` | No | `"Page loading"` | Visible or accessible name of the control. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `progress` | `number` | No | — | Current completion value. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3LoadingIndicator

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | `"Loading"` | Visible or accessible name of the control. |
| `size` | `"sm" \| "md" \| "lg"` | No | `"md"` | Size variant or display dimension. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3Skeleton

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `lines` | `number` | No | `3` | Lines to display. |
| `avatar` | `boolean` | No | `false` | Profile image or avatar placeholder. |
| `label` | `string` | No | `"Loading"` | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3EmptyState

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "merged" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "needs-you" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"idle"` | Current interaction or workflow state. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when the user requests close. |
| `retry` | — | Emits the request to retry the operation. |

## J3ErrorState

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "merged" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "needs-you" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"error"` | Current interaction or workflow state. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `boundary` | `boolean` | No | `false` | Render the default slot and show the error state only after something inside it throws. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when the user requests close. |
| `retry` | — | Emits the request to retry the operation. |
| `error` | `err: unknown` | Emits the error returned by the operation. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `reset` | — | `void` | Clear the caught error and render the default slot again. |

## J3WaitState

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "merged" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "needs-you" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"queued"` | Current interaction or workflow state. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when the user requests close. |
| `retry` | — | Emits the request to retry the operation. |

## J3Dialog

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Set the same model programmatically. |
| `title` | `string` | No | — | Names the dialog through aria-labelledby. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Use 400, 560 or 720 px within the available viewport. |
| `persistent` | `boolean` | No | `false` | Keep the dialog open on Escape and on a press outside it. The Close button still works. |
| `busy` | `boolean` | No | `false` | Set it while an action runs. The person cannot close the dialog until it ends; open and close() still work. |
| `fullscreenMobile` | `boolean` | No | `false` | Use the full visible viewport on phones, including for non-form content. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Explain the effect on the current work. |
| `header-actions` | `scope: { close: () => void }` | Provide custom header actions content. |
| `footer` | `scope: { close: () => void }` | Put the safe action first and the consequential action last. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `open` | — | `void` | Set the same model programmatically. |
| `close` | — | `void` | Set the same model programmatically. |

## J3ConfirmDialog

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `confirm` | `string` | No | — | Label for the confirmation action. |
| `cancel` | `string` | No | — | Text for the cancellation action. |
| `danger` | `boolean` | No | `false` | Use the destructive action treatment. |
| `loading` | `boolean` | No | `false` | Set it while the confirmed action runs. The person cannot close, cancel or confirm the dialog again; open and close() still work. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Width or size preset. |
| `persistent` | `boolean` | No | `false` | Keep the dialog open on Escape and on a press outside it. Cancel and Close still work. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |
| `confirm` | — | Fires when the user requests confirm. |
| `cancel` | — | Fires when the user requests cancel. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `open` | — | `void` | Ask the parent to open the dialog through v-model:open. |
| `close` | — | `void` | Ask the parent to close the dialog through v-model:open. It works while loading too. |

## J3Drawer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `side` | `"right" \| "left"` | No | `"right"` | Edge the panel opens from. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Width or size preset. |
| `persistent` | `boolean` | No | `false` | Keep the drawer open on Escape, on a press outside it and on a swipe. The Close button still works. |
| `busy` | `boolean` | No | `false` | Set it while an action runs. The person cannot close the drawer until it ends; open and close() still work. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `header-actions` | `scope: { close: () => void }` | Add actions to the header, before the Close button. |
| `footer` | `scope: { close: () => void }` | Content below the main body. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `open` | — | `void` | Ask the parent to open the drawer through v-model:open. |
| `close` | — | `void` | Ask the parent to close the drawer through v-model:open. It works while busy too. |

## J3DockPanel

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | `"Details"` | Heading for the content. |
| `side` | `"right" \| "left"` | No | `"right"` | Edge the panel docks to: right (default) or left. |
| `width` | `number \| string` | No | `400` | Preferred docked width in pixels or a CSS length (capped at 540 px on the right and 320 px on the left by default). |
| `mode` | `"auto" \| "docked" \| "content-fill" \| "fullscreen"` | No | `"auto"` | Layout mode: auto switches docked (>= 1024 px), content-fill (600-1023 px right), and fullscreen (< 600 px). |
| `railOffset` | `number` | No | `0` | Inline-start offset in pixels reserved for J3NavRail in content-fill mode. |
| `persistent` | `boolean` | No | `false` | Keep the panel open on Escape. The Close or Back button still works. |
| `backLabel` | `string` | No | `"Back"` | Label on the Back button shown in content-fill and fullscreen modes. |
| `closeLabel` | `string` | No | `"Close panel"` | Accessible label for the Close icon button in docked mode. |
| `scrollKey` | `string` | No | — | Remember scroll position per history entry in the panel body. |
| `tabs` | `readonly J3TabsItem[]` | No | — | Optional section tabs rendered below the header with J3Tabs. |
| `activeTab` | `string \| number` | No | — | Current section tab value (v-model:activeTab). |
| `tabsLabel` | `string` | No | `"Panel sections"` | Accessible name for the panel tabs bar. |
| `canPrev` | `boolean` | No | `false` | Enable the Previous item button in the header pager. |
| `canNext` | `boolean` | No | `false` | Enable the Next item button in the header pager. |
| `itemIndex` | `number` | No | — | Zero-based index of the current item shown with itemTotal. |
| `itemTotal` | `number` | No | — | Total item count shown in the header pager. |
| `prevLabel` | `string` | No | `"Previous item"` | Accessible label for the Previous pager button. |
| `nextLabel` | `string` | No | `"Next item"` | Accessible label for the Next pager button. |
| `resizable` | `boolean` | No | `true` | Allow dragging or arrow-key resizing on the inner edge in docked mode (double-click or Home/Enter resets). |
| `minWidth` | `number` | No | `260` | Minimum docked width in pixels when resizing. |
| `maxWidth` | `number` | No | — | Maximum docked width in pixels when resizing. |
| `resizeLabel` | `string` | No | `"Resize side panel"` | Accessible label for the resize separator. |
| `storage` | `J3StorageInput` | No | — | Optional app-supplied storage (or lazy getter) to remember resized width per device. |
| `storageKey` | `string` | No | `"j3-dock-panel-width"` | Storage key used when saving resized width. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `title-extra` | — | Optional badge or tag beside the panel title. |
| `header-actions` | `scope: { close: () => void }` | Add actions to the header before the Close button. |
| `footer` | `scope: { close: () => void }` | Optional footer row anchored at the bottom of the panel. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |
| `update:activeTab` | `value: string \| number` | — |
| `update:width` | `width: number` | — |
| `prev` | — | — |
| `next` | — | Fires when the user requests next. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `open` | — | `void` | Ask the parent to open the panel through v-model:open. |
| `close` | — | `void` | Ask the parent to close the panel through v-model:open. |

## J3ShortcutsDialog

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `items` | `readonly J3Shortcut[]` | No | — | Ordered entries to display. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Width or size preset. |
| `persistent` | `boolean` | No | `false` | Keep the dialog open on Escape and on a press outside it. The Close button still works. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

## J3Tooltip

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Text to display. |
| `shortcut` | `string` | No | — | Key that triggers the control. It shows as a key cap after the text. |
| `open` | `boolean` | No | `false` | Keep the tooltip shown, for example to change its text to Copied. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | The control that the tooltip describes. |

## J3Popover

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `open` | `boolean` | No | — | Parent value for open. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `icon` | `string` | No | — | Registered icon name. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `trigger` | `scope: { toggle: () => void; open: boolean }` | Provide custom trigger content. |
| `default` | `scope: { close: () => void }` | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

## J3HoverCard

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `delay` | `number` | No | `300` | Delay before the detail appears, in milliseconds. |
| `width` | `number` | No | `300` | Width or size preset. |
| `maxWidth` | `number` | No | `420` | Maximum width in pixels. |
| `disabled` | `boolean` | No | `false` | Keep the card closed. |
| `open` | `boolean` | No | — | Parent value for open. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | The content that shows the card on hover, focus or tap. |
| `card` | `scope: { close: () => void }` | Provide custom card content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `show` | — | `void` | Open the detail panel. |
| `hide` | — | `void` | Close the detail panel. |

## J3Money

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `amount` | `number` | No | — | Numeric amount in major currency units. |
| `currency` | `string` | No | `"USD"` | Currency code that sets the symbol and decimal precision. |
| `locale` | `string` | No | — | Accepted for compatibility. Grouping and decimal marks stay consistent. |
| `kind` | `"in" \| "out" \| "neutral" \| "balance" \| "total" \| "own" \| "bill" \| "credit" \| "fee" \| "charge" \| "loan" \| "refund"` | No | — | Select the presentation for this content. |
| `size` | `"row" \| "list" \| "card" \| "hero"` | No | `"list"` | Choose row, list, card or hero. |
| `note` | `string` | No | — | Supporting note shown with the value. |
| `code` | `boolean` | No | `false` | Show the currency code beside the amount. |
| `masked` | `boolean` | No | — | Hide the value while preserving its width. |
| `tint` | `boolean` | No | `false` | Add side padding for a tinted table cell. |
| `disabled` | `boolean` | No | `false` | Dim the amount and stop its change flash. |
| `signed` | `boolean` | No | `false` | Compatibility flag. Movements always show a sign before the symbol. |
| `flash` | `boolean` | No | `false` | Accepted for compatibility and has no effect. Amount changes flash on their own. |
| `change` | `J3MoneyChange` | No | — | A signed change amount or percentage, displayed as unsigned figures with one arrow. |
| `sparkline` | `readonly number[]` | No | — | Ordered values for the small trend line. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3CurrencyCoin

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | No | `"USD"` | The front currency. |
| `quote` | `string` | No | — | Optional second currency behind the first. |
| `size` | `number` | No | `28` | Circle diameter in pixels. |
| `showCode` | `boolean` | No | `false` | Use the three-letter code on a single coin. Pairs prefer symbols. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3BalanceHero

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | `"Total balance"` | Visible or accessible name of the control. |
| `amount` | `number` | No | `0` | Available balance in major currency units. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `approxAmount` | `number` | No | — | Estimated value after conversion. |
| `approxCurrency` | `string` | No | — | Currency of the estimated value. |
| `change` | `J3MoneyChange` | No | — | Today’s amount and percentage change. |
| `sparkline` | `readonly number[]` | No | — | Ordered values for the small trend line. |
| `asOf` | `string` | No | — | Time of the most recent update. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `empty` | `boolean` | No | `false` | Show the “No balance yet” block instead of the amount. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `actions` | — | Actions below the balance. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |
| `privacy` | `masked: boolean` | Emits the new session masking state. |

## J3AmountField

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `number` | No | `0` | Parent value for modelValue. |
| `currency` | `string` | No | `"USD"` | Selected currency code. |
| `currencies` | `readonly string[]` | No | — | Codes available in the selector. |
| `label` | `string` | No | `"Amount"` | Visible or accessible name of the control. |
| `hint` | `string` | No | — | Help text below the control. |
| `error` | `string` | No | — | Display the supplied error message. |
| `max` | `number` | No | — | Upper limit and shortcut value. |
| `quickAmounts` | `readonly number[]` | No | — | Preset amounts in major currency units. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `pasteLocale` | `string` | No | — | BCP 47 tag of the format pasted and dropped text is written in, for example "de-DE" for 1.234,56. It has no fallback; unset, only the kit's 1,234.56 is read. Typing and display do not change. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` | Write the new value to modelValue. |
| `update:currency` | `currency: string` | Write the new value to currency. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3QuickActions

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3QuickActionItem[]` | No | — | Actions with an id, label and icon. Each can be disabled independently. |
| `stickyMobile` | `boolean` | No | `false` | Keep the row within reach at the bottom of a phone view. Sticks inside its parent, so put it last in the section that scrolls. Give the element that scrolls a bottom scroll-padding as high as the row, so keyboard focus never ends behind it. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `label` | `string` | No | `"Quick actions"` | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3QuickActionItem` | Emits the chosen action. |

## J3FxRate

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `base` | `string` | No | — | First currency in the pair. The pair shows only when base and quote are both set. |
| `quote` | `string` | No | — | Currency used to price one unit of the base. The pair shows only when base and quote are both set. |
| `rate` | `number` | No | — | Exchange rate between the selected currencies. Without it the card shows “No rate quoted”. |
| `bid` | `number` | No | — | Current price to sell the base currency. The line shows only when bid and ask are both set. |
| `ask` | `number` | No | — | Current price to buy the base currency. The line shows only when bid and ask are both set. |
| `changePct` | `number` | No | — | Percentage change since the previous reading. |
| `sparkline` | `readonly number[]` | No | — | Ordered values for the small trend line. |
| `asOf` | `string` | No | — | Time of the quote. Without it the “As of” part is left out. |
| `source` | `string` | No | — | Origin of the quote. Without it the card names no source. |
| `ageMinutes` | `number` | No | — | Age of the quote in minutes. Without it only stale marks the quote as old. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `empty` | `boolean` | No | `false` | Show the “No rate quoted” block instead of the rate. |
| `error` | `string` | No | — | Display the supplied error message. |
| `decimals` | `number` | No | `4` | Number of decimal places shown in the rate. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |

## J3FxConverter

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `amount` | `number` | No | `0` | Numeric amount in the selected currency. Without it the amount is 0 and the convert button is off. |
| `from` | `string` | No | `"USD"` | Parent value for from. |
| `to` | `string` | No | `"CNY"` | Target currency code. The default is CNY. |
| `rates` | `Readonly<Record<string, number>>` | No | — | Exchange rates indexed by currency pair, such as USD/CNY. Without them, or without the chosen pair, the rate shows “—” and the convert button is off. |
| `feePct` | `number` | No | — | Fee charged as a percentage of the source amount. Without it no fee is taken and the fee line is left out. |
| `asOf` | `string` | No | — | Time of the quote. Without it the “As of” part is left out. |
| `source` | `string` | No | — | Origin of the quote. Without it the card names no source. |
| `ageMinutes` | `number` | No | — | Age of the quote in minutes. Without it only stale marks the quote as old. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `pasteLocale` | `string` | No | — | BCP 47 tag of the format pasted and dropped text is written in, for example "de-DE" for 1.234,56. It has no fallback; unset, only the kit's 1,234.56 is read. Typing and display do not change. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `convert` | `payload: J3FxConvertPayload` | Fires when the user requests convert. |
| `update:amount` | `value: number` | Write the new value to amount. |
| `update:from` | `value: string` | Write the new value to from. |
| `update:to` | `value: string` | Write the new value to to. |
| `retry` | — | Emits the request to retry the operation. |

## J3AssetRow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | No | `"USD"` | Short identifier shown beside the value. |
| `name` | `string` | No | — | Name of the account or instrument. Without it the row shows its code. |
| `subtitle` | `string` | No | — | Supporting text beneath the title. |
| `amount` | `number` | No | `0` | Numeric amount in the selected currency. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `changePct` | `number` | No | — | Percentage change since the previous reading. |
| `sparkline` | `readonly number[]` | No | — | Ordered values for the small trend line. |
| `initials` | `string` | No | — | Short text used when the image is unavailable. |
| `interactive` | `boolean` | No | `true` | Enable selection and keyboard interaction. |
| `selected` | `boolean` | No | `false` | Current selection. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `payload: J3AssetRowSelectPayload` | Emits the chosen entry. |

## J3Watchlist

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3WatchlistItem[]` | No | — | Ordered entries to display. |
| `summary` | `readonly J3WatchlistSummaryTile[]` | No | — | Summary displayed before the details. |
| `tab` | `string` | No | `"Watchlist"` | Parent value for tab. |
| `asOf` | `string` | No | — | Time of the latest quotes. Without it the “As of” part is left out. |
| `source` | `string` | No | — | Origin or delay of the quotes. Without it the list names no source. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:tab` | `value: J3WatchlistTab` | Write the new value to tab. |
| `select` | `payload: J3AssetRowSelectPayload` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3TimeRange

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `options` | `readonly J3SegmentedItem[]` | No | — | Selectable choices in display order. |
| `label` | `string` | No | `"Time range"` | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `custom` | — | Fires when the user requests custom. |

## J3PriceChart

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading and accessible name of the chart. Without it no heading shows and the accessible name is “Price chart”. |
| `mode` | `"area" \| "candlestick"` | No | `"area"` | Use area for closing values or candlestick for open, high, low and close. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `points` | `readonly J3PriceChartPoint[]` | No | — | Time-ordered prices or OHLC records. |
| `baseline` | `number` | No | — | Reference level for gains and losses. |
| `range` | `string \| number` | No | — | Selected period for the displayed series. |
| `ranges` | `readonly J3SegmentedItem[]` | No | — | Available time windows. |
| `asOf` | `string` | No | — | Time of the latest price. Without it the “As of” part is left out. |
| `source` | `string` | No | — | Origin of the displayed data. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `height` | `number` | No | `180` | Height of the visible area in pixels. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:range` | `value: string \| number` | Write the new value to range. |
| `select` | `point: J3PriceChartSelectPayload` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3Ledger

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3LedgerEntry[]` | No | — | Movement rows and optional gap dividers (`{ kind: "gap", label?, days?, tone?: "quiet" \| "warn" }`). With `days`, defaults to "N days with no movements" (`quiet`) or "N days missing from the records" (`warn`), singular for 1 day. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `grouped` | `boolean` | No | `true` | Group related entries together. |
| `label` | `string` | No | `"Ledger movements"` | Visible or accessible name of the control. |
| `height` | `number` | No | — | Height of the visible area in pixels. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `row: J3LedgerItem` | Emits the chosen entry. |
| `evidence` | `row: J3LedgerItem` | With a listener, a plain click on a row's evidence fires this and stays on the page (a link when evidenceHref is an allowed address, else a button); without one, an allowed evidenceHref is an ordinary link and any other evidence is plain text. |
| `retry` | — | Emits the request to retry the operation. |

## J3Reconcile

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `left` | `J3ReconcileRecord \| null` | No | — | Source record to reconcile. |
| `right` | `J3ReconcileRecord \| null` | No | — | Counterpart record to reconcile. |
| `state` | `"matched" \| "partial" \| "awaiting" \| "unmatched"` | No | — | Match status of the two records. Without it the pair reads as Unmatched, without a note. |
| `note` | `string` | No | — | Supporting note shown with the value. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `confirm` | — | Fires when the user requests confirm. |
| `unlink` | — | Fires when the user requests unlink. |
| `resolve` | — | Fires when the user requests resolve. |
| `retry` | — | Emits the request to retry the operation. |

## J3AllocationSplit

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | `"Allocation"` | Heading for the content. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `items` | `readonly J3AllocationSplitItem[]` | No | — | Ordered entries to display. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3AllocationSplitItem` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3CashFlow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | `"Cash flow"` | Heading for the content. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `periods` | `readonly J3CashFlowPeriod[]` | No | — | Time intervals and their amounts. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `period: J3CashFlowPeriod` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## J3Budget

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | `"Budget"` | Name of the budget. Without it the card is named “Budget”. |
| `spent` | `number` | No | `0` | Amount already used. |
| `limit` | `number` | No | — | Maximum allowed amount. Without it the card shows “No budget cap set”. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `variant` | `"bar" \| "ring" \| "both"` | No | `"both"` | Choose a visual treatment. |
| `period` | `string` | No | — | Reporting interval. Without it the line under the name is left out. |
| `pacePct` | `number` | No | — | Expected usage by this point in the period. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3PnLCalendar

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `month` | `string` | No | — | Month shown in the calendar. Without it no month shows and a day has only its number. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `days` | `readonly J3PnLDay[]` | No | — | Days included in the view. |
| `startOffset` | `number` | No | `0` | Number of empty cells before the first day. Without it day 1 sits under Sunday. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `day: J3PnLDay` | Emits the chosen entry. |

## J3FileBrowser

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3TreeItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `expanded` | `readonly (string \| number)[]` | No | — | Parent value for expanded. |
| `places` | `readonly J3FileBrowserPlace[]` | No | — | Navigation destinations. |
| `treeLabel` | `string` | No | — | Heading above the tree in the classic layout. |
| `footer` | `string` | No | — | Content below the main body. |
| `explorer` | `boolean` | No | `false` | The Explorer layout includes tabs, Back / Forward / Up / Refresh, breadcrumb, command bar, navigation pane, details columns with date groups, status bar. |
| `tabs` | `readonly J3FileBrowserTab[]` | No | — | Destinations shown in the tab strip. |
| `path` | `readonly J3FileBrowserPathSegment[]` | No | — | Current location in the hierarchy. |
| `rows` | `readonly J3FileBrowserRow[]` | No | — | Items for the details view: name, date, time (orders Date modified), type, size, bytes, group (Today, Earlier this week, Last week) and kind (file, folder, image, zip). |
| `selected` | `string \| number` | No | — | Current selection. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selectedIds` | `readonly (string \| number)[]` | No | — | Selected item ids when multiSelect is enabled. |
| `pinned` | `readonly J3FileBrowserPlace[]` | No | — | Pinned folders listed in the Explorer navigation pane. |
| `total` | `number` | No | — | Total number of items or units. |
| `clipboard` | `boolean` | No | `false` | Enable the Explorer Paste command. |
| `canBack` | `boolean` | No | `true` | Enable the Explorer Back button. The default is true. |
| `canForward` | `boolean` | No | `false` | Enable the Explorer Forward button. The default is false. |
| `canUp` | `boolean` | No | — | Enable Up and Backspace to the parent folder. By default this follows the path length. |
| `currentPlace` | `string` | No | — | Label or id of the place marked as current in the Explorer navigation pane. |
| `stack` | `boolean` | No | `true` | Stack the classic tree and detail panes on narrow screens. The default is true. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `detail` | `scope: { id: string \| number \| undefined }` | Detail pane beside the classic tree. Receives the selected id. |
| `bar` | — | Provide custom bar content. |
| `selectionActions` | `scope: { selected: readonly (string \| number)[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `update:expanded` | `keys: Array<string \| number>` | Write the new value to expanded. |
| `open` | `item: J3TreeItem \| J3FileBrowserRow` | Fires when the user requests open. |
| `place` | `place: J3FileBrowserPlace` | Fires when the user requests place. |
| `update:selected` | `id: string \| number` | Write the new value to selected. |
| `update:selectedIds` | `ids: Array<string \| number>` | — |
| `command` | `name: string` | Fires when the user requests command. |
| `navigate` | `target: J3FileBrowserPathSegment` | Fires when the user requests navigate. |
| `tab` | `tab: J3FileBrowserTab` | Fires when the user requests tab. |
| `close-tab` | `tab: J3FileBrowserTab` | Emits the Explorer tab whose Close button was pressed. |

## J3DocumentGallery

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3DocumentGalleryItem[]` | No | — | Documents with stable unique ids. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selected` | `readonly string[]` | No | — | Ids of selected records. |
| `view` | `"grid" \| "list"` | No | `"grid"` | Choose grid or list. |
| `height` | `number` | No | `420` | Height of the visible area in pixels. |
| `label` | `string` | No | `"Document gallery"` | Visible or accessible name of the control. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `selectionActions` | `scope: { selected: readonly string[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:selected` | `ids: string[]` | Write the new value to selected. |
| `update:view` | `view: J3DocumentCardView` | Write the new value to view. |
| `open` | `item: J3DocumentGalleryItem` | Fires when the user requests open. |
| `bulk` | `payload: J3DocumentGalleryBulkPayload` | Emits an action and selected ids. |
| `retry` | — | Emits the request to retry the operation. |

## J3DocumentCard

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | No | — | Stable identifier for this record. |
| `type` | `string` | No | `"PDF"` | Document type shown in the corner badge, such as PDF, XLSX or PNG. |
| `title` | `string` | No | `"Document"` | Display name for the record. |
| `parties` | `string` | No | — | Names associated with the document. |
| `date` | `string` | No | — | Date shown with the record. |
| `account` | `string` | No | — | Masked account reference. |
| `amount` | `number` | No | — | Numeric amount in the selected currency. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `status` | `J3StatusState` | No | `"ok"` | Current status of the record. |
| `statusLabel` | `string` | No | — | Text shown beside the status mark. |
| `supersededBy` | `string` | No | — | Reference of the newer revision. |
| `thumb` | `string` | No | — | Source of the preview image. |
| `redacted` | `boolean` | No | `true` | Keep the preview hidden until the reveal control is held. |
| `selected` | `boolean` | No | `false` | Current selection. |
| `active` | `boolean` | No | `false` | Current item or active state. |
| `view` | `"grid" \| "list"` | No | `"grid"` | Active layout or view. |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `open` | `id: string \| undefined` | Fires when the user requests open. |
| `select` | `id: string \| undefined` | Emits the chosen entry. |

## J3Thumbnail

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `src` | `string` | No | — | Local or application-supplied media source. |
| `alt` | `string` | No | — | Text alternative for the image. |
| `fit` | `"cover" \| "contain"` | No | `"cover"` | Use contain to keep a complete document visible, or cover for photos. |
| `state` | `"loading" \| "failed"` | No | — | Current interaction or workflow state. |
| `empty` | `string` | No | — | Text shown when there is no image source. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `zoom` | `src: string` | Emits the image or zoom request. |
| `error` | — | Fires when the image cannot be loaded. |

## J3DocumentViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `docId` | `string` | No | — | Stable id for the page and zoom history. |
| `title` | `string` | No | `"Document"` | Heading for the content. |
| `pages` | `readonly J3DocumentViewerPage[]` | No | — | Ordered pages with a heading and selectable text blocks. |
| `comparePages` | `readonly J3DocumentViewerPage[]` | No | — | Earlier pages shown alongside the current document. |
| `initialPage` | `number` | No | `1` | Page to show when no position has been saved. |
| `initialZoom` | `number` | No | `100` | Starting zoom percentage. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `page-change` | `page: number` | Fires when the user requests page change. |
| `zoom-change` | `zoom: number` | Fires when the user requests zoom change. |
| `retry` | — | Emits the request to retry the operation. |

## J3ImageViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3ImageViewerItem[]` | No | — | Images with a local source, title and alternative text. |
| `modelValue` | `number` | No | `0` | Zero-based index of the displayed image. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `index: number` | Write the new value to modelValue. |
| `retry` | — | Emits the request to retry the operation. |

## J3Lightbox

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `src` | `string` | No | — | Local or application-supplied media source. |
| `alt` | `string` | No | — | Text alternative for the image. |
| `index` | `number` | No | `0` | Zero-based position in the collection. |
| `total` | `number` | No | `0` | Total number of items or units. |
| `zoomed` | `boolean` | No | `false` | Show the image at 200 % of its fitted size. |
| `preload` | `readonly string[]` | No | — | Addresses of neighbouring images to load while the lightbox is open. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Width or size preset. |
| `persistent` | `boolean` | No | `false` | Keep the lightbox open on Escape and on backdrop presses. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |
| `update:zoomed` | `zoomed: boolean` | Emits true when the image is zoomed in and false when it returns to fit. |
| `previous` | — | Fires when the user requests previous. |
| `next` | — | Fires when the user requests next. |

## J3SheetViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | `"Workbook"` | Heading for the content. |
| `sheets` | `readonly J3Sheet[]` | No | — | Named sheets containing column labels and rows of values. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `selection: J3SheetSelection` | Returns the sheet name, active cell, raw value and selected ranges. |
| `retry` | — | Emits the request to retry the operation. |

## J3TextViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | `"Text file"` | Heading for the content. |
| `text` | `string` | No | — | Text to display. |
| `lineNumbers` | `boolean` | No | `true` | Show line numbers beside the content. |
| `wrap` | `boolean` | No | `true` | Allow content to continue on another line. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |

## J3RemoteFrame

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `state` | `"connected" \| "connecting" \| "lost" \| "paused" \| "disconnected"` | No | `"disconnected"` | Current interaction or workflow state. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `device` | `"phone" \| "desktop" \| "none"` | No | `"none"` | none (no bezel), phone (rounded bezel and notch) or desktop. The bezel is opt-in. |
| `src` | `string` | No | — | Local or application-supplied media source. |
| `quality` | `"good" \| "fair" \| "poor"` | No | — | Connection quality shown in the toolbar. |
| `latency` | `number` | No | — | Round-trip time in milliseconds. |
| `resolution` | `string` | No | — | Dimensions of the displayed screen. |
| `step` | `string` | No | — | Text shown while connecting. The default is “Opening the session”. |
| `reason` | `string` | No | — | Explanation for the current state. |
| `status` | `string \| readonly string[]` | No | — | The device’s own status line inside the screen, [start, end] (e.g. ['16:18', 'Fold 7 · MQ']). Kept clear of the rounded corners and the notch; the start stays whole and the end ends in an ellipsis on a narrow screen. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `connect` | — | Fires when the user requests connect. |
| `reconnect` | — | Fires when the user requests reconnect. |
| `pause` | — | Fires when the user requests pause. |
| `fullscreen` | — | Fires when the user requests fullscreen. |
| `rotate` | — | Fires when the user requests rotate. |
| `keyboard` | — | Fires when the user requests keyboard. |

## J3BarcodeLabel

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `kind` | `"barcode" \| "mark"` | No | `"barcode"` | barcode (product label, 40 × 20 mm) or mark (carton mark, 148.5 × 105 mm). Sets the default size and layout. |
| `code` | `string` | No | `"NP00012345"` | Nonempty CODE128 text. Case, punctuation and spaces are preserved. |
| `pattern` | `string \| RegExp` | No | — | Optional application rule. Pass a full-match pattern string or a regular expression. |
| `name` | `string` | No | — | Spanish product name on the barcode label; printed in capitals and wrapped to two lines. |
| `category` | `string` | No | — | Chinese category on the carton mark. |
| `website` | `string` | No | `"northpier.example"` | Top-left line of the barcode label. |
| `destination` | `string` | No | `"LIM, PE"` | Top-right line of the barcode label. |
| `symbology` | `"CODE128"` | No | `"CODE128"` | CODE128 only (carton label layout encoder). |
| `widthMm` | `number` | No | — | Physical width; defaults to the kind’s preset. |
| `heightMm` | `number` | No | — | Physical height; defaults to the kind’s preset. |
| `textScale` | `number` | No | `1` | Multiplies every text size, as the exporter’s setting does. |
| `language` | `"zh" \| "es" \| "en"` | No | `"zh"` | Caption language on the carton mark: zh, es or en. |
| `dpi` | `number` | No | `300` | Print resolution of the canvas and SVG pixel grid. |
| `logo` | `string \| Blob \| ImageBitmap` | No | — | Logo as a data: URL (data:image/…), a Blob or File of an image type, or an ImageBitmap. Never a URL: the label never fetches, so any other value shows an error. Cropped to its artwork bounds for the carton label layout; toSVG() embeds it, so the SVG is self-contained. |
| `label` | `string` | No | — | Accessible name of the label image. |
| `displayWidth` | `number` | No | — | On-screen width in CSS px; print size is unaffected. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `src` | `string` | No | — | Earlier 5.0 API: show a supplied print image instead of drawing. |

| Event | Payload | Description |
| --- | --- | --- |
| `error` | `message: string` | Emitted with the exporter’s message when the label cannot be drawn. |
| `render` | `result: J3BarcodeRenderResult` | Emitted after each draw with { width, height, geometry, model }. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `render` | — | `Promise<void>` | Redraw now, e.g. after a font loads. |
| `toBlob` | — | `Promise<Blob \| null>` | Resolve a PNG blob at print resolution. |
| `toSVG` | — | `string` | Return the print-ready SVG string for this label (physical size in mm). |

### Print and export

| Name | Contract |
| --- | --- |
| owns | Drawing only. The component never fetches, stores, counts prints or exports files. The parent owns the data, code history, print count and export. A src image is an ordinary image that the browser loads. |
| print size | barcode: 40 × 20 mm. mark: 148.5 × 105 mm, A6 landscape. widthMm and heightMm override both. |
| resolution | dpi, 300 by default. The canvas is widthMm × dpi / 25.4 px wide: 472 × 236 px for barcode and 1,754 × 1,240 px for mark. |
| SVG output | toSVG() returns one SVG string per label, with its size in mm and its viewBox in print pixels. It draws the same bars, text and logo as the canvas. The logo is embedded, so the file needs nothing else. |
| PNG output | toBlob() resolves a PNG at print resolution with its dpi written in the file, so print dialogs size the label correctly. It resolves null when no label is drawn, and rejects a dpi outside 1 to 1,200. |
| @media print | The canvas prints at exactly widthMm × heightMm, without its caption. |
| errors | Invalid input shows its message and emits it with @error. Nothing is drawn. |
| symbology | CODE128 only. Any other value shows an error. |

## J3ChatRow

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `name` | `string` | No | — | Name of the conversation or contact. |
| `title` | `string` | No | — | Fallback name when name is absent. |
| `avatar` | `string` | No | — | Profile image or avatar placeholder. |
| `time` | `string` | No | — | Short time displayed at the end of the row. |
| `preview` | `string` | No | — | First line of the latest message. |
| `detail` | `string` | No | — | Fallback preview when preview is absent. |
| `meta` | `string` | No | — | Supporting information for the entry. |
| `sender` | `string` | No | — | Name of the person who sent the message. |
| `media` | `"photo" \| "video" \| "sticker" \| "voice" \| "document" \| "link"` | No | — | Type of attachment shown in the preview. |
| `own` | `boolean` | No | `false` | The latest message came from the current user. |
| `delivery` | `"sending" \| "sent" \| "delivered" \| "read"` | No | — | Delivery state of the latest outgoing message. |
| `unread` | `boolean` | No | `false` | First unread entry or unread state. |
| `count` | `number` | No | — | Number of associated items. |
| `muted` | `boolean` | No | `false` | Show the conversation as muted. |
| `pinned` | `boolean` | No | `false` | Pin the item for quick access. |
| `typing` | `boolean` | No | `false` | Person composing the next reply. |
| `selected` | `boolean` | No | `false` | Current selection. |
| `active` | `boolean` | No | `false` | Current item or active state. |
| `href` | `string` | No | — | Make the row a link. Nested controls remain separate. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `archived` | `boolean` | No | `false` | Show the archive shortcut and count. |
| `value` | `string \| number` | No | — | Current value to display. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "warn" \| "fail" \| "down" \| "info"` | No | — | Current interaction or workflow state. |
| `interactive` | `boolean` | No | `false` | Enable selection and keyboard interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `leading` | — | Provide custom leading content. |
| `default` | — | Main content supplied by the caller. |
| `meta` | — | Supporting information for the entry. |
| `trailing` | — | Provide custom trailing content. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | — | Emits the chosen entry. |
| `activate` | — | Make the full row a single keyboard action. A disabled row cannot activate. |

## J3MessageList

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `messages` | `readonly J3MessageItem[]` | No | — | Conversation entries in time order. |
| `typing` | `string` | No | — | Person composing the next reply. |
| `unread` | `string \| number` | No | — | First unread entry or unread state. |
| `unreadCount` | `number` | No | — | Number of unread messages. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `hasMore` | `boolean` | No | `false` | More records can be requested. |
| `height` | `number` | No | `360` | Maximum viewport height. The 12 px scrollbar gutter is reserved outside the message width. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selection` | `boolean` | No | `false` | Alias for multiSelect. Checkboxes stay hidden at rest, reveal on fine-pointer row hover or keyboard focus, and all show once selection mode starts on the first tick or a touch/pen long press. |
| `selected` | `readonly (string \| number)[]` | No | — | Current selection. |
| `scrollKey` | `string` | No | — | Unique key for restoring a scroll position. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `message` | `scope: { message: J3MessageItem; position: J3MessagePosition }` | Replace the built-in bubble of each message. Receives message and position. |
| `empty` | — | Message shown when there are no records. |
| `selectionActions` | `scope: { selected: readonly (string \| number)[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | `message: J3MessageItem` | Emits the request to retry the operation. |
| `react` | `message: J3MessageItem, reaction: J3MessageReaction` | Fires when the user requests react. |
| `zoom` | `message: J3MessageItem, src: string` | Emits the image or zoom request. |
| `older` | — | Emits the request for earlier messages. |
| `update:selected` | `selected: (string \| number)[]` | Write the new value to selected. |
| `latest` | — | Emits the request to jump to the latest message. |
| `forward` | `message: J3MessageItem` | Fires when the user requests forward. |
| `quote` | `message: J3MessageItem, quote: J3MessageQuote` | Fires when the user requests quote. |

## J3MessageBubble

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Text to display. |
| `own` | `boolean` | No | `false` | Mark this message as outgoing. |
| `sender` | `string` | No | — | Name of the person who sent the message. |
| `senderNote` | `string` | No | — | Additional context beside the sender. |
| `senderColor` | `string` | No | — | Colour used for the sender name. |
| `time` | `string` | No | — | Short time displayed with the entry. |
| `state` | `"sending" \| "sent" \| "delivered" \| "read" \| "edited" \| "deleted" \| "held" \| "failed" \| "unclear" \| "marked" \| "draft" \| "stopped"` | No | — | Current interaction or workflow state. |
| `image` | `string` | No | — | Source of the displayed image. |
| `images` | `readonly string[]` | No | — | Image sources in display order. |
| `media` | `readonly string[]` | No | — | Another name for images, read when images is empty. |
| `alt` | `string` | No | — | Text alternative for the image. |
| `translation` | `string` | No | — | Translated message below the original. |
| `lang` | `string` | No | — | Language of the supplied content. |
| `position` | `"single" \| "first" \| "middle" \| "last"` | No | — | Placement within the surrounding group. |
| `group` | `string` | No | — | Group label or grouping key. |
| `reply` | `string` | No | — | Earlier message being answered. |
| `quote` | `J3MessageQuote` | No | — | Earlier message shown above the reply. |
| `reactions` | `readonly J3MessageReaction[]` | No | — | Reactions attached to the message. |
| `file` | `string` | No | — | Attached file name or record. |
| `size` | `string` | No | — | File size shown beside the attached file, as text. |
| `error` | `string` | No | — | Display the supplied error message. |
| `link` | `J3MessageLink` | No | — | Destination or preview attached to this item. |
| `forward` | `boolean` | No | `false` | Allow forwarding the message. |
| `system` | `boolean` | No | `false` | Present this as a system message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |
| `meta` | — | Supporting information for the entry. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |
| `zoom` | `src: string` | Emits the image or zoom request. |
| `react` | `reaction: J3MessageReaction` | Fires when the user requests react. |
| `forward` | — | Fires when the user requests forward. |
| `quote` | `quote: J3MessageQuote` | Fires when the user requests quote. |

## J3Composer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `modelModifiers` | `{ trim?: boolean }` | No | — | Holds the v-model trim modifier. Every edit updates v-model at once, so lazy has no effect. |
| `label` | `string` | No | — | Accessible name of the reply field. |
| `state` | `"draft" \| "proposed" \| "approved" \| "held" \| (string & {})` | No | — | Review stage shown above the draft, such as proposed, approved or held. |
| `placeholder` | `string` | No | — | Prompt shown while the draft is empty. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `loading` | `boolean` | No | `false` | Keep the draft visible while the reply is sending. |
| `attach` | `boolean` | No | `true` | Offer a file attachment action. |
| `camera` | `boolean` | No | `true` | Offer the camera beside an empty draft. |
| `emoji` | `boolean` | No | `true` | Offer the emoji picker. |
| `voice` | `boolean` | No | `true` | Show a microphone while there is no draft. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `lang` | `string` | No | — | Language of the supplied content. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `send` | `value: string` | Emits the draft text after the user taps Send or presses Enter. |
| `attach` | — | Requests an attachment from the device. |
| `camera` | — | Requests the device camera. |
| `emoji` | — | Requests the emoji chooser. |
| `record` | — | Requests a voice recording when the draft is empty. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3DocsLayout

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `wide` | `boolean` | No | `false` | Add the j3-docs-layout--wide class for the page’s own wide styles. The layout itself does not change. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `navigation` | — | Left navigation rail. |
| `default` | — | Article or scrolling reading pane. |
| `outline` | — | Right section navigation. |

## J3DocsOutline

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3DocsOutlineItem[]` | No | — | Headings with stable ids and text. |
| `active` | `string` | No | — | Current section id. |
| `marker` | `J3DocsOutlineMarker` | No | — | Position of the reference mark. |
| `prefix` | `string` | No | — | Host route before each section id. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `extra` | — | Supporting links below the outline. |

| Event | Payload | Description |
| --- | --- | --- |
| `navigate` | `id: string` | Fires when the user requests navigate. |

## J3DocsSearch

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3CommandPaletteItem[]` | No | — | Page names, groups, details and ids. |
| `open` | `boolean` | No | — | Parent value for open. |
| `title` | `string` | No | `"Search docs"` | Heading for the content. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3CommandPaletteItem }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |
| `select` | `item: J3CommandPaletteItem` | Returns the chosen page. |

## J3VersionSwitch

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Active release. |
| `options` | `readonly J3VersionOption[]` | No | — | Menu entries with release labels and ids. |
| `open` | `boolean` | No | — | Parent value for open. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `option` | `scope: { option: J3VersionOptionObject; disabled: boolean }` | Provide custom option content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `option: J3VersionOptionObject` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

## J3Pager

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `previous` | `J3PagerLink` | No | — | Earlier page id and label. |
| `next` | `J3PagerLink` | No | — | Following page id and label. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3PageActions

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Markdown for this page. |
| `markdown` | `boolean` | No | `false` | Current reading mode. |
| `editHref` | `string` | No | — | Edit destination. |
| `playground` | `string` | No | — | Local playground hash. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `toggle` | `markdown: boolean` | Fires when the user requests toggle. |
| `copy` | `text: string` | Emits the page text after it is copied as Markdown. |

## J3ExampleFrame

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `playground` | `string` | No | — | Local route to the interactive example. |
| `code` | `string` | No | — | Plain Vue source. |
| `lang` | `string` | No | `"vue"` | Grammar of the source block. The default is vue. |
| `tabs` | `readonly J3CodeTab[]` | No | — | Source sections, such as Script and Template, each with a label and text. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `lineNumbers` | `boolean` | No | `false` | Show line numbers beside the content. |
| `highlights` | `readonly number[]` | No | — | Line numbers to highlight in the source, starting at 1. |
| `copyable` | `boolean` | No | `true` | Set false to remove the copy button from the source. |
| `wrap` | `boolean` | No | `false` | Allow content to continue on another line. |
| `expanded` | `boolean` | No | `false` | Show the code initially. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Live component. |
| `source` | — | Optional custom source tabs. |

| Event | Payload | Description |
| --- | --- | --- |
| `toggle` | `shown: boolean` | Fires when the user requests toggle. |

## J3ApiTable

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | No | — | Public component name. |
| `rows` | `readonly J3ApiTableRow[]` | No | — | Rows of name, type and description. |
| `contract` | `boolean` | No | `false` | Use a contract heading without a default value. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3DosAndDonts

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `good` | `string` | No | — | Recommended practice. |
| `bad` | `string` | No | — | Mistake to avoid. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## J3Callout

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `kind` | `"note" \| "tip" \| "warning" \| "danger" \| "error"` | No | `"note"` | Choose note, tip, warning, danger or error. It sets the tone, the default glyph and the default title. |
| `title` | `string` | No | — | Optional heading. |
| `text` | `string` | No | — | Message body. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## J3Code

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Text to display. |
| `lang` | `string` | No | — | Explicit grammar. Use text for prose or md for Markdown. Each tab can override lang. |
| `language` | `string` | No | — | Display language and fallback for lang. Labels never choose a grammar. |
| `label` | `string` | No | `"Example"` | Visible or accessible name of the control. |
| `lineNumbers` | `boolean` | No | `false` | Show line numbers beside the content. |
| `highlights` | `readonly number[]` | No | — | List the line numbers to highlight. |
| `tabs` | `readonly J3CodeTab[]` | No | — | Provide a label and text for each section. |
| `inline` | `boolean` | No | `false` | Render a short literal in a sentence. |
| `copyable` | `boolean` | No | `true` | Set false to turn off copying. |
| `wrap` | `boolean` | No | `false` | Allow content to continue on another line. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Extra header content between the label and the tabs or actions. |

| Event | Payload | Description |
| --- | --- | --- |
| `copy` | `value: string` | Emits the copied text when an inline value or the code block is copied. |
| `error` | `error: unknown` | Emits the error returned by the operation. |

## J3CodeEditor

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `language` | `string` | No | — | Syntax grammar, loaded when needed. Omitted, the text stays plain. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `rows` | `number` | No | `8` | Rows of content to show. |
| `markers` | `J3CodeEditorMarkers` | No | — | Gutter marks and underlines by line number, starting at 1: error, warning or info. |
| `activeLine` | `number` | No | — | Line to highlight in the editor. |
| `wrap` | `boolean` | No | `false` | Continue long lines on the next row. Off by default: lines stay whole and scroll sideways. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `toolbar` | — | Provide custom toolbar content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `save` | `value: string` | Fires when the user requests save. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3EditorSearch

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `count` | `number` | No | `0` | Number of associated items. |
| `index` | `number` | No | `0` | Zero-based position in the collection. |
| `replaceText` | `string` | No | — | Parent value for replaceText. |
| `replaceOpen` | `boolean` | No | `false` | Parent value for replaceOpen. |
| `modes` | `readonly J3EditorSearchMode[]` | No | — | Active search options. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `incomplete` | `boolean` | No | `false` | Say that the search stopped early, so a zero count does not read as no results. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `update:replaceText` | `value: string` | Write the new value to replaceText. |
| `update:replaceOpen` | `open: boolean` | Write the new value to replaceOpen. |
| `next` | — | Fires when the user requests next. |
| `previous` | — | Fires when the user requests previous. |
| `close` | — | Fires when the user requests close. |
| `options` | `modes: J3EditorSearchMode[]` | Emits the enabled case, word and expression modes. |
| `replace` | `text: string` | Fires when the user requests replace. |
| `replace-all` | `text: string` | Fires when the user requests replace all. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## J3DiffView

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `lines` | `readonly J3DiffLine[]` | No | — | Lines to display. |
| `label` | `string` | No | `"Difference"` | Visible or accessible name of the control. |
| `language` | `string` | No | — | Syntax grammar, loaded when needed. Omitted, the lines stay plain. A line can set its own. |
| `split` | `boolean` | No | `false` | Show separate before and after columns with numbered rows. Narrow layouts stack the panes. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `line` | `scope: { line: J3DiffLine }` | Provide custom line content. |

## J3Terminal

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `lines` | `readonly J3TerminalLine[]` | No | — | Lines to display. |
| `label` | `string` | No | `"Terminal"` | Visible or accessible name of the control. |
| `height` | `number` | No | `240` | Height of the visible area in pixels. |
| `cursor` | `boolean` | No | `false` | Show the insertion point at the prompt. |
| `running` | `string` | No | — | Name of the running command. When set, a moving progress line shows along the bottom edge. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `line` | `scope: { line: J3TerminalLine; index: number }` | Provide custom line content. |

## J3LogViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3LogViewerItem[]` | No | — | Ordered entries to display. |
| `height` | `number` | No | `240` | Height of the visible area in pixels. |
| `follow` | `boolean` | No | `false` | Parent value for follow. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `line` | `scope: { item: J3LogViewerItem; index: number }` | Provide custom line content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:follow` | `follow: boolean` | Write the new value to follow. |

## J3JsonViewer

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `unknown` | No | — | Current value to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `expandDepth` | `number` | No | `2` | Number of levels opened initially. |
| `copyable` | `boolean` | No | `true` | Allow the reader to copy values. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `payload: J3JsonSelectPayload` | Emits the chosen entry. |

## J3Diagnostics

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3DiagnosticItem[]` | No | — | Ordered entries to display. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3DiagnosticItem; index: number }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3DiagnosticItem` | Emits the chosen entry. |

## J3SettingsPanel

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `items` | `readonly J3SettingsItem[]` | No | — | Ordered entries to display. |
| `sections` | `readonly J3SettingsSection[]` | No | — | Groups of settings and their controls. |
| `activeSection` | `string` | No | — | Parent value for activeSection. |
| `footerLink` | `J3SettingsFooterLink` | No | — | Destination placed below the navigation. |
| `unsaved` | `number` | No | — | Number of changes waiting for Save. Above 0 a bar offers Reset and Save, and the browser warns before leaving. Omit it when changes apply at once. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `control` | `scope: { item: J3SettingsRow \| J3SettingsItem }` | Provide custom control content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:activeSection` | `id: string` | Write the new value to activeSection. |
| `change` | `change: J3SettingsChange` | Fires when the user requests change. |
| `action` | `row: J3SettingsAction` | Fires when the user requests action. |
| `save` | — | Fires when the user requests save. |
| `reset` | — | Fires when the user presses Reset. Discard the unsaved changes. |
