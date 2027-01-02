<script setup lang="ts">
import { computed, h, inject, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, provide, ref, useId, watch, type ComponentPublicInstance } from "vue";
import { J3_CONFIG_KEY, resolveConfig, selectionKey, useJ3Config, useSelectable, type J3Selectable } from "../config";
import { matches } from "../metadata/display";
import { numberText } from "../metadata/number-field";
import type { J3SelectItem } from "../metadata/select";
import {
  dependsOnOff,
  settingsItems,
  settingsPanelDefaults,
  settingsSections,
  type J3SettingsAction,
  type J3SettingsOption,
  type J3SettingsPanelEvents,
  type J3SettingsPanelProps,
  type J3SettingsPanelSlots,
  type J3SettingsRow,
  type J3SettingsValue,
} from "../metadata/settings-panel";
import { externalLinkChildren } from "../primitives/external-link";
import { linkAttrs } from "../primitives/url";
import J3Button from "./J3Button.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3Disclosure from "./J3Disclosure.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3Icon from "./J3Icon.vue";
import J3ListRow from "./J3ListRow.vue";
import J3Match from "./J3Match.vue";
import J3Menu from "./J3Menu.vue";
import J3Panel from "./J3Panel.vue";
import J3SearchField from "./J3SearchField.vue";
import J3Segmented from "./J3Segmented.vue";
import J3Select from "./J3Select.vue";
import J3Switch from "./J3Switch.vue";
import J3TextField from "./J3TextField.vue";
import J3TimePicker from "./J3TimePicker.vue";

export type {
  J3SettingsAction,
  J3SettingsChange,
  J3SettingsControl,
  J3SettingsFooterLink,
  J3SettingsItem,
  J3SettingsOption,
  J3SettingsPanelEvents,
  J3SettingsPanelProps,
  J3SettingsPanelSlots,
  J3SettingsRow,
  J3SettingsSection,
  J3SettingsValue,
} from "../metadata/settings-panel";

defineOptions({ name: "J3SettingsPanel" });
const props = withDefaults(defineProps<J3SettingsPanelProps>(), settingsPanelDefaults);
const emit = defineEmits<J3SettingsPanelEvents>();
const slots = defineSlots<J3SettingsPanelSlots>();

const config = useJ3Config();
const outerSelection = inject(selectionKey, null);
provide(selectionKey, computed<J3Selectable | undefined>(() => props.selectable ?? outerSelection?.value));
provide(J3_CONFIG_KEY, computed(() =>
  props.selectable === undefined ? config.value : resolveConfig(config.value, { selectable: props.selectable })));
const resolvedSelectable = useSelectable("content", () => props.selectable);
const uid = useId();

const ACTIONS = ["Configure", "Disable", "Remove"] as const;
const SAVED_MS = 1600;
// Kit-owned inline glyphs (A278): the default settings gear, the sort arrow and the actions dots.
const GLYPHS = {
  gear: "M6.98 3.58L7.07 1.8L8.93 1.8L9.02 3.58L10.4 4.16L11.73 2.96L13.04 4.27L11.84 5.6L12.42 6.98L14.2 7.07L14.2 8.93L12.42 9.02L11.84 10.4L13.04 11.73L11.73 13.04L10.4 11.84L9.02 12.42L8.93 14.2L7.07 14.2L6.98 12.42L5.6 11.84L4.27 13.04L2.96 11.73L4.16 10.4L3.58 9.02L1.8 8.93L1.8 7.07L3.58 6.98L4.16 5.6L2.96 4.27L4.27 2.96L5.6 4.16ZM10 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  down: "M4.5 6.2L8 9.8l3.5-3.6",
  up: "M4.5 9.8L8 6.2l3.5 3.6",
  more: "M2.4 8a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0-2.2 0M6.9 8a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0-2.2 0M11.4 8a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0-2.2 0",
};
const Glyph = ({ name, size }: { name: keyof typeof GLYPHS; size: number }) => h("svg", {
  viewBox: "0 0 16 16", width: size, height: size, fill: "none", stroke: "currentColor", "stroke-width": 1.35,
  "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false",
}, [h("path", { d: GLYPHS[name] })]);
Glyph.props = ["name", "size"];

const root = ref<HTMLElement | ComponentPublicInstance | null>(null);
const nav = ref<HTMLElement | null>(null);
const back = ref<HTMLElement | null>(null);
const bar = ref<HTMLElement | null>(null);

const sections = computed(() => settingsSections(props.sections));
const simple = computed(() => !sections.value.length);
const items = computed(() => settingsItems(props.items));
const rowsById = computed(() => new Map(sections.value.flatMap(section => section.rows.map(row => [row.id, row] as const))));

// The open section, the search, the list filter and the phone screen are the panel's own; values are the caller's.
const current = ref(props.activeSection);
watch(() => props.activeSection, id => { if (id) current.value = id; });
const active = computed(() => sections.value.find(section => section.id === current.value) ?? sections.value[0]);
const search = ref("");
const query = computed(() => search.value.trim());
const detail = ref(false);

const navItems = computed(() => sections.value.map((section, index) => ({
  section,
  caption: section.group && section.group !== sections.value[index - 1]?.group ? section.group : undefined,
  current: !query.value && section === active.value,
})));

interface Shown { row: J3SettingsRow; section?: string; key: string }
const words = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" ");
const shown = computed<Shown[]>(() => query.value
  ? sections.value.flatMap(section => section.rows
    .filter(row => matches(words(row.title, row.help, row.tag, row.meta, section.label), query.value))
    .map((row, index) => ({ row, section: section.label, key: `${section.id}:${row.id}:${index}` })))
  : (active.value?.rows ?? []).map((row, index) => ({ row, key: `${active.value!.id}:${row.id}:${index}` })));
const paneTitle = computed(() => (query.value ? `Results for “${query.value}”` : active.value?.label));

async function open(id: string) {
  current.value = id;
  search.value = "";
  detail.value = true;
  emit("update:activeSection", id);
  await nextTick();
  // Only a phone shows Back; there the pressed item has just left the screen.
  if (back.value?.getClientRects().length) back.value.focus();
}

async function leaveDetail() {
  detail.value = false;
  await nextTick();
  nav.value?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
}

// List sections: one filter, kind and order for the open section.
const listQuery = ref("");
const listKind = ref("All");
const ascending = ref(true);
watch(() => active.value?.id, () => { listQuery.value = ""; listKind.value = "All"; });
const kinds = computed(() => ["All", ...new Set((active.value?.rows ?? []).flatMap(row => row.kind || []))]);
const collator = computed(() => new Intl.Collator(config.value.locale));
const entries = computed(() => (active.value?.rows ?? [])
  .filter(row => (listKind.value === "All" || !kinds.value.includes(listKind.value) || row.kind === listKind.value)
    && matches(words(row.title, row.meta, row.tag, row.source), listQuery.value))
  .sort((a, b) => collator.value.compare(a.title ?? "", b.title ?? "") * (ascending.value ? 1 : -1)));
const listName = computed(() => (active.value?.label ?? "").toLowerCase());

const off = (row: J3SettingsRow) => dependsOnOff(row, rowsById.value);
const describe = (row: J3SettingsRow, index: number) => words(
  row.help && `${uid}-help-${index}`, row.locked && row.lockedNote ? `${uid}-note-${index}` : undefined) || undefined;
const text = (value: J3SettingsValue | undefined) => (value === undefined || value === null ? undefined : String(value));
const choice = (value: J3SettingsValue | undefined) => (typeof value === "number" ? value : text(value));
const options = (row: J3SettingsRow) => (Array.isArray(row.options) ? row.options as readonly J3SettingsOption[] : undefined);

// J3TimePicker takes text values and has no disabled choice: a disabled one is left out unless it is the current value,
// and with nothing left to choose the picker itself is off.
const optionValue = (option: J3SettingsOption) => (typeof option === "object" ? option.value : option);
const usable = (option: J3SettingsOption) => typeof option !== "object" || !option.disabled;
const noDuration = (row: J3SettingsRow) => Boolean(options(row)?.length) && !options(row)!.some(usable);
const durations = (row: J3SettingsRow) => options(row)
  ?.filter(option => usable(option) || noDuration(row) || String(optionValue(option)) === text(row.value))
  .map(option => (typeof option === "object" ? { label: option.label, value: String(option.value) } : String(option)));
const pickDuration = (row: J3SettingsRow, value: string) => {
  const option = options(row)?.find(item => String(optionValue(item)) === value);
  change(row, option === undefined ? value : optionValue(option));
};

// Unsaved changes. The caller counts them; unset means changes apply at once.
const drafts = computed(() => props.unsaved !== undefined && props.unsaved !== null);
const unsaved = computed(() => (Number.isFinite(props.unsaved) ? Math.max(0, Math.floor(props.unsaved!)) : 0));
const dirty = computed(() => unsaved.value > 0);

// "Saved" waits for the caller: for the value a control asked for, or, after Save changes, for the count to reach 0.
const saved = ref(false);
const asked = ref<{ id: string; value: J3SettingsValue } | null>(null);
let saving = false;
let timer: ReturnType<typeof setTimeout> | undefined;
function showSaved() {
  saved.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => { saved.value = false; }, SAVED_MS);
}
function change(row: J3SettingsRow, value: J3SettingsValue) {
  saving = false;
  asked.value = drafts.value ? null : { id: row.id, value };
  emit("change", { id: row.id, value });
}
watch(() => asked.value !== null && rowsById.value.get(asked.value.id)?.value === asked.value.value, taken => {
  if (!taken) return;
  asked.value = null;
  showSaved();
});
function save() {
  saving = true;
  emit("save");
}
function reset() {
  saving = false;
  emit("reset");
}

function warnBeforeLeaving(event: BeforeUnloadEvent) {
  event.preventDefault();
}
// A docs specimen is a picture of the panel, so it never asks.
const specimen = inject<boolean>("j3-specimen", false);
// A panel hidden by KeepAlive no longer receives its count, so it stops asking until it is shown again.
let hidden = false;
const guard = (on: boolean) => {
  window.removeEventListener("beforeunload", warnBeforeLeaving);
  if (on && !hidden && !specimen) window.addEventListener("beforeunload", warnBeforeLeaving);
};
onMounted(() => guard(dirty.value));
onActivated(() => {
  hidden = false;
  guard(dirty.value);
});
onDeactivated(() => {
  hidden = true;
  guard(false);
});
onBeforeUnmount(() => {
  guard(false);
  clearTimeout(timer);
});
watch(dirty, now => {
  if (typeof window !== "undefined") guard(now);
  if (now) return;
  if (saving) showSaved();
  saving = false;
  // The bar goes with its buttons: keep the keyboard in the panel.
  if (!bar.value?.contains((bar.value.getRootNode() as Document | ShadowRoot).activeElement)) return;
  void nextTick(() => {
    const el = root.value && "$el" in root.value ? root.value.$el as HTMLElement : root.value;
    el?.focus({ preventScroll: true });
  });
});

function act(row: J3SettingsRow, action: J3SettingsAction["action"]) {
  emit("action", { ...row, action });
}

const LINK_CLASSES = { arrow: "j3-settings-panel-arrow", srOnly: "j3-settings-panel-sr" };
/** The footer link, or its plain text when the destination is refused (primitives/url.ts). */
const FooterLink = () => {
  const { label, href, external } = props.footerLink!;
  const link = linkAttrs(href);
  if (!link) return h("span", { class: "j3-settings-panel-foot" }, label);
  const out = link.external || Boolean(external);
  return h("a", {
    class: "j3-settings-panel-foot j3-settings-panel-foot--link",
    href: link.href,
    target: out ? "_blank" : undefined,
    rel: out ? "noopener noreferrer" : undefined,
  }, externalLinkChildren(h("span", label), out, LINK_CLASSES));
};

// With drafts the root takes focus when the unsaved bar goes, so it has a name.
const rootAttrs = computed(() => (simple.value
  ? {
      class: "j3-settings-panel j3-settings-panel--simple",
      title: props.title,
      tabindex: drafts.value ? -1 : undefined,
      "aria-label": drafts.value ? props.title || "Settings" : undefined,
    }
  : {
      tabindex: drafts.value ? -1 : undefined,
      class: ["j3-settings-panel", "j3-settings-panel--panes", {
        "j3-settings-panel--detail": detail.value, "j3-settings-panel--searching": Boolean(query.value),
      }],
      role: "group",
      "aria-label": props.title || "Settings",
    }));
</script>

<template>
  <component
    :is="simple ? J3Panel : 'div'"
    ref="root"
    v-bind="rootAttrs"
    data-j3-cmp="J3SettingsPanel"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <template v-if="simple">
      <slot>
        <J3ListRow v-for="(item, index) in items" :key="index" :title="item.label" :meta="item.help">
          <template v-if="slots.control" #trailing><slot name="control" :item="item" /></template>
        </J3ListRow>
      </slot>
    </template>

    <template v-else>
      <nav ref="nav" class="j3-settings-panel-nav" aria-label="Settings sections">
        <J3SearchField v-model="search" label="Search settings" placeholder="Search settings" />
        <div class="j3-settings-panel-list">
          <strong class="j3-settings-panel-head">{{ title || "Settings" }}<small>{{ numberText(sections.length) }}</small></strong>
          <template v-for="(entry, index) in navItems" :key="`${entry.section.id}:${index}`">
            <div v-if="entry.caption" class="j3-settings-panel-caption">{{ entry.caption }}</div>
            <button
              type="button"
              :class="['j3-settings-panel-item', { 'j3-settings-panel-item--current': entry.current }]"
              :aria-current="entry.current ? 'page' : undefined"
              @click="open(entry.section.id)"
            >
              <span class="j3-settings-panel-icon">
                <J3Icon v-if="entry.section.icon" :name="entry.section.icon" :size="16" />
                <Glyph v-else name="gear" :size="16" />
              </span>
              <span>{{ entry.section.label }}</span>
            </button>
          </template>
        </div>
        <FooterLink v-if="footerLink" />
      </nav>

      <section class="j3-settings-panel-pane" :aria-label="query ? 'Search results' : active?.label || 'Settings'">
        <header class="j3-settings-panel-pane-head">
          <button ref="back" type="button" class="j3-settings-panel-back" @click="leaveDetail">
            <J3Icon name="left" :size="12" /><span>Back</span>
          </button>
          <h3 class="j3-settings-panel-title">{{ paneTitle }}</h3>
          <span class="j3-settings-panel-live" role="status">
            <span v-if="saved" class="j3-settings-panel-saved"><span aria-hidden="true">✓ </span>Saved</span>
            <span v-else-if="query && shown.length" class="j3-settings-panel-sr">{{ numberText(shown.length) }} {{ shown.length === 1 ? "setting" : "settings" }} found</span>
          </span>
        </header>

        <J3EmptyState v-if="query && !shown.length" title="No matching settings" message="Try a different keyword." />

        <div v-else-if="!query && active?.variant === 'list'" class="j3-settings-panel-entries">
          <div class="j3-settings-panel-filter">
            <J3SearchField v-model="listQuery" :label="`Filter ${listName}`" :placeholder="`Filter ${listName}`" />
            <J3Segmented v-if="kinds.length > 1" :model-value="listKind" label="Kind" :items="kinds" @update:model-value="listKind = String($event)" />
            <J3Button variant="tertiary" :aria-label="ascending ? 'Sort Z to A' : 'Sort A to Z'" @click="ascending = !ascending">
              <template #icon><Glyph :name="ascending ? 'down' : 'up'" :size="18" /></template>
            </J3Button>
          </div>
          <div v-if="entries.length">
            <div v-for="(row, index) in entries" :key="`${row.id}:${index}`" class="j3-settings-panel-entry">
              <span class="j3-settings-panel-tile" aria-hidden="true"><J3Icon :name="row.icon || 'code'" :size="16" /></span>
              <div class="j3-settings-panel-entry-info">
                <strong class="j3-settings-panel-row-title"><J3Match :text="row.title" :query="listQuery" /></strong>
                <small class="j3-settings-panel-meta">{{ [row.tag, row.source, row.status].filter(Boolean).join(" · ") }}</small>
              </div>
              <J3Menu :label="`Actions for ${row.title}`" :items="ACTIONS" @select="act(row, $event.label as J3SettingsAction['action'])">
                <template #default="{ toggle, open: isOpen, controls }">
                  <J3Button
                    variant="tertiary" :aria-label="`Actions for ${row.title}`" aria-haspopup="menu"
                    :aria-expanded="String(isOpen)" :aria-controls="controls" @click="toggle"
                  >
                    <template #icon><Glyph name="more" :size="18" /></template>
                  </J3Button>
                </template>
              </J3Menu>
            </div>
          </div>
          <J3EmptyState v-else :title="`No matching ${listName}`" message="Try a different keyword." />
          <J3Disclosure v-if="active.includedItems?.length" variant="summary" summary-prefix="Included" :summary-items="active.includedItems" />
        </div>

        <div v-else class="j3-settings-panel-rows">
          <div
            v-for="({ row, section, key }, index) in shown"
            :key="key"
            :class="['j3-settings-panel-row', { 'j3-settings-panel-row--child': row.parent, 'j3-settings-panel-row--off': off(row) }]"
          >
            <div class="j3-settings-panel-info">
              <div class="j3-settings-panel-row-head">
                <strong class="j3-settings-panel-row-title"><J3Match :text="row.title" :query="query" /></strong>
                <span v-if="row.tag" class="j3-settings-panel-tag"><J3Match :text="row.tag" :query="query" /></span>
                <small v-if="section" class="j3-settings-panel-hit">{{ section }}</small>
              </div>
              <p v-if="row.help" :id="`${uid}-help-${index}`" class="j3-settings-panel-help"><J3Match :text="row.help" :query="query" /></p>
              <small v-if="row.locked && row.lockedNote" :id="`${uid}-note-${index}`" class="j3-settings-panel-note">{{ row.lockedNote }}</small>
            </div>
            <div class="j3-settings-panel-control">
              <slot name="control" :item="row">
                <J3Switch
                  v-if="row.control === 'switch'" :model-value="Boolean(row.value)" :aria-label="row.title"
                  :aria-describedby="describe(row, index)" :disabled="Boolean(row.locked) || off(row)" @update:model-value="change(row, $event)"
                />
                <J3Checkbox
                  v-else-if="row.control === 'checkbox'" :model-value="Boolean(row.value)" :aria-label="row.title"
                  :aria-describedby="describe(row, index)" :disabled="Boolean(row.locked) || off(row)" @update:model-value="change(row, $event)"
                />
                <J3Select
                  v-else-if="row.control === 'select'" variant="ghost" :model-value="choice(row.value)" :label="row.title"
                  :options="(options(row) ?? []) as readonly J3SelectItem<string | number>[]" :aria-describedby="describe(row, index)"
                  :disabled="Boolean(row.locked) || off(row)" @update:model-value="change(row, $event)"
                />
                <J3TextField
                  v-else-if="row.control === 'text'" class="j3-settings-panel-text" :model-value="text(row.value) ?? ''" :aria-label="row.title"
                  :aria-describedby="describe(row, index)" :disabled="Boolean(row.locked) || off(row)" @update:model-value="change(row, $event)"
                />
                <J3Segmented
                  v-else-if="row.control === 'segmented'" :model-value="choice(row.value)" :label="row.title" :items="options(row) ?? []"
                  :aria-describedby="describe(row, index)" :disabled="Boolean(row.locked) || off(row)" @update:model-value="change(row, $event)"
                />
                <J3TimePicker
                  v-else-if="row.control === 'duration'" mode="duration" :model-value="text(row.value)" :label="row.title" :options="durations(row)"
                  :aria-describedby="describe(row, index)" :disabled="Boolean(row.locked) || off(row) || noDuration(row)"
                  @update:model-value="pickDuration(row, $event)"
                />
                <J3Button
                  v-else-if="row.control === 'button'" :aria-label="`${row.actionLabel || 'Edit'} ${row.title}`"
                  :aria-describedby="describe(row, index)" :disabled="Boolean(row.locked) || off(row)" @click="emit('action', row)"
                >{{ row.actionLabel || "Edit" }}</J3Button>
              </slot>
            </div>
          </div>
        </div>
      </section>
    </template>

    <div v-if="drafts" ref="bar" :class="{ 'j3-settings-panel-bar': dirty }">
      <span class="j3-settings-panel-count" role="status">
        <template v-if="dirty"><i class="j3-settings-panel-dot" aria-hidden="true"></i>{{ numberText(unsaved) }} unsaved {{ unsaved === 1 ? "change" : "changes" }}</template>
      </span>
      <template v-if="dirty">
        <J3Button variant="tertiary" @click="reset">Reset</J3Button>
        <J3Button variant="primary" @click="save">Save changes</J3Button>
      </template>
    </div>
  </component>
</template>
