<script setup lang="ts">
import { ref } from "vue";
import { withBase } from "vitepress";
import { J3Button, J3Cluster, J3Code, J3Dialog, J3NumberField, J3Switch } from "@j3w1/ui";
import type { DocPageModel } from "../types";

/* The front page: the install command, what the version holds, where to start and three controls to try. */
const props = defineProps<{ model: DocPageModel }>();

const [overview, news, start, tryout] = ["overview", "whats-new", "start-here", "try"].map((id) => {
  const section = props.model.sections.find((entry) => entry.id === id);
  if (!section) throw new Error(`The home page has no section ${id}`);
  return section;
});
const command = overview.paragraphs[1].replaceAll("`", "");

// A component name leads to its page, and the galleries to the first one.
const LINKS = /(J3[A-Z]\w+|gallery)/;
const target = (name: string) => withBase(name.startsWith("J3") ? `/components/${name.toLowerCase()}/` : "/gallery-shell/");

const open = ref(false);
const refresh = ref(false);
const workers = ref(4);
</script>

<template>
  <div class="docs-page-body docs-home">
    <section :id="overview.id" class="docs-home-head" tabindex="-1" :aria-label="overview.title">
      <p>{{ overview.paragraphs[0] }}</p>
      <div class="docs-home-actions">
        <a class="is-primary" :href="withBase('/install/')">Install</a><a class="is-secondary" :href="withBase('/components/')">Browse components</a>
      </div>
      <J3Code lang="sh" label="Shell · install" :text="command" />
    </section>

    <section :id="news.id" class="docs-section" tabindex="-1">
      <h2>{{ news.title }}</h2>
      <ul class="docs-home-news">
        <li v-for="bullet in news.bullets" :key="bullet">
          <template v-for="(part, index) in bullet.split(LINKS)" :key="index">
            <a v-if="index % 2" :href="target(part)">{{ part }}</a><wbr v-else-if="part === ' '" /><template v-else>{{ part }}</template>
          </template>
        </li>
      </ul>
    </section>

    <section :id="start.id" class="docs-section" tabindex="-1">
      <h2>{{ start.title }}</h2>
      <div class="docs-home-starts">
        <div v-for="(link, index) in start.links" :key="link.id">
          <a :href="link.href">{{ link.label }}</a>
          <span>{{ start.bullets[index] }}</span>
        </div>
      </div>
    </section>

    <section :id="tryout.id" class="docs-section" tabindex="-1">
      <h2>{{ tryout.title }}</h2>
      <J3Cluster align="end">
        <J3Button variant="primary" @click="open = true">Try a dialog</J3Button>
        <J3Switch v-model="refresh" label="Auto refresh" />
        <J3NumberField v-model="workers" :min="1" :max="12" label="Workers" />
      </J3Cluster>
      <J3Dialog v-model:open="open" title="Review settings">
        <p>{{ workers }} {{ workers === 1 ? "worker" : "workers" }} · Auto refresh {{ refresh ? "on" : "off" }}</p>
        <template #footer><J3Button @click="open = false">Close</J3Button></template>
      </J3Dialog>
    </section>
  </div>
</template>

<style scoped>
.docs-home-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
  padding-bottom: var(--v5-size-space-8);
}

.docs-home-head > p {
  max-width: var(--measure);
  margin: 0;
}

.docs-home-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-8) var(--v5-size-space-16);
}

.docs-home-actions > a {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 var(--v5-size-space-8);
  border: 1px solid var(--color-v5-edge);
  color: var(--color-v5-bright);
  font-size: var(--v5-type-font-reading);
  text-decoration: none;
}

.docs-home-actions > a.is-primary {
  border-color: var(--color-v5-active);
  background: var(--color-v5-primary);
  font-weight: 700;
}

.docs-home-actions > a:hover {
  border-color: var(--color-v5-active);
}

.docs-home-actions > a:focus-visible {
  outline: 1px solid var(--color-v5-focus);
  outline-offset: 1px;
}

.docs-home-news {
  display: grid;
  gap: var(--v5-size-space-6);
  margin: 0;
  padding-inline-start: 18px;
}

.docs-home-news a {
  display: inline-block;
  padding-block: 0;
  white-space: nowrap;
}

/* Only between two names: a link inside a sentence is followed by the sentence's own space or stop. */
.docs-home-news a:has(+ wbr) {
  margin-right: var(--v5-size-space-6);
}

@media (pointer: coarse), (max-width: 800px) {
  .docs-home-news a:has(+ wbr) {
    margin-right: 0;
  }

  .docs-home-news wbr + a {
    margin-inline-start: 0.5em;
  }
}

.docs-home-starts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 224px), 1fr));
  gap: var(--v5-size-space-8);
}

.docs-home-starts > div {
  display: grid;
  align-content: start;
  gap: var(--v5-size-space-4);
  min-width: 0;
  padding: var(--v5-size-space-10);
  border: 1px solid var(--color-v5-line);
}

.docs-home-starts a {
  justify-self: start;
  /* The kit pads a link for its reach. The title stays one line high. */
  margin-block: -0.2em;
  font-weight: 700;
}
</style>
