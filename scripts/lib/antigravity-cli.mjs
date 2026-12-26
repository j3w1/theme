// Native JSON for the CLI's /theme picker. Avoid OSC palette changes to
// shared terminals. Both the host and the CLI get the same default text.
export function antigravityTheme(tokens) {
  const color = key => tokens.get(key).resolved.hex;
  const map = roles => Object.fromEntries(Object.entries(roles).map(([key, role]) =>
    [key, color("color.v5." + role)]));
  return {
    name: "j3w1", base: "dark", light: false, paintScreen: false,
    cursor: color("color.terminal.cursor"),
    colors: {
      bg: color("color.terminal.bg"), fg: color("color.terminal.fg"),
      userFg: color("color.terminal.prompt-text"),
      ...map({
        accent: "ember", border: "control", agentFg: "status-ok",
        addFg: "syntax-string", addBg: "diff-add", addWordBg: "diff-word-add",
        removeFg: "diff-remove-text", removeBg: "diff-remove", removeWordBg: "diff-word-remove",
        lineNumFg: "subtle", toolFg: "muted", taskFg: "bright",
        errorFg: "danger", warningFg: "status-warn", linkFg: "link",
        mutedFg: "muted", dimFg: "subtle", hoverBg: "hover",
        searchBg: "diff-change", searchActiveBg: "search-hit"
      })
    },
    code: map({
      keyword: "syntax-keyword", string: "syntax-string", comment: "subtle",
      number: "syntax-number", type: "syntax-type", func: "syntax-function",
      atom: "syntax-number", variable: "syntax-plain", builtin: "syntax-function",
      operator: "syntax-operator", meta: "syntax-type", property: "syntax-property",
      tag: "syntax-tag"
    })
  };
}
