# @j3w1/ui 5.0.0-alpha.0 — Component API

Theme 4.0.0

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

## J3Icon

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `string` | Yes | — |
| `size` | `number` | No | — |
| `tone` | `"default" \| "secondary" \| "active"` | No | `"default"` |
| `selectable` | `boolean \| "all"` | No | — |

## J3Button

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"secondary"` |
| `type` | `"button" \| "submit" \| "reset"` | No | `"button"` |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | Inherited (fallback `true`) |

| Slot | Props |
| --- | --- |
| `default` | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |
