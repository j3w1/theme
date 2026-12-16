import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import * as csstree from "css-tree";
import { readText, repoRoot } from "../scripts/lib/fs.mjs";

const { ident, tokenize, tokenTypes } = csstree;
const require = createRequire(import.meta.url);
const { transform: lightningTransform } = createRequire(require.resolve("vite"))("lightningcss");

const EXPECTED_LAYERS = ["j3.tokens", "j3.base", "j3.components"];

const {
  AtKeyword,
  Colon,
  Comment,
  Delim,
  EOF,
  Function: FunctionToken,
  Ident,
  LeftCurlyBracket,
  LeftParenthesis,
  LeftSquareBracket,
  RightCurlyBracket,
  RightParenthesis,
  RightSquareBracket,
  Semicolon,
  WhiteSpace,
} = tokenTypes;

const FULLSTOP = 0x002e;

const DESCRIPTOR_ONLY_ATRULES = new Set([
  "font-face",
  "property",
  "counter-style",
  "font-palette-values",
  "position-try",
  "font-feature-values",
  "page",
  "viewport",
  "-ms-viewport",
]);

const SELECTOR_LIST_PSEUDOS = new Set([
  "is",
  "where",
  "matches",
  "-webkit-any",
  "-moz-any",
  "not",
  "has",
]);

const SCOPING_LIST_PSEUDOS = new Set([
  "is",
  "where",
  "matches",
  "-webkit-any",
  "-moz-any",
]);

const SINGLE_SELECTOR_PSEUDOS = new Set(["slotted", "host", "host-context"]);
const NTH_PSEUDOS = new Set(["nth-child", "nth-last-child", "nth-of-type", "nth-last-of-type"]);
const NON_SELECTOR_FUNCTIONAL_PSEUDOS = new Set(["lang", "dir"]);

const isKeyframesAtrule = (name) => /^(?:-[a-z]+-)?keyframes$/i.test(name);

// Strip CSS comments that do not separate two adjacent tokens which would otherwise
// merge or change token boundaries (CSS Syntax Level 3 tokenization semantics).
const tokensMerge = (prev, cur) => {
  if (prev.type === WhiteSpace && cur.type === WhiteSpace) return false;
  const combined = prev.raw + cur.raw;
  const retokenized = [];
  tokenize(combined, (type, start, end) => {
    retokenized.push({ type, start, end });
  });
  return !(
    retokenized.length === 2 &&
    retokenized[0].type === prev.type &&
    retokenized[0].start === 0 &&
    retokenized[0].end === prev.raw.length &&
    retokenized[1].type === cur.type &&
    retokenized[1].start === prev.raw.length &&
    retokenized[1].end === combined.length
  );
};

const normalizeComments = (css) => {
  const chunks = [];
  let prev = null;
  let sawComment = false;
  tokenize(css, (type, start, end) => {
    if (type === Comment) {
      sawComment = true;
      return;
    }
    const cur = { type, raw: css.slice(start, end) };
    if (sawComment && prev !== null && tokensMerge(prev, cur)) {
      chunks.push("/**/");
    }
    chunks.push(cur.raw);
    prev = cur;
    sawComment = false;
  });
  return chunks.join("");
};

// Fork css-tree so its real AST parser handles:
// - CSS escape decoding in @-rule names, functional pseudo-class names, and @scope `to`
// - decoded segment arrays on Layer nodes (so `j3\.tokens` != `j3.tokens`)
// - CSS Nesting Level 1 nested rules inside style blocks (any selector, not only leading `&`)
// - unclosed block tracking for fail-closed validation
const cssParser = csstree.fork((config) => {
  const baseAtrule = config.node.Atrule;
  const baseAtrulePrelude = config.node.AtrulePrelude;
  const baseBlock = config.node.Block;
  const baseLayer = config.node.Layer;
  const basePseudoClass = config.node.PseudoClassSelector;
  const baseScope = config.node.Scope;

  function consumeRaw() {
    return this.Raw(null, true);
  }
  function consumeRule() {
    return this.parseWithFallback(this.Rule, consumeRaw);
  }
  function consumeRawDeclaration() {
    return this.Raw(this.consumeUntilSemicolonIncluded, true);
  }
  function consumeDeclaration() {
    const node = this.parseWithFallback(this.Declaration, consumeRawDeclaration);
    if (this.tokenType === Semicolon) {
      this.next();
    }
    return node;
  }
  function isCustomPropertyStart() {
    if (this.tokenType !== Ident) return false;
    const decoded = ident.decode(this.substring(this.tokenStart, this.tokenEnd));
    if (!decoded.startsWith("--")) return false;
    return this.lookupTypeNonSC(1) === Colon;
  }
  function looksLikeNestedRule() {
    if (isCustomPropertyStart.call(this)) return false;
    let depth = 0;
    for (let offset = 0; ; offset += 1) {
      const type = this.lookupType(offset);
      if (type === EOF) return false;
      if (depth === 0) {
        if (type === LeftCurlyBracket) return true;
        if (type === Semicolon || type === RightCurlyBracket) return false;
      }
      if (type === LeftParenthesis || type === FunctionToken || type === LeftSquareBracket) {
        depth += 1;
      } else if (type === RightParenthesis || type === RightSquareBracket) {
        if (depth > 0) depth -= 1;
      }
    }
  }
  config.node.Atrule = {
    ...baseAtrule,
    parse(isDeclaration = false) {
      const start = this.tokenStart;
      let prelude = null;
      let block = null;

      this.eat(AtKeyword);
      const name = this.substrToCursor(start + 1);
      const decodedLower = ident.decode(name).toLowerCase();
      this.skipSC();

      if (
        this.eof === false &&
        this.tokenType !== LeftCurlyBracket &&
        this.tokenType !== Semicolon
      ) {
        if (this.parseAtrulePrelude) {
          prelude = this.parseWithFallback(
            this.AtrulePrelude.bind(this, name, isDeclaration),
            () => this.Raw(this.consumeUntilLeftCurlyBracketOrSemicolon, true),
          );
        } else {
          prelude = this.Raw(this.consumeUntilLeftCurlyBracketOrSemicolon, true);
        }
        this.skipSC();
      }

      switch (this.tokenType) {
        case Semicolon:
          this.next();
          break;
        case LeftCurlyBracket:
          if (
            Object.prototype.hasOwnProperty.call(this.atrule, decodedLower) &&
            typeof this.atrule[decodedLower].block === "function"
          ) {
            block = this.atrule[decodedLower].block.call(this, isDeclaration);
          } else {
            block = this.Block(true);
          }
          break;
      }

      return {
        type: "Atrule",
        loc: this.getLocation(start, this.tokenStart),
        name,
        prelude,
        block,
      };
    },
  };

  config.node.AtrulePrelude = {
    ...baseAtrulePrelude,
    parse(name) {
      let children = null;
      const decodedLower = name !== null ? ident.decode(name).toLowerCase() : null;
      this.skipSC();

      if (
        decodedLower !== null &&
        Object.prototype.hasOwnProperty.call(this.atrule, decodedLower) &&
        typeof this.atrule[decodedLower].prelude === "function"
      ) {
        children = this.atrule[decodedLower].prelude.call(this);
      } else {
        children = this.readSequence(this.scope.AtrulePrelude);
      }

      this.skipSC();

      if (
        this.eof !== true &&
        this.tokenType !== LeftCurlyBracket &&
        this.tokenType !== Semicolon
      ) {
        this.error("Semicolon or block is expected");
      }

      return {
        type: "AtrulePrelude",
        loc: this.getLocationFromList(children),
        children,
      };
    },
  };

  config.node.Layer = {
    ...baseLayer,
    parse() {
      const tokenStart = this.tokenStart;
      const firstRaw = this.consume(Ident);
      const segments = [ident.decode(firstRaw)];
      let name = firstRaw;

      while (this.isDelim(FULLSTOP)) {
        this.eat(Delim);
        const partRaw = this.consume(Ident);
        segments.push(ident.decode(partRaw));
        name += `.${partRaw}`;
      }

      return {
        type: "Layer",
        loc: this.getLocation(tokenStart, this.tokenStart),
        name,
        segments,
      };
    },
  };

  config.node.PseudoClassSelector = {
    ...basePseudoClass,
    parse() {
      const start = this.tokenStart;
      let children = null;
      let name;

      this.eat(Colon);

      if (this.tokenType === FunctionToken) {
        name = this.consumeFunctionName();
        const decodedLower = ident.decode(name).toLowerCase();

        if (this.lookupNonWSType(0) === RightParenthesis) {
          children = this.createList();
        } else if (Object.prototype.hasOwnProperty.call(this.pseudo, decodedLower)) {
          this.skipSC();
          children = this.pseudo[decodedLower].call(this);
          this.skipSC();
        } else {
          children = this.createList();
          children.push(this.Raw(null, false));
        }

        this.eat(RightParenthesis);
      } else {
        name = this.consume(Ident);
      }

      return {
        type: "PseudoClassSelector",
        loc: this.getLocation(start, this.tokenStart),
        name,
        children,
      };
    },
  };

  config.node.Scope = {
    ...baseScope,
    parse() {
      let root = null;
      let limit = null;

      this.skipSC();
      const startOffset = this.tokenStart;

      if (this.tokenType === LeftParenthesis) {
        this.next();
        this.skipSC();
        root = this.parseWithFallback(this.SelectorList, () => this.Raw(false, true));
        this.skipSC();
        this.eat(RightParenthesis);
      }

      if (this.lookupNonWSType(0) === Ident) {
        this.skipSC();
        const kw = this.consume(Ident);
        if (ident.decode(kw).toLowerCase() !== "to") {
          this.error('Identifier "to" is expected');
        }
        this.skipSC();
        this.eat(LeftParenthesis);
        this.skipSC();
        limit = this.parseWithFallback(this.SelectorList, () => this.Raw(false, true));
        this.skipSC();
        this.eat(RightParenthesis);
      }

      return {
        type: "Scope",
        loc: this.getLocation(startOffset, this.tokenStart),
        root,
        limit,
      };
    },
  };

  config.node.Block = {
    ...baseBlock,
    parse(isStyleBlock) {
      const start = this.tokenStart;
      const children = this.createList();

      this.eat(LeftCurlyBracket);

      scan: while (!this.eof) {
        switch (this.tokenType) {
          case RightCurlyBracket:
            break scan;

          case WhiteSpace:
          case Comment:
          case Semicolon:
            this.next();
            break;

          case AtKeyword:
            children.push(this.parseWithFallback(this.Atrule.bind(this, isStyleBlock), consumeRaw));
            break;

          default:
            if (isStyleBlock) {
              if (looksLikeNestedRule.call(this)) {
                children.push(consumeRule.call(this));
              } else {
                children.push(consumeDeclaration.call(this));
              }
            } else {
              children.push(consumeRule.call(this));
            }
        }
      }

      let unclosed = false;
      if (!this.eof) {
        this.eat(RightCurlyBracket);
      } else {
        unclosed = true;
      }

      return {
        type: "Block",
        loc: this.getLocation(start, this.tokenStart),
        children,
        unclosed,
      };
    },
  };

  return config;
});

const sliceNode = (source, node) => {
  if (!node?.loc) return "";
  return source.slice(node.loc.start.offset, node.loc.end.offset).trim();
};

const formatLayerSegments = (segments) =>
  segments.map((seg) => seg.replace(/\\/g, "\\\\").replace(/\./g, "\\.")).join(".");

const isJ3Layer = (segments) =>
  Array.isArray(segments) && segments.length >= 2 && segments[0] === "j3";

const isTokenLayer = (segments) =>
  Array.isArray(segments) && segments.length >= 2 && segments[0] === "j3" && segments[1] === "tokens";

const isAllowedTokenLayerSelector = (selectorNode) => {
  if (selectorNode.type !== "Selector") return false;
  const children = selectorNode.children.toArray();
  if (children.length !== 1) return false;
  const only = children[0];
  if (only.type === "PseudoClassSelector") {
    return only.children === null && ident.decode(only.name).toLowerCase() === "root";
  }
  if (only.type === "AttributeSelector") {
    if (only.name?.type !== "Identifier") return false;
    const attrName = ident.decode(only.name.name).toLowerCase();
    if (attrName !== "data-profile" && attrName !== "data-density") return false;
    if (only.matcher !== "=") return false;
    if (!only.value || (only.value.type !== "String" && only.value.type !== "Identifier")) {
      return false;
    }
    if (only.flags !== null) {
      const flag = ident.decode(only.flags).toLowerCase();
      if (flag !== "i" && flag !== "s") return false;
    }
    return true;
  }
  return false;
};

const inspectSelectorTree = (node, state) => {
  if (!node) return;
  switch (node.type) {
    case "SelectorList":
      for (const child of node.children) {
        inspectSelectorTree(child, state);
      }
      return;
    case "Selector":
      for (const child of node.children) {
        inspectSelectorTree(child, state);
      }
      return;
    case "ClassSelector":
      state.classes.push(ident.decode(node.name));
      return;
    case "NestingSelector":
      state.hasNesting = true;
      return;
    case "TypeSelector":
    case "IdSelector":
    case "AttributeSelector":
      return;
    case "Combinator":
      if (node.name !== " " && node.name !== ">" && node.name !== "+" && node.name !== "~") {
        state.unsupported.push(`combinator "${node.name}"`);
      }
      return;
    case "PseudoElementSelector":
      if (node.children !== null) {
        for (const child of node.children) {
          if (child.type === "Raw") {
            state.unsupported.push(`pseudo-element ::${ident.decode(node.name)}(${child.value})`);
          } else {
            inspectSelectorTree(child, state);
          }
        }
      }
      return;
    case "PseudoClassSelector": {
      const pseudoName = ident.decode(node.name).toLowerCase();
      if (node.children === null) return;
      const args = node.children.toArray();
      if (SELECTOR_LIST_PSEUDOS.has(pseudoName)) {
        if (args.length !== 1 || args[0].type !== "SelectorList") {
          state.unsupported.push(`pseudo-class :${pseudoName}(...)`);
          return;
        }
        inspectSelectorTree(args[0], state);
        return;
      }
      if (SINGLE_SELECTOR_PSEUDOS.has(pseudoName)) {
        if (args.length !== 1 || args[0].type !== "Selector") {
          state.unsupported.push(`pseudo-class :${pseudoName}(...)`);
          return;
        }
        inspectSelectorTree(args[0], state);
        return;
      }
      if (NTH_PSEUDOS.has(pseudoName)) {
        if (args.length !== 1 || args[0].type !== "Nth") {
          state.unsupported.push(`pseudo-class :${pseudoName}(...)`);
          return;
        }
        if (args[0].selector) {
          inspectSelectorTree(args[0].selector, state);
        }
        return;
      }
      if (NON_SELECTOR_FUNCTIONAL_PSEUDOS.has(pseudoName)) {
        if (args.length === 0 || args.some((c) => c.type === "Raw")) {
          state.unsupported.push(`pseudo-class :${pseudoName}(...)`);
        }
        return;
      }
      state.unsupported.push(`unsupported pseudo-class :${pseudoName}(...)`);
      return;
    }
    default:
      state.unsupported.push(`${node.type}`);
  }
};

const isCompoundPositivelyScoped = (compound, { allowNesting }) => {
  for (const node of compound) {
    if (node.type === "ClassSelector" && ident.decode(node.name).startsWith("j3-")) {
      return true;
    }
    if (node.type === "NestingSelector" && allowNesting) {
      return true;
    }
    if (node.type === "PseudoClassSelector" && node.children !== null) {
      const pseudoName = ident.decode(node.name).toLowerCase();
      if (SCOPING_LIST_PSEUDOS.has(pseudoName)) {
        const args = node.children.toArray();
        if (args.length === 1 && args[0].type === "SelectorList") {
          const branches = args[0].children.toArray();
          if (
            branches.length > 0 &&
            branches.every((branch) =>
              isSelectorPositivelyScoped(branch, { allowNesting, implicitNesting: false }),
            )
          ) {
            return true;
          }
        }
      }
    }
  }
  return false;
};

const selectorContainsNesting = (node) => {
  if (!node) return false;
  if (node.type === "NestingSelector") return true;
  if (node.children && typeof node.children[Symbol.iterator] === "function") {
    for (const child of node.children) {
      if (selectorContainsNesting(child)) return true;
    }
  }
  if (node.selector && selectorContainsNesting(node.selector)) return true;
  return false;
};

const isSelectorPositivelyScoped = (selectorNode, { allowNesting, implicitNesting }) => {
  if (selectorNode.type !== "Selector") return false;
  const children = selectorNode.children.toArray();
  if (children.length === 0) return false;

  const compounds = [];
  const combinators = [];
  let leadingCombinator = null;
  let current = [];

  for (const child of children) {
    if (child.type === "Combinator") {
      if (compounds.length === 0 && current.length === 0) {
        if (leadingCombinator !== null) return false;
        leadingCombinator = child.name;
      } else {
        compounds.push(current);
        combinators.push(child.name);
        current = [];
      }
    } else {
      current.push(child);
    }
  }
  if (current.length > 0) {
    compounds.push(current);
  } else {
    return false;
  }

  const hasNesting = selectorContainsNesting(selectorNode);
  if (leadingCombinator !== null) {
    if (!implicitNesting || hasNesting) return false;
    compounds.unshift([{ type: "NestingSelector" }]);
    combinators.unshift(leadingCombinator);
  } else if (implicitNesting && !hasNesting) {
    compounds.unshift([{ type: "NestingSelector" }]);
    combinators.unshift(" ");
  }

  // A selector chain C_0 op_0 C_1 ... op_{k-1} C_k guarantees the matched element
  // is a scoped element or a strict descendant of one iff either:
  // - the subject C_k is positively scoped, or
  // - some earlier C_i is positively scoped and op_i is ' ' or '>' (every subsequent
  //   descendant/child/sibling combinator stays strictly inside C_i's subtree).
  const lastIndex = compounds.length - 1;
  if (isCompoundPositivelyScoped(compounds[lastIndex], { allowNesting })) {
    return true;
  }
  for (let i = 0; i < lastIndex; i += 1) {
    if (
      (combinators[i] === " " || combinators[i] === ">") &&
      isCompoundPositivelyScoped(compounds[i], { allowNesting })
    ) {
      return true;
    }
  }
  return false;
};

const checkSelectorListNode = (
  source,
  selectorListNode,
  layer,
  violations,
  { context = "selector", allowNesting = false, implicitNesting = false } = {},
) => {
  const layerLabel = formatLayerSegments(layer);
  if (!selectorListNode || selectorListNode.type !== "SelectorList") {
    violations.push(
      `unparseable ${context} in @layer ${layerLabel}: ${sliceNode(source, selectorListNode) || "<empty>"}`,
    );
    return;
  }
  const selectors = selectorListNode.children.toArray();
  if (selectors.length === 0) {
    violations.push(`empty ${context} in @layer ${layerLabel}`);
    return;
  }

  const tokenLayer = isTokenLayer(layer);
  for (const selectorNode of selectors) {
    const selectorText = sliceNode(source, selectorNode);
    if (selectorNode.type !== "Selector") {
      violations.push(`unsupported ${context} in @layer ${layerLabel}: ${selectorText}`);
      continue;
    }

    if (tokenLayer) {
      if (!isAllowedTokenLayerSelector(selectorNode)) {
        violations.push(`disallowed ${context} in @layer ${layerLabel}: ${selectorText}`);
      }
      continue;
    }

    const inspection = { classes: [], hasNesting: false, unsupported: [] };
    inspectSelectorTree(selectorNode, inspection);

    if (inspection.unsupported.length > 0) {
      violations.push(
        `unsupported ${context} construct (${inspection.unsupported.join(", ")}) in @layer ${layerLabel}: ${selectorText}`,
      );
      continue;
    }

    const badClasses = inspection.classes.filter((name) => !name.startsWith("j3-"));
    if (badClasses.length > 0) {
      violations.push(
        `non-.j3- class (${badClasses.map((c) => `.${c}`).join(", ")}) in ${context}: ${selectorText}`,
      );
      continue;
    }

    if (!isSelectorPositivelyScoped(selectorNode, { allowNesting, implicitNesting })) {
      violations.push(`${context} lacks .j3- prefix in @layer ${layerLabel}: ${selectorText}`);
    }
  }
};

const mediaAlwaysApplies = (atruleNode) => {
  if (atruleNode.prelude === null) return true;
  if (atruleNode.prelude.type !== "AtrulePrelude") return false;
  const children = atruleNode.prelude.children.toArray();
  if (children.length !== 1 || children[0].type !== "MediaQueryList") return false;
  const queries = children[0].children.toArray();
  if (queries.length === 0) return true;
  return queries.some((q) => {
    if (q.type !== "MediaQuery") return false;
    if (q.condition !== null) return false;
    if (q.mediaType === null) return true;
    const mod = q.modifier === null ? null : ident.decode(q.modifier).toLowerCase();
    if (mod !== null && mod !== "only") return false;
    return ident.decode(q.mediaType).toLowerCase() === "all";
  });
};

const registerLayer = (layers, segments) => {
  const formatted = formatLayerSegments(segments);
  if (!layers.includes(formatted)) layers.push(formatted);
};

const checkImportAtrule = (source, node, ctx) => {
  const { layer, inStyleRule, inDescriptorBlock, canRegisterLayers, layers, violations, options } = ctx;
  const preludeText = sliceNode(source, node.prelude);

  if (layer !== null || inStyleRule || inDescriptorBlock) {
    violations.push(`disallowed nested @import: ${preludeText}`);
    return;
  }
  if (node.block !== null) {
    violations.push(`invalid @import with block: ${preludeText}`);
    return;
  }
  if (!node.prelude || node.prelude.type !== "AtrulePrelude") {
    violations.push(`invalid @import prelude: ${preludeText}`);
    return;
  }

  const children = node.prelude.children.toArray();
  if (children.length === 0 || (children[0].type !== "String" && children[0].type !== "Url")) {
    violations.push(`invalid @import target: ${preludeText}`);
    return;
  }

  const targetUrl = children[0].value.trim();
  if (/^(?:data|blob|javascript|vbscript):/i.test(targetUrl)) {
    violations.push(`disallowed @import URL: ${targetUrl}`);
    return;
  }
  if (/^(?:https?:)?\/\//i.test(targetUrl)) {
    violations.push(`disallowed remote @import URL: ${targetUrl}`);
    return;
  }

  let layerSegments = null;
  let hasCondition = false;
  for (let i = 1; i < children.length; i += 1) {
    const child = children[i];
    if (child.type === "Raw") {
      violations.push(`invalid @import modifier: ${child.value}`);
      return;
    }
    if (child.type === "Identifier") {
      if (ident.decode(child.name).toLowerCase() === "layer") {
        violations.push(`disallowed anonymous @import layer: ${preludeText}`);
        return;
      }
      violations.push(`unsupported @import modifier: ${sliceNode(source, child)}`);
      return;
    }
    if (child.type === "Function") {
      const fnName = ident.decode(child.name).toLowerCase();
      if (fnName === "layer") {
        const args = child.children.toArray();
        if (args.length !== 1 || args[0].type !== "Layer") {
          violations.push(`invalid @import layer(...): ${sliceNode(source, child)}`);
          return;
        }
        layerSegments = args[0].segments;
        if (!isJ3Layer(layerSegments)) {
          violations.push(
            `disallowed @import layer outside j3.*: ${formatLayerSegments(layerSegments)}`,
          );
          return;
        }
      } else if (fnName === "supports") {
        hasCondition = true;
      } else {
        violations.push(`unsupported @import function: ${sliceNode(source, child)}`);
        return;
      }
      continue;
    }
    if (child.type === "MediaQueryList") {
      hasCondition = true;
      continue;
    }
    violations.push(`unsupported @import construct (${child.type}): ${preludeText}`);
    return;
  }

  if (layerSegments === null && options.rejectUnlayeredImports) {
    violations.push(`@import lacks j3.* layer: ${targetUrl}`);
    return;
  }

  if (layerSegments !== null && canRegisterLayers && !hasCondition) {
    registerLayer(layers, layerSegments);
  }
};

const walkBlockChildren = (source, blockNode, ctx) => {
  if (!blockNode) return;
  if (blockNode.unclosed) {
    ctx.violations.push(`unclosed CSS block: ${sliceNode(source, blockNode).slice(0, 80)}`);
  }
  for (const child of blockNode.children) {
    walkNode(source, child, ctx);
  }
};

const walkNode = (source, node, ctx) => {
  const {
    layer,
    inStyleRule,
    inDescriptorBlock,
    inUnknownAtrule,
    canRegisterLayers,
    layers,
    violations,
  } = ctx;

  if (node.type === "Comment" || node.type === "CDO" || node.type === "CDC") {
    return;
  }

  if (node.type === "Raw") {
    violations.push(`unparseable CSS construct: ${node.value.trim()}`);
    return;
  }

  if (node.type === "Declaration") {
    if (!inStyleRule && !inDescriptorBlock && !inUnknownAtrule) {
      violations.push(`unexpected declaration outside style rule: ${sliceNode(source, node)}`);
    }
    return;
  }

  if (node.type === "Rule") {
    if (inDescriptorBlock) {
      violations.push(
        `unexpected rule inside @${inDescriptorBlock}: ${sliceNode(source, node.prelude)}`,
      );
      return;
    }
    if (!isJ3Layer(layer)) {
      violations.push(`unlayered rule outside @layer j3.*: ${sliceNode(source, node.prelude)}`);
    } else {
      checkSelectorListNode(source, node.prelude, layer, violations, {
        context: "selector",
        allowNesting: inStyleRule,
        implicitNesting: inStyleRule,
      });
    }
    walkBlockChildren(source, node.block, {
      ...ctx,
      inStyleRule: true,
      canRegisterLayers: false,
    });
    return;
  }

  if (node.type === "Atrule") {
    const atName = ident.decode(node.name).toLowerCase();

    if (atName === "layer") {
      if (inStyleRule || inDescriptorBlock) {
        violations.push(
          `disallowed @layer inside ${inDescriptorBlock ? `@${inDescriptorBlock}` : "style rule"}: ${sliceNode(source, node)}`,
        );
        if (node.block) {
          walkBlockChildren(source, node.block, {
            ...ctx,
            layer: null,
            canRegisterLayers: false,
          });
        }
        return;
      }

      if (node.block === null) {
        if (!node.prelude || node.prelude.type !== "AtrulePrelude") {
          violations.push(`invalid @layer statement prelude: ${sliceNode(source, node.prelude) || "<empty>"}`);
          return;
        }
        const preludeChildren = node.prelude.children.toArray();
        if (preludeChildren.length !== 1 || preludeChildren[0].type !== "LayerList") {
          violations.push(`invalid @layer statement prelude: ${sliceNode(source, node.prelude)}`);
          return;
        }
        const layerNodes = preludeChildren[0].children.toArray();
        if (layerNodes.length === 0 || layerNodes.some((n) => n.type !== "Layer")) {
          violations.push(`invalid @layer statement prelude: ${sliceNode(source, node.prelude)}`);
          return;
        }
        if (canRegisterLayers) {
          for (const layerNode of layerNodes) {
            const fullSegments = layer ? [...layer, ...layerNode.segments] : layerNode.segments;
            registerLayer(layers, fullSegments);
          }
        }
        return;
      }

      // @layer block
      if (node.prelude === null) {
        walkBlockChildren(source, node.block, {
          ...ctx,
          layer,
          inStyleRule: false,
          canRegisterLayers: false,
        });
        return;
      }

      if (node.prelude.type !== "AtrulePrelude") {
        violations.push(`invalid @layer block prelude: ${sliceNode(source, node.prelude)}`);
        walkBlockChildren(source, node.block, {
          ...ctx,
          layer: null,
          inStyleRule: false,
          canRegisterLayers: false,
        });
        return;
      }

      const preludeChildren = node.prelude.children.toArray();
      if (preludeChildren.length !== 1 || preludeChildren[0].type !== "LayerList") {
        violations.push(`invalid @layer block prelude: ${sliceNode(source, node.prelude)}`);
        walkBlockChildren(source, node.block, {
          ...ctx,
          layer: null,
          inStyleRule: false,
          canRegisterLayers: false,
        });
        return;
      }

      const layerNodes = preludeChildren[0].children.toArray();
      if (layerNodes.length !== 1 || layerNodes[0].type !== "Layer") {
        violations.push(`invalid @layer block prelude: ${sliceNode(source, node.prelude)}`);
        walkBlockChildren(source, node.block, {
          ...ctx,
          layer: null,
          inStyleRule: false,
          canRegisterLayers: false,
        });
        return;
      }

      const fullSegments = layer ? [...layer, ...layerNodes[0].segments] : layerNodes[0].segments;
      if (canRegisterLayers) {
        registerLayer(layers, fullSegments);
      }
      walkBlockChildren(source, node.block, {
        ...ctx,
        layer: fullSegments,
        inStyleRule: false,
        canRegisterLayers,
      });
      return;
    }

    if (atName === "scope") {
      if (inDescriptorBlock) {
        violations.push(`disallowed @scope inside @${inDescriptorBlock}`);
        return;
      }
      if (!isJ3Layer(layer)) {
        violations.push(`unlayered @scope outside @layer j3.*: ${sliceNode(source, node.prelude)}`);
      } else if (node.prelude !== null) {
        if (node.prelude.type !== "AtrulePrelude") {
          violations.push(`invalid @scope prelude: ${sliceNode(source, node.prelude)}`);
        } else {
          const preludeChildren = node.prelude.children.toArray();
          if (preludeChildren.length !== 1 || preludeChildren[0].type !== "Scope") {
            violations.push(`invalid @scope prelude: ${sliceNode(source, node.prelude)}`);
          } else {
            const scopeNode = preludeChildren[0];
            if (scopeNode.root !== null) {
              checkSelectorListNode(source, scopeNode.root, layer, violations, {
                context: "@scope selector",
                allowNesting: inStyleRule,
                implicitNesting: false,
              });
            }
            if (scopeNode.limit !== null) {
              checkSelectorListNode(source, scopeNode.limit, layer, violations, {
                context: "@scope selector",
                allowNesting: inStyleRule,
                implicitNesting: false,
              });
            }
          }
        }
      }
      if (node.block === null) {
        violations.push(`@scope requires a block: ${sliceNode(source, node)}`);
        return;
      }
      walkBlockChildren(source, node.block, {
        ...ctx,
        canRegisterLayers: false,
      });
      return;
    }

    if (atName === "import") {
      checkImportAtrule(source, node, ctx);
      return;
    }

    if (atName === "media") {
      if (inDescriptorBlock) {
        violations.push(`disallowed @media inside @${inDescriptorBlock}`);
        return;
      }
      const nextCanRegisterLayers = canRegisterLayers && !inStyleRule && mediaAlwaysApplies(node);
      if (node.block) {
        walkBlockChildren(source, node.block, {
          ...ctx,
          canRegisterLayers: nextCanRegisterLayers,
        });
      }
      return;
    }

    if (isKeyframesAtrule(atName)) {
      if (node.block) {
        if (node.block.unclosed) {
          violations.push(`unclosed @${atName} block`);
        }
        for (const child of node.block.children) {
          if (child.type === "Atrule") {
            violations.push(`disallowed at-rule inside @${atName}: ${sliceNode(source, child)}`);
          }
        }
      }
      return;
    }

    if (DESCRIPTOR_ONLY_ATRULES.has(atName)) {
      if (node.block) {
        walkBlockChildren(source, node.block, {
          ...ctx,
          inStyleRule: false,
          inDescriptorBlock: atName,
          canRegisterLayers: false,
        });
      }
      return;
    }

    if (atName === "charset" || atName === "namespace") {
      if (node.block) {
        violations.push(`@${atName} must not have a block`);
      }
      return;
    }

    if (
      atName === "supports" ||
      atName === "container" ||
      atName === "starting-style" ||
      atName === "document" ||
      atName === "-moz-document"
    ) {
      if (inDescriptorBlock) {
        violations.push(`disallowed @${atName} inside @${inDescriptorBlock}`);
        return;
      }
      if (node.block) {
        walkBlockChildren(source, node.block, {
          ...ctx,
          canRegisterLayers: false,
        });
      }
      return;
    }

    if (atName === "nest") {
      violations.push(`unsupported deprecated @nest rule: ${sliceNode(source, node.prelude)}`);
      if (node.block) {
        walkBlockChildren(source, node.block, {
          ...ctx,
          inStyleRule: true,
          canRegisterLayers: false,
        });
      }
      return;
    }

    // Unknown at-rule (e.g. @future): never credit layers, never mask following rules,
    // and still inspect any nested rules inside its block.
    if (node.block) {
      walkBlockChildren(source, node.block, {
        ...ctx,
        inUnknownAtrule: true,
        canRegisterLayers: false,
      });
    }
    return;
  }

  violations.push(`unsupported CSS AST node (${node.type}): ${sliceNode(source, node)}`);
};

const analyzeSinglePass = (css, options = {}) => {
  const source = normalizeComments(css);
  const ast = cssParser.parse(source, {
    positions: true,
    parseCustomProperty: false,
  });
  const layers = [];
  const violations = [];
  const ctx = {
    layer: null,
    inStyleRule: false,
    inDescriptorBlock: null,
    inUnknownAtrule: false,
    canRegisterLayers: true,
    layers,
    violations,
    options,
  };
  for (const child of ast.children) {
    walkNode(source, child, ctx);
  }
  return { layers, violations: [...new Set(violations)] };
};

const normalizeWithLightningCss = (css) => {
  try {
    return lightningTransform({
      filename: "input.css",
      code: Buffer.from(css),
      minify: false,
      errorRecovery: true,
    }).code.toString("utf8");
  } catch {
    return null;
  }
};

/* Validates a shipped @j3w1/ui stylesheet:
   - Every rule and @scope lives inside a j3.* cascade layer (no unlayered rules).
   - Inside @layer j3.tokens, only :root and [data-profile]/[data-density] token
     scopes appear (no class or element selectors).
   - Inside @layer j3.base and @layer j3.components (and any other non-token layer),
     every rule selector and @scope root/limit selector positively scopes to .j3-*
     (or nested `&` without escaping the parent) and carries no unprefixed class selector. */
export const findPrefixViolations = (css, options = {}) => {
  const sourceResult = analyzeSinglePass(css, options);
  const normalized = normalizeWithLightningCss(css);
  if (normalized === null) {
    return sourceResult.violations;
  }
  const normalizedResult = analyzeSinglePass(normalized, options);
  return [...new Set([...sourceResult.violations, ...normalizedResult.violations])];
};

export const collectLayers = (css) => analyzeSinglePass(css).layers;

test("packages/ui/src/styles/index.css uses @layer j3.* in order, .j3- prefixes on every selector, inactive-window selection, and zero colour literals", async () => {
  const css = await readText("packages/ui/src/styles/index.css");
  assert.deepEqual(collectLayers(css), EXPECTED_LAYERS);
  assert.deepEqual(findPrefixViolations(css), []);
  assert.match(css, /var\(--selection-inactive\)/, "index.css must include inactive-window selection using --selection-inactive");
  const literals = [...css.matchAll(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/gi)].map((m) => m[0]);
  assert.deepEqual(literals, [], `source stylesheet must not contain raw colour literals: ${literals.join(", ")}`);
});

test("generated token stylesheets are fully layered inside @layer j3.tokens", async () => {
  for (const rel of ["exports/tokens.css", "site/src/styles/tokens.generated.css"]) {
    const css = await readText(rel);
    assert.deepEqual(collectLayers(css), ["j3.tokens"], `${rel} layers`);
    assert.deepEqual(findPrefixViolations(css), [], `${rel} violations`);
  }
});

const distStylesPath = "packages/ui/dist/styles.css";
const distTokensPath = "packages/ui/dist/tokens.css";
const hasDistStyles = existsSync(path.join(repoRoot, distStylesPath));
const hasDistTokens = existsSync(path.join(repoRoot, distTokensPath));
test(
  "built packages/ui/dist/styles.css and dist/tokens.css preserve @layer j3.* order and .j3- prefix across every selector",
  { skip: (!hasDistStyles || !hasDistTokens) && !process.env.REQUIRE_UI_DIST ? "build @j3w1/ui first" : false },
  async () => {
    const stylesCss = await readText(distStylesPath);
    assert.deepEqual(collectLayers(stylesCss), EXPECTED_LAYERS);
    assert.deepEqual(findPrefixViolations(stylesCss, { rejectUnlayeredImports: true }), []);

    const tokensCss = await readText(distTokensPath);
    assert.deepEqual(collectLayers(tokensCss), ["j3.tokens"]);
    assert.deepEqual(findPrefixViolations(tokensCss, { rejectUnlayeredImports: true }), []);
    const emptyForeignTokensViolations = findPrefixViolations(
      `${tokensCss}\n@layer j3.tokens { .foreign { /* reserved */ } }\n`,
    );
    assert.ok(
      emptyForeignTokensViolations.length > 0,
      "rejects empty-body .foreign rule appended to dist/tokens.css",
    );
    assert.ok(
      emptyForeignTokensViolations.some((v) => v.includes(".foreign")),
      "flags .foreign when empty-body rule is appended to dist/tokens.css",
    );

    const escapedScopeSnippet =
      "@layer j3.tokens { @\\73 cope (:root) { :root { --x: @\\3b foo; } } .foreign {} }";
    for (const [label, baseCss] of [
      ["dist/tokens.css", tokensCss],
      ["dist/styles.css", stylesCss],
    ]) {
      const violations = findPrefixViolations(`${baseCss}\n${escapedScopeSnippet}\n`);
      assert.ok(
        violations.length > 0,
        `rejects escaped @scope + custom-property + empty .foreign appended to ${label}`,
      );
      assert.ok(
        violations.some((v) => v.includes(".foreign")),
        `flags .foreign when escaped @scope + custom-property + empty .foreign is appended to ${label}`,
      );
    }

    // Defect 1: comments inside selectors (on copies of dist/styles.css and dist/tokens.css)
    const commentForeignRule = findPrefixViolations(
      `${stylesCss}\n@layer j3.components { .j3-a./**/foreign { color: red } }\n`,
    );
    assert.ok(
      commentForeignRule.some((v) => v.includes(".foreign")),
      "rejects .j3-a./**/foreign appended to dist/styles.css",
    );
    const commentForeignScope = findPrefixViolations(
      `${stylesCss}\n@layer j3.components { @scope (.j3-a./**/foreign) { .j3-b { color: red } } }\n`,
    );
    assert.ok(
      commentForeignScope.some((v) => v.includes(".foreign")),
      "rejects @scope (.j3-a./**/foreign) appended to dist/styles.css",
    );
    assert.deepEqual(
      findPrefixViolations(`${stylesCss}\n@layer j3.components { ./**/j3-a { color: var(--x) } }\n`),
      [],
      "allows valid ./**/j3-a appended to dist/styles.css",
    );
    assert.deepEqual(
      findPrefixViolations(`${tokensCss}\n@layer j3.tokens { :/**/root { --x: 1 } }\n`),
      [],
      "allows valid :/**/root appended to dist/tokens.css",
    );

    // Defect 2: comment inside @layer name (on copy of dist/styles.css)
    const commentLayerPrepended = `@layer j3/**/.components;\n${stylesCss}`;
    assert.notDeepEqual(
      collectLayers(commentLayerPrepended),
      EXPECTED_LAYERS,
      "prepended @layer j3/**/.components; breaks expected layer order",
    );
    assert.deepEqual(
      collectLayers(commentLayerPrepended),
      ["j3.components", "j3.tokens", "j3.base"],
      "prepended @layer j3/**/.components; registers j3.components first",
    );
    assert.deepEqual(
      findPrefixViolations(`${stylesCss}\n@layer j3/**/.components { .j3-a { color: var(--x) } }\n`),
      [],
      "@layer j3/**/.components block does not false-positive as unlayered",
    );

    // Defect 3: escaped dot in @layer name (on copy of dist/tokens.css and dist/styles.css)
    for (const [label, baseCss] of [
      ["dist/tokens.css", tokensCss],
      ["dist/styles.css", stylesCss],
    ]) {
      const escapedDotLayer = `${baseCss}\n@layer j3\\.tokens { :root { --x: 1 } }\n`;
      assert.ok(
        findPrefixViolations(escapedDotLayer).length > 0,
        `rejects @layer j3\\.tokens { :root { --x: 1 } } appended to ${label}`,
      );
      assert.ok(
        collectLayers(escapedDotLayer).includes("j3\\.tokens"),
        `treats @layer j3\\.tokens as separate top-level layer on ${label}`,
      );
    }

    // Defect 4: nested selectors with explicit `&` (on copy of dist/styles.css)
    for (const badNested of [":not(&)", ":is(&, button)", ":where(&, button)"]) {
      const nestedViolations = findPrefixViolations(
        `${stylesCss}\n@layer j3.components { .j3-parent { ${badNested} { color: red } } }\n`,
      );
      assert.ok(
        nestedViolations.length > 0,
        `rejects nested ${badNested} inside .j3-parent appended to dist/styles.css`,
      );
    }
    assert.deepEqual(
      findPrefixViolations(
        `${stylesCss}\n@layer j3.components { .j3-parent { &.j3-leaf { color: var(--x) } & .j3-leaf { color: var(--x) } } }\n`,
      ),
      [],
      "allows &.j3-leaf and & .j3-leaf nesting appended to dist/styles.css",
    );

    // Defect 5: rejected/invalid @layer statements credit nothing (prepended to dist/styles.css)
    for (const invalidLayerStmt of [
      "@layer j3.tokens, j3.base, j3.components, ; @layer j3.components;",
      "@layer j3.tokens, j3.base, j3.components, !; @layer j3.components;",
      "@layer j3.tokens, j3.base, j3.components!; @layer j3.components;",
    ]) {
      const prepended = `${invalidLayerStmt}\n${stylesCss}`;
      assert.deepEqual(
        collectLayers(prepended),
        ["j3.components", "j3.tokens", "j3.base"],
        `invalid @layer statement credits nothing: ${invalidLayerStmt}`,
      );
      assert.ok(
        findPrefixViolations(prepended).length > 0,
        `fails closed on invalid @layer statement: ${invalidLayerStmt}`,
      );
    }

    // Defect 6: @layer inside ignored/non-applying content credits nothing (prepended to dist/styles.css)
    const mediaNotAllPrepended = `@media not all { @layer j3.tokens, j3.base, j3.components; } @layer j3.components;\n${stylesCss}`;
    assert.deepEqual(
      collectLayers(mediaNotAllPrepended),
      ["j3.components", "j3.tokens", "j3.base"],
      "@media not all { @layer ... } credits nothing to layer order",
    );
    const fontFacePrepended = `@font-face { @layer j3.tokens, j3.base, j3.components; } @layer j3.components;\n${stylesCss}`;
    assert.deepEqual(
      collectLayers(fontFacePrepended),
      ["j3.components", "j3.tokens", "j3.base"],
      "@font-face { @layer ... } credits nothing to layer order",
    );
    assert.ok(
      findPrefixViolations(fontFacePrepended).length > 0,
      "rejects @layer nested inside @font-face",
    );
  },
);

test("the .j3- prefix guard is selector-aware (escapes, non-ASCII identifiers, attribute values) and rejects unlayered or unprefixed rules", () => {
  assert.ok(findPrefixViolations(".j3-button { color: red; }").length > 0, "rejects unlayered rule");
  assert.ok(findPrefixViolations("@layer j3.components { .button { color: red; } }").length > 0, "rejects .button");
  assert.ok(findPrefixViolations("@layer j3.components { button { color: red; } }").length > 0, "rejects bare element");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button .label { color: red; } }").length > 0, "rejects unprefixed descendant class");
  assert.ok(findPrefixViolations("@layer j3.base { .j3-ok, .bad { color: red; } }").length > 0, "rejects unprefixed class in list");
  assert.ok(findPrefixViolations("@layer j3.tokens { .button { --x: 1; } }").length > 0, "rejects class inside j3.tokens");
  const emptyTokenLayerRule = findPrefixViolations("@layer j3.tokens { .foreign { /* reserved */ } }");
  assert.ok(emptyTokenLayerRule.length > 0, "rejects empty-body .foreign rule inside @layer j3.tokens");
  assert.ok(
    emptyTokenLayerRule.some((v) => v.includes(".foreign")),
    "flags .foreign in empty-body rule inside @layer j3.tokens",
  );
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.\\62 ad { color: red; } }").length > 0, "rejects CSS hex-escaped unprefixed class chained after .j3-button");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.\\31 23 { color: red; } }").length > 0, "rejects CSS numeric-escaped unprefixed class");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.foo\\:bar { color: red; } }").length > 0, "rejects escaped-punctuation unprefixed class");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.按钮 { color: red; } }").length > 0, "rejects non-ASCII unprefixed class chained after .j3-button");
  assert.ok(findPrefixViolations("@layer j3.components { .j3-button.café { color: red; } }").length > 0, "rejects Latin-extended non-ASCII unprefixed class");
  assert.deepEqual(
    findPrefixViolations('@layer j3.components { .j3-button[data-file="report.csv"][href="https://example.test/a.b"] { color: var(--x); } }'),
    [],
    "allows dots inside attribute values",
  );
  assert.deepEqual(
    findPrefixViolations('@layer j3.components { .j3-button[data-x="a]b.c"] { color: var(--x); } }'),
    [],
    "allows closing brackets and dots inside quoted attribute values",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { .\\6a 3-button.j3-按钮 { color: var(--x); } }"),
    [],
    "allows CSS-escaped .j3- class and non-ASCII suffix on .j3- class",
  );
  const scopeBoth = findPrefixViolations(
    "@layer j3.components { @scope (.foreign) to (.also-foreign) { .j3-button { color: red } } }",
  );
  assert.equal(scopeBoth.length, 2, "flags both @scope root and limit foreign selectors");
  assert.ok(scopeBoth.some((v) => v.includes(".foreign")), "flags @scope root .foreign");
  assert.ok(scopeBoth.some((v) => v.includes(".also-foreign")), "flags @scope limit .also-foreign");
  const escapedScope = findPrefixViolations(
    "@layer j3.components { @sc\\ope (.foreign) to (.also-foreign) { .j3-button { color: red } } }",
  );
  assert.equal(escapedScope.length, 2, "flags both root and limit foreign selectors on escaped @sc\\ope");
  assert.ok(escapedScope.some((v) => v.includes(".foreign")), "flags escaped @sc\\ope root .foreign");
  assert.ok(escapedScope.some((v) => v.includes(".also-foreign")), "flags escaped @sc\\ope limit .also-foreign");
  const hexEscapedScope = findPrefixViolations(
    "@layer j3.components { @SC\\4f PE (.foreign) to (.also-foreign) { .j3-button { color: red } } }",
  );
  assert.equal(hexEscapedScope.length, 2, "flags both root and limit foreign selectors on hex-escaped @SC\\4f PE");
  assert.ok(hexEscapedScope.some((v) => v.includes(".foreign")), "flags hex-escaped @scope root .foreign");
  assert.ok(hexEscapedScope.some((v) => v.includes(".also-foreign")), "flags hex-escaped @scope limit .also-foreign");
  assert.ok(
    findPrefixViolations("@layer j3.components { @scope (.j3-card) to (.also-foreign) { .j3-button { color: red } } }").length > 0,
    "rejects foreign @scope limit selector",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { @scope to (.also-foreign) { .j3-button { color: red } } }").length > 0,
    "rejects foreign @scope limit selector without explicit root",
  );
  const commentSeparatedLimitScope = findPrefixViolations(
    "@layer j3.components { @scop\\65\t/**/to (.foreign) { .j3-button { color: red } } }",
  );
  assert.equal(commentSeparatedLimitScope.length, 1, "flags foreign limit selector on @scop\\65\\t/**/to");
  assert.ok(
    commentSeparatedLimitScope.some((v) => v.includes(".foreign")),
    "flags .foreign on escaped comment-separated limit-only @scope",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { @sc\\6f\t/**/pe (.foreign) { .j3-button { color: red } } }"),
    [],
    "does not false-match @sc\\6f\\t/**/pe as @scope",
  );
  const escapedLimitOnlyScope = findPrefixViolations(
    "@layer j3.components { @sc\\ope to (.foreign) { .j3-button { color: red } } }",
  );
  assert.equal(escapedLimitOnlyScope.length, 1, "flags foreign limit selector on limit-only escaped @sc\\ope to");
  assert.ok(
    escapedLimitOnlyScope.some((v) => v.includes(".foreign")),
    "flags .foreign on limit-only escaped @sc\\ope to",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { @\\73 cope (.j3-root) to (.j3-limit) { .j3-button {} } }"),
    [],
    "handles leading-escaped @\\73 cope with .j3- root and limit without throwing",
  );
  const leadingEscapedForeignScope = findPrefixViolations(
    "@layer j3.components { @\\73 cope (.foreign) to (.also-foreign) { .j3-button {} } }",
  );
  assert.equal(leadingEscapedForeignScope.length, 2, "flags both foreign selectors on leading-escaped @\\73 cope");
  assert.ok(leadingEscapedForeignScope.some((v) => v.includes(".foreign")), "flags leading-escaped @scope root .foreign");
  assert.ok(
    leadingEscapedForeignScope.some((v) => v.includes(".also-foreign")),
    "flags leading-escaped @scope limit .also-foreign",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { @scope (.j3-card) to (.j3-nested) { .j3-button { color: var(--x); } } }"),
    [],
    "allows .j3- prefixed @scope root and limit selectors",
  );
  assert.deepEqual(findPrefixViolations("@layer j3.tokens { :root { --x: 1; } } @layer j3.components { .j3-button:hover { color: var(--x); } }"), []);

  // Issue #136 case 1: escaped at-keyword inside a custom-property value plus an empty unprefixed rule
  const escapedCustomPropForeign = findPrefixViolations(
    "@layer j3.tokens { @\\73 cope (:root) { :root { --x: @\\3b foo; } } .foreign {} }",
  );
  assert.ok(
    escapedCustomPropForeign.length > 0,
    "rejects empty .foreign after escaped @scope with escaped at-keyword in custom property",
  );
  assert.ok(
    escapedCustomPropForeign.some((v) => v.includes(".foreign")),
    "flags .foreign after escaped @scope with escaped at-keyword in custom property",
  );

  // Issue #136 case 2: valid CSS that previously false-positived
  const uppercaseLayerCss = "@LAYER j3.components { .j3-button {} }";
  assert.deepEqual(collectLayers(uppercaseLayerCss), ["j3.components"], "recognizes case-insensitive @LAYER");
  assert.deepEqual(findPrefixViolations(uppercaseLayerCss), [], "allows valid empty .j3-button in uppercase @LAYER");
  assert.deepEqual(
    collectLayers("@LAYER j3.tokens, j3.base, j3.components;"),
    EXPECTED_LAYERS,
    "recognizes case-insensitive @LAYER statement list",
  );
  assert.deepEqual(
    findPrefixViolations('@layer j3.tokens { [data-density = "compact"] { --x: 1; } }'),
    [],
    'allows whitespace around = in [data-density = "compact"] inside @layer j3.tokens',
  );
  assert.deepEqual(
    findPrefixViolations(
      '@layer j3.tokens { [data-profile = "default"] { --x: 1; } [data-density /* comment */ = "comfortable"] { --y: 2; } }',
    ),
    [],
    "allows whitespace and comments around = in data-profile/data-density selectors inside @layer j3.tokens",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.tokens { :root { --x: { .not-a-rule {} }; } }"),
    [],
    "does not treat braced custom-property values as nested rules",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { .j3-button { &:hover { color: var(--x); } } }"),
    [],
    "allows nested &:hover inside a .j3- prefixed rule",
  );

  // Nested rules and escaped/nested @layer edge cases
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-button { .bad {} } }").some((v) => v.includes(".bad")),
    "flags unprefixed nested rule inside .j3- rule",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-button { @media (hover: hover) { .bad {} } } }").some((v) =>
      v.includes(".bad"),
    ),
    "flags unprefixed rule inside @media nested in .j3- rule",
  );
  assert.ok(
    findPrefixViolations("@\\6c ayer j3.components { .bad {} }").some((v) => v.includes(".bad")),
    "flags unprefixed rule inside escaped @\\6c ayer",
  );
  assert.ok(
    findPrefixViolations("@layer j3 { @layer components { .bad {} } }").some((v) => v.includes(".bad")),
    "flags unprefixed rule inside nested @layer j3 { @layer components { ... } }",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3 { @layer components { .j3-button {} } }"),
    [],
    "allows .j3- rule inside nested @layer j3 { @layer components { ... } }",
  );
});

test("prefix guard closes a2 defects, advisory cases, and adversarial edge cases", () => {
  // Advisory 1: @import restrictions
  assert.ok(
    findPrefixViolations('@import "data:text/css,body{color:red}";').length > 0,
    "rejects @import with data: string URL",
  );
  assert.ok(
    findPrefixViolations('@import url("data:text/css,.bad{}") layer(j3.components);').length > 0,
    "rejects @import with data: url() even with layer(j3.components)",
  );
  assert.ok(
    findPrefixViolations('@import "https://example.test/evil.css";').length > 0,
    "rejects remote @import URL",
  );
  assert.ok(
    findPrefixViolations('@import "other.css" layer(foreign);').length > 0,
    "rejects @import targeting non-j3.* layer",
  );
  assert.ok(
    findPrefixViolations('@import "other.css" layer;').length > 0,
    "rejects @import with anonymous layer",
  );
  assert.ok(
    findPrefixViolations('@import "other.css";', { rejectUnlayeredImports: true }).length > 0,
    "rejects unlayered @import when rejectUnlayeredImports is enabled",
  );
  assert.deepEqual(
    findPrefixViolations('@import "./part.css" layer(j3.base);'),
    [],
    "allows relative @import with j3.* layer",
  );
  assert.deepEqual(
    collectLayers('@import "./part.css" layer(j3.base);'),
    ["j3.base"],
    "registers layer from unconditional @import layer(j3.*)",
  );

  // Advisory 2: unknown at-rule blocks (@future { ... }) must not mask following rules/declarations
  assert.ok(
    findPrefixViolations("@layer j3.components { @future { foo: bar } .bad { color: red } }").some((v) =>
      v.includes(".bad"),
    ),
    "unknown @future { foo: bar } does not mask following .bad rule",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-a { @future { foo: bar } .bad { color: red } } }").some((v) =>
      v.includes(".bad"),
    ),
    "unknown @future inside style rule does not mask following nested .bad rule",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { @future { .bad {} } }").some((v) => v.includes(".bad")),
    "unknown @future block still inspects rules inside it",
  );

  // Advisory 3: @scope (&) inside a prefixed parent passes, while outside fails
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { .j3-parent { @scope (&) { .j3-child { color: var(--x) } } } }"),
    [],
    "allows @scope (&) inside a .j3- prefixed parent",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { @scope (&) { .j3-child { color: red } } }").length > 0,
    "rejects top-level @scope (&) outside a style rule",
  );

  // Adversarial 1: escaped at-rule names (@\6d edia, @\66 ont-face, @\69 mport, @\6c ayer)
  assert.deepEqual(
    collectLayers("@\\6d edia not all { @\\6c ayer j3.tokens, j3.base, j3.components; } @layer j3.components;"),
    ["j3.components"],
    "escaped @\\6d edia not all with escaped @\\6c ayer credits nothing",
  );
  assert.deepEqual(
    collectLayers("@\\66 ont-face { @\\6c ayer j3.tokens, j3.base, j3.components; } @layer j3.components;"),
    ["j3.components"],
    "escaped @\\66 ont-face with escaped @\\6c ayer credits nothing",
  );
  assert.ok(
    findPrefixViolations('@\\69 mport "data:text/css,body{color:red}";').length > 0,
    "rejects escaped @\\69 mport with data: URL",
  );

  // Adversarial 2: escaped functional pseudo-classes in nested rules
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-parent { :\\6e ot(&) { color: red } } }").length > 0,
    "rejects escaped :\\6e ot(&) nested inside .j3-parent",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-parent { :\\69 s(&, button) { color: red } } }").length > 0,
    "rejects escaped :\\69 s(&, button) nested inside .j3-parent",
  );

  // Adversarial 3: unclosed blocks and stray closing braces
  const unclosedBad = findPrefixViolations("@layer j3.components { .bad { color: red");
  assert.ok(unclosedBad.some((v) => v.includes(".bad")), "flags .bad inside unclosed block");
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-a { color: red").length > 0,
    "fails closed on unclosed block even with prefixed selector",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-a {} } } .bad {}").length > 0,
    "rejects stray closing brace followed by .bad rule",
  );

  // Adversarial 4: empty unprefixed rules at every depth
  for (const [label, css] of [
    ["top-level", "button {}"],
    ["@layer j3.components", "@layer j3.components { button {} }"],
    ["@layer j3.tokens", "@layer j3.tokens { div {} }"],
    ["@media inside layer", "@layer j3.components { @media (hover: hover) { .bad {} } }"],
    ["@scope inside layer", "@layer j3.components { @scope (.j3-card) { button {} } }"],
    ["nested inside .j3-parent", "@layer j3.components { .j3-parent { :not(&) {} } }"],
    ["deeply nested @media inside .j3-parent", "@layer j3.components { .j3-parent { @media screen { :is(&, button) {} } } }"],
  ]) {
    assert.ok(
      findPrefixViolations(css).length > 0,
      `rejects empty unprefixed rule at depth: ${label}`,
    );
  }

  // Adversarial 5: selector lists with one unprefixed member
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-a, button, .j3-b { color: red } }").length > 0,
    "rejects selector list with bare element member",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { :is(.j3-a, button) { color: red } }").length > 0,
    "rejects :is() selector list with unscoped member",
  );
  assert.ok(
    findPrefixViolations("@layer j3.tokens { :root, [data-density=\"compact\"], body { --x: 1 } }").length > 0,
    "rejects token layer selector list with disallowed member",
  );

  // Adversarial 6: strings and url() containing braces
  assert.deepEqual(
    findPrefixViolations(
      '@layer j3.components { .j3-a { content: "{ .bad {} }"; background: url("https://example.test/{.bad{}}"); } }',
    ),
    [],
    "does not misparse braces inside quoted strings or quoted url()",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { .j3-a { background: url(foo{bar}); } }"),
    [],
    "does not misparse braces inside unquoted url()",
  );
  assert.ok(
    findPrefixViolations(
      '@layer j3.components { .j3-a { content: "}"; background: url(foo{bar}); } .bad {} }',
    ).some((v) => v.includes(".bad")),
    "still catches .bad following strings and url() containing braces",
  );

  // Adversarial 7: top-level `&`, `:has()`, `:not()`, and sibling escape combinators
  assert.ok(
    findPrefixViolations("@layer j3.components { & { color: red } }").length > 0,
    "rejects top-level & outside a style rule",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-parent { :has(&) { color: red } } }").length > 0,
    "rejects nested :has(&) which matches ancestors outside .j3-parent",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { :not(.j3-button) { color: red } }").length > 0,
    "rejects top-level :not(.j3-button)",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-parent { + button { color: red } } }").length > 0,
    "rejects nested + button sibling combinator escaping .j3-parent",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-parent { & ~ button { color: red } } }").length > 0,
    "rejects nested & ~ button sibling combinator escaping .j3-parent",
  );
  assert.deepEqual(
    findPrefixViolations("@layer j3.components { .j3-a + .j3-b { color: var(--x) } }"),
    [],
    "allows sibling combinator when subject is .j3- prefixed",
  );

  // Adversarial 8: malformed @layer preludes and non-applying wrappers
  assert.deepEqual(
    collectLayers("@layer j3.base, j3.components { .j3-a {} }"),
    [],
    "invalid comma-list @layer block credits nothing",
  );
  assert.ok(
    findPrefixViolations("@layer j3.base, j3.components { .j3-a {} }").length > 0,
    "fails closed on comma-list @layer block",
  );
  assert.deepEqual(
    collectLayers("@layer j3 .components; @layer j3. components; @layer j3/**/components;"),
    [],
    "whitespace or token-separating comment inside @layer name credits nothing",
  );
  assert.deepEqual(
    collectLayers("@supports (display: grid) { @layer j3.tokens, j3.base, j3.components; } @layer j3.components;"),
    ["j3.components"],
    "@supports-wrapped @layer credits nothing to guaranteed layer order",
  );
  assert.deepEqual(
    collectLayers("@keyframes spin { @layer j3.tokens, j3.base, j3.components; } @layer j3.components;"),
    ["j3.components"],
    "@keyframes-wrapped @layer credits nothing",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-a { @layer j3.base { .j3-b {} } } }").length > 0,
    "rejects @layer nested inside a style rule",
  );
  assert.ok(
    findPrefixViolations("@layer j3.tokens\\.sub { :root { --x: 1 } }").length > 0,
    "rejects escaped dot in second segment of @layer j3.tokens\\.sub",
  );

  // Adversarial 9: fail-closed on unsupported functional pseudo-class and :nth-child(... of .bad)
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-a:future(.bad) { color: red } }").length > 0,
    "fails closed on unsupported functional pseudo-class",
  );
  assert.ok(
    findPrefixViolations("@layer j3.components { .j3-a:nth-child(2n of .bad) { color: red } }").some((v) =>
      v.includes(".bad"),
    ),
    "rejects unprefixed class inside :nth-child(... of .bad)",
  );

  // Adversarial 10: escaped `to` keyword in @scope
  assert.ok(
    findPrefixViolations("@layer j3.components { @scope (.j3-a) \\74 o (.foreign) { .j3-b {} } }").some((v) =>
      v.includes(".foreign"),
    ),
    "flags foreign limit selector with escaped \\74 o keyword in @scope",
  );
});
