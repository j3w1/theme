<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { withBase } from "vitepress";
import { J3Button, J3Card, J3Cluster, J3Icon, J3Link, J3MessageBubble, J3Status, J3Text } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import ArrowLinks from "../components/ArrowLinks.vue";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* Every principle with one right and one wrong example, and the two pages that say more about it. */
defineProps<{ model: DocPageModel }>();

const LINKS: Record<string, readonly [path: string, label: string][]> = {
  "black-first": [["/colour/#surfaces", "Surfaces"], ["/colour/#contrast", "Contrast"]],
  "red-with-restraint": [["/colour/#red-for-interaction", "Red for interaction"], ["/colour/#lines", "Lines"]],
  "say-it-once": [["/type/#values", "Values"], ["/type/#reading", "Writing"]],
  compact: [["/spacing-and-density/", "Spacing"], ["/spacing-and-density/#shapes", "Shapes"]],
  "nothing-jumps": [["/type/#focus", "Keyboard focus"], ["/motion/", "Motion"]],
  glyphs: [["/colour/#statuses", "Status colours"], ["/icons/", "Icons"]],
  "one-voice": [["/type/#families", "Font families"], ["/type/#reading", "Reading"]],
  "people-and-agents": [["/type/#families", "Fonts"], ["/colour/#ramps", "Colour tokens"]],
};
const linksOf = (id: string) => (LINKS[id] ?? []).map(([path, label]) => ({ label, href: withBase(path) }));

const working = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
function send() {
  if (working.value) return;
  working.value = true;
  timer = setTimeout(() => { working.value = false; }, 800);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <DocPageTemplate :model="model" related="none" reading>
    <template v-for="{ id } in model.sections" :key="id" #[`section-${id}`]>
      <div class="docs-pair">
        <div v-for="good in [true, false]" :key="String(good)" class="docs-pair-side">
          <strong :class="good ? 'is-do' : 'is-dont'">{{ good ? "✓ Do" : "× Don’t" }}</strong>
          <div class="docs-pair-example">
            <J3Card v-if="id === 'black-first'" title="Pickup" :class="good ? 'docs-card' : 'docs-card docs-card--flat'">
              <J3Text text="Ready at 14:30" />
            </J3Card>
            <J3Cluster v-else-if="id === 'red-with-restraint'">
              <J3Button :variant="good ? 'secondary' : 'primary'">Cancel</J3Button>
              <J3Button variant="primary">Save</J3Button>
            </J3Cluster>
            <J3Cluster v-else-if="id === 'say-it-once'">
              <J3Button icon="save">Save</J3Button>
              <J3Text v-if="!good" text="Save changes" />
            </J3Cluster>
            <J3Cluster v-else-if="id === 'compact'" :gap="good ? 8 : 0">
              <J3Button>Back</J3Button>
              <J3Button>Next</J3Button>
            </J3Cluster>
            <J3Button v-else-if="id === 'nothing-jumps'" :loading="working && good" @click="send">
              {{ working && !good ? "…" : "Send labels" }}
            </J3Button>
            <template v-else-if="id === 'glyphs'">
              <J3Status v-if="good" state="ok" label="Ready" />
              <J3Text v-else tone="ok" text="●" />
            </template>
            <template v-else-if="id === 'one-voice'">
              <div v-if="good" role="list"><J3MessageBubble text="The labels are ready." /></div>
              <J3Text v-else text="The labels are ready." />
            </template>
            <template v-else-if="id === 'people-and-agents'">
              <template v-if="good"><J3Icon name="file" /><J3Link :href="`${withBase('/')}type.md`" label="Typography.md" /></template>
              <J3Text v-else text="Ask someone for the font sizes." />
            </template>
          </div>
        </div>
      </div>
      <ArrowLinks :links="linksOf(id)" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: var(--v5-size-space-12);
}

.docs-pair-side {
  display: grid;
  align-content: start;
  gap: var(--v5-size-space-6);
  min-width: 0;
  padding: var(--v5-size-space-8);
  border: 1px solid var(--color-v5-line);
}

.docs-pair-side > strong.is-do {
  color: var(--color-v5-green);
}

.docs-pair-side > strong.is-dont {
  color: var(--color-v5-danger);
}

.docs-pair-example {
  display: flex;
  align-items: center;
  gap: var(--v5-size-space-8);
  min-height: 44px;
  font-size: var(--v5-type-font-ui);
}

/* The right card stands on black, the wrong one on the selected surface. */
.docs-card {
  border-color: var(--color-v5-line);
  background: var(--color-v5-canvas);
}

.docs-card--flat {
  background: var(--color-v5-selected);
}
</style>
