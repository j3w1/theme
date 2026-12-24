# @j3w1/ui 5.0.0-alpha.0 — J3Lightbox brief

Theme 5.0.0-alpha.0 · Documents and media > Viewers

Import `J3Lightbox` from `@j3w1/ui`.

Opening moves focus to the image view; Tab then moves through the Previous and Next image buttons that have somewhere to go and the Close button, and stays inside the dialog. In the view, ArrowLeft emits previous and ArrowRight emits next while there is such an image, + (or =) and - zoom by 50 % but not below fit, 0 returns to fit and 1 switches between fit and the image's own size; keys pressed with Control, Command or Alt are left to the browser. Escape closes unless persistent is set, and focus returns to the control that opened the lightbox. A press that turns its own button off moves focus to the view.

A J3Dialog named by title (default "Image preview"), modal, with 10 px between its frame and its content. The image is at most 65 % of the viewport height and sits between two 24 px round J3IconButtons, shown when total is above 0. The caption in the footer is a polite live region with the image's name (alt, else title, else "Image"), its position and its zoom ("Fit" or a percentage of fit), next to a hint that names the keys for a mouse and the gestures for a touch screen. Double-click, double-tap, wheel and pinch zoom around the pointer inside the image's own frame, a zoomed image pans 1:1, and at fit a sideways swipe over 48 px emits previous or next. zoomed shows 200 % of fit. Opening starts from the zoomed prop and a new image starts at fit, fading in over 140 ms unless motion is reduced. Addresses in preload are loaded ahead while the lightbox is open. An image that fails to load, or whose address is refused (javascript:, data: other than a PNG, JPEG, WebP, GIF, AVIF or SVG image, //host), shows "Preview unavailable". The default slot replaces the image and has no zoom; its own controls keep their keys. Forced colours draw the view's focus ring in Highlight. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3lightbox.md) · [JSON contract](../contracts/j3lightbox.json) · [Documentation](https://j3w1.github.io/theme/components/j3lightbox/)
