# @j3w1/ui 5.8.1 — J3RemoteFrame

Theme 5.8.1 · Documents and media > Media

[Documentation](https://j3w1.github.io/theme/components/j3remoteframe/)

Show a remote phone or desktop in a device frame with its connection state, quality and lag.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3RemoteFrame, J3Segmented, J3Stack, type J3RemoteFrameState } from "@j3w1/ui";
import phone from "./assets/screen-phone.svg";

const state = ref<J3RemoteFrameState>("connected");
const states = [
  "connected",
  "connecting",
  { label: "failed", value: "lost" },
  "paused",
  "disconnected",
];
</script>

<template>
  <J3Stack>
    <J3Segmented :model-value="state" label="State" :items="states" @update:model-value="state = $event as J3RemoteFrameState" />
    <J3RemoteFrame
      device="phone"
      :state="state"
      label="Pixel 8 · Warehouse"
      :src="phone"
      quality="good"
      :latency="42"
      resolution="1,080 × 2,340"
      step="Starting the stream"
      reason="The device stopped answering 12 s ago."
      @connect="state = 'connecting'"
      @reconnect="state = 'connecting'"
      @pause="state = 'paused'"
    />
  </J3Stack>
</template>
```

## Usage

The parent supplies the stream, quality and latency; the frame shows connected, connecting and lost clearly and sends no device commands itself.

### Do and don't

- Do: Offer a retry action when the connection is lost.
- Don't: Keep missing content distinct from a connection failure.

### On phones

The frame scales to the panel. Connection controls remain outside the image.

### Anatomy

1. The screen area has a connection status, optional reason and connection controls. The host supplies the actual media.

## States

- Connected · good · 42 ms
- Connecting
- Connection lost
- Paused
- Disconnected

## Keyboard

While connected, Tab moves through Send keys, Rotate (phone only), Full screen and Pause, then into the slotted screen if it takes focus. While lost, paused or disconnected, the frame's own stop is the one button on the screen: Reconnect, Resume or Connect. Enter or Space presses a button. While connecting the frame adds no tab stop. When a state change removes the focused button, focus moves to the button on the screen or, once connected, to the first toolbar button. While connecting there is none, so focus waits for the next state. Focus that the app or the user moved elsewhere stays there. The actions slot replaces the toolbar buttons in every state. A slotted screen is inert while lost or paused.

## Accessibility

With a label, the root is a role group named by it. The bar shows a J3Status with the state's word, so state is never colour alone, then the label in bold v5 heading. While connected or paused, a valid quality adds an image named Quality Good, Fair or Poor (four signal bars and the word); while connected, a finite latency adds N ms in v5 green below 80, v5 gold below 200 and v5 danger from 200, and resolution adds its text in v5 muted. Connecting shows a J3LoadingIndicator (role status) with step on the color.v5.remote-scrim overlay. Lost, paused and disconnected show one screen icon, heading, explanation and action on the same overlay; the lost overlay has role alert. The overlay content is centred both ways, below the notch on a phone. The phone bezel is color.v5.device-bezel and the desktop frame v5 line; both turn v5 active when connected and pulse to it while connecting. Hovering an overlay card lifts its icon 2 px and turns it v5 active. Reduced motion stops the lift, and stops the pulse at v5 active. Forced colours draw the bars and the overlay in system colours. src accepts relative, http(s) and blob addresses and SVG, PNG, JPEG, WebP, GIF and AVIF data URLs; a slotted screen replaces the picture, and without one a refused or missing URL shows the label, if there is one. The picture's alt text is the label, or Remote screen; it is grey and dimmed while lost, and dimmed while paused. The component opens no connection and enters no full-screen view: it only emits its six events, and key and pointer events from the slotted screen reach listeners set on the component. Selection follows the provider and defaults to on for content.

## Focus ring

- The Send keys button (while connected): J3Button's ring.
- The Rotate button (phone, while connected): J3Button's ring.
- The Full screen button (while connected): J3Button's ring.
- The Pause button (while connected): J3Button's ring.
- Connect, Reconnect or Resume on the screen (its frame clears while the ring shows): 1 px solid v5 focus red, 1 px outside its edge.

## API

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
| `notice` | — | Short message layered over the top of the screen without moving the frame. |

| Event | Payload | Description |
| --- | --- | --- |
| `connect` | — | Fires when the user requests connect. |
| `reconnect` | — | Fires when the user requests reconnect. |
| `pause` | — | Fires when the user requests pause. |
| `fullscreen` | — | Fires when the user requests fullscreen. |
| `rotate` | — | Fires when the user requests rotate. |
| `keyboard` | — | Fires when the user requests keyboard. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-device-bezel`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-remote-scrim`
- `--color-v5-text`
- `--color-v5-track`
- `--font-weight-bold`
- `--v5-motion-motion-fast`
- `--v5-motion-progress-slide`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-24`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
