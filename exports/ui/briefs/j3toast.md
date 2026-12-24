# @j3w1/ui 5.0.0-alpha.0 — J3Toast brief

Theme 5.0.0-alpha.0 · Feedback > Messages

Import `J3Toast` from `@j3w1/ui`.

Adds no tab stop when rendered without actions, retry, closable or details, and never steals keyboard focus when appearing. Optional details toggle, tertiary Retry, actions-slot controls and Dismiss buttons follow source order in Tab and activate with Enter or Space; the private inline details toggle updates aria-expanded and aria-controls and draws a 1 px solid v5 focus ring 1 px inside its edge on keyboard focus only (Highlight under forced colours).

Exposes role status by default (including busy mode) and role alert when a non-busy toast resolves to a danger tone. Width caps at 330 px (min(100%, 330px)) with an 8 % tinted fill, 1 px 30 % frame, regular-weight hue-tinted title, decorative 14 px leading J3Icon (aria-hidden) and v5 rose copy at 12 / 18 px, rising 8 px over v5.motion (disabled under prefers-reduced-motion or a provider with motion reduce). Setting state to "busy" or supplying a finite progress value switches to the info-tinted busy layout pairing a decorative 12 px J3LoadingIndicator (aria-hidden) with the status text (or aria-label "Loading" when no title, message or progress is provided), an optional "(N%)" suffix clamped to 0–100 and a bottom-edge 2 px J3Progress bar whose numeric readout is hidden; busy mode omits details and Retry while keeping the root, actions slot and Dismiss button persistently mounted across transitions. Positive finite duration schedules a client-only auto-dismiss timer (chunked safely past the 32-bit timer limit) that emits close, resets on duration, message, title or state changes, cancels on manual Dismiss and cleans up on unmount (never started during SSR). In non-busy mode, optional Retry renders as a trailing tertiary J3Button, Dismiss uses a tertiary icon-only J3Button labelled "Dismiss", and details use a private internal inline toggle. Selection follows the provider, defaults to on for content, and forwards to all composed children.

[Example and API](../components/j3toast.md) · [JSON contract](../contracts/j3toast.json) · [Documentation](https://j3w1.github.io/theme/components/j3toast/)
