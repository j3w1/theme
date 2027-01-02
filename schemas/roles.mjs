/* The semantic roles every approved profile must define and resolve.
   Adding a role here is a MINOR change; removing or renaming one is MAJOR.
   Paths are token paths (dot separated); the CSS custom property is the same
   path with dots replaced by dashes and a leading `--`
   (color.v5.focus → --color-v5-focus). */

const under = (prefix, roles) => roles.map((role) => `${prefix}.${role}`);

export const REQUIRED_COLOR_ROLES = [
  ...under("color.v5", [
    "canvas", "surface", "raised", "line", "muted", "subtle", "text", "rose", "item-title", "bright", "heading", "icon", "active", "control", "accent", "select",
    "money-in", "money-out", "money-out-fill", "money-neutral", "money-note", "money-label", "green", "danger", "edge", "hover", "primary",
    "primary-hover", "ghost-hover", "disabled-border", "thumb-expanded", "thumb-indicator", "key-legend-pressed", "backdrop", "skeleton",
    "title-line", "time-rule", "strip", "on-hover", "on-press", "print-surface", "aliwangwang", "diff-remove-text", "diff-word-add", "diff-word-remove",
    "terminal-text", "typing-pill", "latest-count", "media-scrim", "data-rule", "toggle-rest", "tool-frame", "device-bezel", "remote-scrim",
    "explorer-selected", "explorer-selected-border", "optical-white", "danger-fill", "danger-fill-border", "danger-fill-hover", "diff-word-add-shared",
    "diff-word-remove-shared", "message-own-app", "quote-bar-app", "peer-name-app", "document-page", "busy-ring", "sky", "gold", "violet", "ember",
    "keyword", "string", "cap", "track", "message-own", "message-other", "wechat", "taobao", "1688-brand", "whatsapp", "tmall", "alipay", "facebook", "instagram",
    "tiktok", "xiaohongshu", "pinduoduo", "jd", "telegram", "yape", "code-surface", "code-line", "callout-warning", "hint", "link", "selected", "panel",
    "divider", "hairline", "structure", "focus", "selection", "zebra", "frame-hover", "selection-inactive", "inline-tint", "status-info", "status-warn",
    "status-ok", "status-danger", "status-quiet", "status-violet", "status-attention", "orange-solid", "status-merged", "merged-solid", "diff-add", "diff-remove", "search-hit", "syntax-plain", "syntax-keyword",
    "syntax-property", "syntax-string", "syntax-function", "syntax-number", "syntax-type", "syntax-comment", "syntax-punctuation", "green-tint",
    "green-line", "green-solid", "sky-tint", "sky-line", "sky-solid", "gold-tint", "gold-line", "gold-solid", "violet-tint", "violet-line",
    "violet-solid", "red-tint", "red-line", "red-solid", "inline-frame", "divider-start", "divider-accent", "chip-remove", "syntax-bracket",
    "syntax-operator", "syntax-tag", "diff-change", "header-separator",
  ]),
  ...under("color.terminal", ["bg", "fg", "muted", "subtle", "cursor", "selection-bg", "selection-text", "prompt-bg", "prompt-text"]),
  ...under("color.terminal.ansi", Array.from({ length: 16 }, (_, i) => String(i))),
];

export const REQUIRED_FOUNDATION_ROLES = [
  ...under("v5.size", [
    "control-height", "control-padding", "chip-height", "option-height", "option-touch-height", "option-inset", "check-slot", "touch-size", "gap",
    "panel-padding", "gutter", "indicator", "expanded", "bubble", "joined", "composer-radius", "key-radius", "arc-size", "progress-height", "icon-size",
    "space-xs", "space-lg", "space-xl", "space-2", "space-4", "space-6", "space-8", "space-10", "space-12", "space-16", "space-20", "space-24", "hair",
    "link-underline-width", "link-icon-gap", "control-icon-gap",
  ]),
  ...under("v5.type", [
    "font-ui", "font-caption", "font-panel", "font-reading", "font-h1", "font-h2", "leading-ui", "leading-reading", "leading-heading", "font-h3",
    "font-h4", "measure", "font-mono", "font-cjk", "font-sans", "font-lead", "font-inline", "mono",
  ]),
  ...under("v5.motion", [
    "quick", "regular", "slow", "expand-time", "collapse-time", "rest-delay", "busy-turn", "progress-slide", "motion-fast", "motion-regular",
    "motion-slow", "motion", "motion-ease", "copy-hold",
  ]),
  ...under("v5.state", ["disabled-opacity"]),
  "radius.none",
  ...under("font.weight", ["regular", "bold"]),
  ...under("density.compact", ["control-height", "row-height", "control-padding-x", "icon", "gap"]),
];

export const REQUIRED_ROLES = [...REQUIRED_COLOR_ROLES, ...REQUIRED_FOUNDATION_ROLES];
