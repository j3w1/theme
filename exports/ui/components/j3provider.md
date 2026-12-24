# @j3w1/ui 5.0.0-alpha.0 — J3Provider

Theme 5.0.0-alpha.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3provider/)

Set shared defaults for a subtree without changing every child.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Cluster, J3LoadingIndicator, J3Money, J3Provider, J3Segmented, J3Stack, J3Text } from "@j3w1/ui";

const scope = ref<string | number>("content");
const selectable = computed(() => (scope.value === "chrome" ? false : scope.value === "IDs" ? "all" : true));
</script>

<template>
  <J3Stack>
    <J3Segmented v-model="scope" :items="['chrome', 'content', 'IDs']" label="Selection scope" />
    <J3Provider :selectable="selectable">
      <J3Stack>
        <J3Text :text="scope === 'IDs' ? 'j3w1-ui-5.0.0.tgz' : 'Inherited child subtree · try selecting this text'" />
        <J3Cluster><J3Money :amount="124" /><J3LoadingIndicator label="Updating" /></J3Cluster>
      </J3Stack>
    </J3Provider>
  </J3Stack>
</template>
```

## Usage

Explicit child settings take precedence. Editable values stay selectable. Reduced motion can be forced locally.

### Do and don't

- Do: Set shared defaults at the application root.
- Don't: Avoid repeating the same settings on every child.

### On phones

Keep motion and selection preferences on the outer provider so nested panels share them.

### Anatomy

1. **Defaults** flow to descendant controls.
2. **Local** settings override the inherited value for one component.

## States

- Chrome scope (false)
- Content scope (true)
- Reduced motion forced

## Keyboard

The wrapper adds no tab stop. Its children keep their own keyboard behavior.

## Accessibility

Set locale to the language of the content. Use reduced motion when needed. Omitted timeZone and icons inherit from the enclosing provider or app. Set the app selection default with `app.use(J3w1UI, { selectable: true })`. Use the provider for a subtree, v-j3-selectable for one element and useSelectable() for custom content. The plugin also registers v-j3-scroll, the J3ScrollArea bar on an element that scrolls itself, and v-j3-tooltip, the J3Tooltip hint on an element without a wrapper. Editable fields remain selectable. In development, Vue skips its hydration attribute check on an element that uses v-j3-selectable, so check that element's server and client attributes yourself.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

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

## Tokens

- `--color-v5-canvas`
- `--color-v5-text`
- `--heading`
- `--mono`
- `--selection`
- `--selection-inactive`
- `--v5-type-font-panel`

## Related

- [J3Page](https://j3w1.github.io/theme/components/j3page/)
- [J3PageHeader](https://j3w1.github.io/theme/components/j3pageheader/)
- [J3Panel](https://j3w1.github.io/theme/components/j3panel/)
- [J3Splitter](https://j3w1.github.io/theme/components/j3splitter/)
- [J3ScrollArea](https://j3w1.github.io/theme/components/j3scrollarea/)
- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
- [J3Grid](https://j3w1.github.io/theme/components/j3grid/)
