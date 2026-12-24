<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import {
  J3Button, J3Code, J3Kbd, J3Link, J3MessageBubble, J3SidebarNav, J3Status, J3Table,
  type J3SidebarNavValue, type J3TableColumn,
} from "@j3w1/ui";
import type { DocPageModel } from "../types";

/* The principles, and a working dispatch screen that shows where each one applies: pointing at a principle or
   focusing it outlines its part of the screen. */
defineProps<{ model: DocPageModel }>();

type OrderState = "ok" | "failed" | "queued" | "waiting" | "success";

const current = ref("");
const explained = (id: string) => (current.value === id ? "is-explained" : undefined);

const pick = ref<J3SidebarNavValue>("orders");
const sections = [
  { value: "orders", label: "Orders", icon: "carton" },
  { value: "labels", label: "Labels", icon: "file" },
  { value: "archive", label: "Archive", icon: "archive" },
];
const columns: J3TableColumn[] = [
  { key: "id", label: "Order" },
  { key: "city", label: "City" },
  { key: "state", label: "Status" },
  { key: "boxes", label: "Boxes", numeric: true },
];
const STATE_LABELS: Record<OrderState, string> = {
  ok: "Ready", failed: "Failed", queued: "Queued", waiting: "On hold", success: "Sent",
};
const orders: { id: string; city: string; state: OrderState; boxes: number }[] = [
  { id: "R14", city: "Lima", state: "ok", boxes: 18 },
  { id: "R16", city: "Cusco", state: "failed", boxes: 4 },
  { id: "R22", city: "Tacna", state: "queued", boxes: 12 },
  { id: "R31", city: "Piura", state: "waiting", boxes: 6 },
];
const archived = [{ id: "R10", city: "Lima", state: "success" as OrderState, boxes: 8 }];

const sent = ref(false);
const working = ref(false);
const rows = computed(() => {
  if (pick.value === "archive") return archived;
  const list = orders.map((order) => (sent.value && order.id === "R22" ? { ...order, state: "success" as OrderState } : order));
  return pick.value === "labels" ? list.slice(0, 2) : list;
});

let timer: ReturnType<typeof setTimeout> | undefined;
function send() {
  if (working.value) return;
  working.value = true;
  timer = setTimeout(() => {
    working.value = false;
    sent.value = true;
  }, 800);
}
function reset() {
  sent.value = false;
  pick.value = "orders";
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="docs-page-body">
    <section v-for="section in model.sections" :id="section.id" :key="section.id" class="docs-section" tabindex="-1">
      <h2>{{ section.title }}</h2>
      <nav class="docs-principles" :aria-label="section.title" @mouseleave="current = ''" @focusout="current = ''">
        <a
          v-for="link in section.links"
          :key="link.id"
          :href="link.href"
          @mouseenter="current = link.id"
          @focus="current = link.id"
        >{{ link.label }}</a>
      </nav>
    </section>

    <section
      id="identity-in-one-screen"
      :class="['docs-dispatch', explained('black-first')]"
      aria-label="Warehouse dispatch example"
    >
      <header class="docs-dispatch-head">
        <strong>Warehouse</strong><span>Arequipa</span><J3Kbd>Ctrl</J3Kbd><J3Kbd>K</J3Kbd>
      </header>
      <div class="docs-dispatch-work">
        <div :class="['docs-dispatch-nav', explained('say-it-once')]">
          <J3SidebarNav v-model="pick" class="docs-dispatch-sections" :items="sections" label="Warehouse sections" />
        </div>
        <div class="docs-dispatch-area">
          <div :class="explained('compact')">
            <J3Table :columns="columns" :rows="rows" label="Orders">
              <template #cell="{ column, value }">
                <J3Status
                  v-if="typeof column === 'object' && column.key === 'state'"
                  :class="explained('glyphs')"
                  size="sm"
                  :state="value as OrderState"
                  :label="STATE_LABELS[value as OrderState]"
                />
                <template v-else>{{ value }}</template>
              </template>
            </J3Table>
          </div>
          <div :class="explained('one-voice')" role="list">
            <J3MessageBubble sender="Rosa" time="14:23">The driver can take order <J3Code lang="text" inline text="R22" /> today.</J3MessageBubble>
          </div>
          <div :class="['docs-dispatch-code', explained('people-and-agents')]">
            <J3Code lang="ts" language="TypeScript" label="dispatch.ts" text="const pickup = { order: 'R22', boxes: 12 }" />
          </div>
          <div :class="['docs-dispatch-actions', explained('nothing-jumps')]">
            <J3Link class="docs-dispatch-link" href="https://github.com/j3w1/theme/releases" label="Releases" />
            <J3Button :disabled="working" @click="reset">Reset</J3Button>
            <span :class="explained('red-with-restraint')">
              <J3Button variant="primary" :loading="working" :disabled="sent" @click="send">Send R22</J3Button>
            </span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.docs-principles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--v5-size-space-8) var(--v5-size-space-16);
}

@media (pointer: coarse) {
  .docs-principles {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
  }
}

/* v1.38 pads a link only inside a paragraph, list or table cell. */
.docs-principles a {
  width: fit-content;
  padding-block: 0;
}

.docs-dispatch {
  min-width: 0;
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-raised);
  font: 400 var(--v5-type-font-ui) / 1.5 var(--v5-type-mono);
}

.docs-dispatch-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-4);
  padding: var(--v5-size-space-12);
}

.docs-dispatch-head strong {
  margin-inline-end: var(--v5-size-space-8);
  color: var(--color-v5-heading);
}

.docs-dispatch-head span {
  margin-inline-end: auto;
  color: var(--color-v5-subtle);
}

.docs-dispatch-work {
  display: grid;
  grid-template-columns: 124px minmax(0, 1fr);
  gap: var(--v5-size-space-16);
  padding: 0 var(--v5-size-space-12) var(--v5-size-space-12);
}

.docs-dispatch-nav {
  align-self: start;
  min-width: 0;
}

/* The list fits its 124 px column, and becomes a row on phones. */
.docs-dispatch-sections {
  --j3-sidebar-nav-icon-gap: var(--v5-size-space-8);
  width: auto;
  min-width: 0;
}

.docs-dispatch-area {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
  padding: var(--v5-size-space-12);
  background: var(--color-v5-canvas);
}

/* v1.38's margin around a code block, kept inside the outline. J3Prose gives it only to a block directly in the prose. */
.docs-dispatch-code {
  padding-block: 14px;
}

.docs-dispatch-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-8);
}

.docs-dispatch-link {
  margin-inline-end: auto;
}

.is-explained {
  outline: 1px solid var(--color-v5-active);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: no-preference) {
  .docs-app:not([data-j3-motion="reduce"]) .is-explained {
    animation: docs-point-out var(--v5-motion-motion-fast) ease-out;
  }
}

@keyframes docs-point-out {
  from { outline-color: transparent; }
}

@media (max-width: 700px) {
  .docs-dispatch-work {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--v5-size-space-8);
    padding: 0 var(--v5-size-space-8) var(--v5-size-space-8);
  }

  .docs-dispatch-sections {
    display: flex;
    flex-wrap: wrap;
    gap: var(--v5-size-space-8);
  }

  .docs-dispatch-area {
    padding: var(--v5-size-space-8);
  }
}
</style>
