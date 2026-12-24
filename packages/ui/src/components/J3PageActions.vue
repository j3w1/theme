<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useSelectable } from "../config";
import {
  pageActionsDefaults,
  type J3PageActionsEvents,
  type J3PageActionsProps,
  type J3PageActionsSlots,
} from "../metadata/page-actions";
import {
  J3Menu,
  resolveEditLink,
  resolvePagePlaygroundLink,
  toDocsMenuItem,
  usePhone,
  type J3MenuItem,
} from "../primitives/docs-menu";
import { EXTERNAL_LINK_SUFFIX } from "../primitives/external-link";
import { trimLinkIcon } from "../primitives/link-icon";
import J3Button from "./J3Button.vue";
import J3CopyButton from "./J3CopyButton.vue";
import J3Icon from "./J3Icon.vue";

defineOptions({ name: "J3PageActions" });

export type {
  J3PageActionsEvents,
  J3PageActionsProps,
  J3PageActionsSlots,
} from "../metadata/page-actions";

const props = withDefaults(defineProps<J3PageActionsProps>(), pageActionsDefaults);
const emit = defineEmits<J3PageActionsEvents>();
defineSlots<J3PageActionsSlots>();

const resolvedSelectable = useSelectable("chrome", () => props.selectable);
const phone = usePhone();
const viewMarkdown = ref(Boolean(props.markdown));

watch(
  () => props.markdown,
  (next) => {
    viewMarkdown.value = Boolean(next);
  },
);

const safeEdit = computed(() => resolveEditLink(props.editHref));
const safePlayground = computed(() => resolvePagePlaygroundLink(props.playground));

const extraMenuItems = computed<J3MenuItem[]>(() => {
  const list: J3MenuItem[] = [];
  if (safeEdit.value) {
    list.push(
      toDocsMenuItem({
        id: "edit",
        label: "Edit on GitHub",
        icon: "edit",
        href: safeEdit.value.href,
      }),
    );
  }
  if (safePlayground.value) {
    list.push(
      toDocsMenuItem({
        id: "play",
        label: "Open in Playground",
        icon: "play",
        href: safePlayground.value.href,
      }),
    );
  }
  return list;
});

function isExternalMenuItem(item: J3MenuItem): boolean {
  if (item.value === "edit") return Boolean(safeEdit.value?.external);
  if (item.value === "play") return Boolean(safePlayground.value?.external);
  return false;
}

const copyLabel = computed(() => (phone.value ? "Copy Markdown" : "Copy page as Markdown"));
const toggleLabel = computed(() =>
  viewMarkdown.value ? "View page" : phone.value ? "Read Markdown" : "View as Markdown",
);
const playgroundLabel = computed(() => (phone.value ? "Playground" : "Open in Playground"));

function onToggleMarkdown(): void {
  viewMarkdown.value = !viewMarkdown.value;
  emit("toggle", viewMarkdown.value);
}

function onCopy(copied: string): void {
  emit("copy", copied);
}
</script>

<template>
  <div
    class="j3-page-actions"
    data-j3-cmp="J3PageActions"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <J3CopyButton
      class="j3-page-actions-chip j3-page-actions-copy"
      :label="copyLabel"
      show-label
      :text="text ?? ''"
      :selectable="resolvedSelectable"
      @copy="onCopy"
    />
    <J3Button
      class="j3-page-actions-chip j3-page-actions-toggle"
      variant="secondary"
      icon="file"
      :aria-pressed="String(viewMarkdown)"
      :selectable="resolvedSelectable"
      @click="onToggleMarkdown"
    >{{ toggleLabel }}</J3Button>
    <a
      v-if="safeEdit"
      :ref="trimLinkIcon"
      class="j3-page-actions-chip j3-page-actions-link j3-page-actions-edit j3-page-actions-extra"
      :href="safeEdit.href"
      :target="safeEdit.external ? '_blank' : undefined"
      :rel="safeEdit.external ? 'noopener noreferrer' : undefined"
    >
      <J3Icon name="edit" />
      <span class="j3-page-actions-external-label">Edit on GitHub<span
        v-if="safeEdit.external"
        class="j3-page-actions-link-out"
        aria-hidden="true"
      /></span>
      <span v-if="safeEdit.external" class="j3-page-actions-sr">{{ EXTERNAL_LINK_SUFFIX }}</span>
    </a>
    <a
      v-if="safePlayground"
      :ref="trimLinkIcon"
      class="j3-page-actions-chip j3-page-actions-link j3-page-actions-playground j3-page-actions-extra"
      :href="safePlayground.href"
      :target="safePlayground.external ? '_blank' : undefined"
      :rel="safePlayground.external ? 'noopener noreferrer' : undefined"
    >
      <J3Icon name="play" />
      <span v-if="safePlayground.external" class="j3-page-actions-external-label">{{ playgroundLabel }}<span
        class="j3-page-actions-link-out"
        aria-hidden="true"
      /></span>
      <span v-else>{{ playgroundLabel }}</span>
      <span v-if="safePlayground.external" class="j3-page-actions-sr">{{ EXTERNAL_LINK_SUFFIX }}</span>
    </a>
    <J3Menu
      v-if="extraMenuItems.length"
      class="j3-page-actions-more"
      label="More page actions"
      :items="extraMenuItems"
      :selectable="resolvedSelectable"
    >
      <template #default="{ toggle, open, controls }">
        <J3Button
          class="j3-page-actions-chip j3-page-actions-more-btn"
          variant="secondary"
          aria-label="More page actions"
          aria-haspopup="menu"
          :aria-expanded="open"
          :aria-controls="controls"
          :selectable="resolvedSelectable"
          @click="toggle"
        >
          <template #icon>
            <svg
              class="j3-icon"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              focusable="false"
            ><path d="M3 8h.1M8 8h.1M13 8h.1" /></svg>
          </template>
        </J3Button>
      </template>
      <template #item="{ item }">
        {{ item.label }}<span v-if="isExternalMenuItem(item)" class="j3-page-actions-sr">{{ EXTERNAL_LINK_SUFFIX }}</span>
      </template>
    </J3Menu>
  </div>
</template>
