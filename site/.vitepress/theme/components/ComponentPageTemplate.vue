<script setup lang="ts">
import { computed } from "vue";
import { J3Button, J3Code, J3Kbd } from "@j3w1/ui";
import { J3ApiTable, J3DosAndDonts, J3ExampleFrame } from "@j3w1/ui/docs";
import { examplePropsFor, resolveExampleComponent, resolveSectionExample, resolveStillExample } from "../examples";
import type { ComponentPageModel } from "../types";
import RelatedComponent from "./RelatedComponent.vue";

const props = defineProps<{
  model: ComponentPageModel;
  markdownText?: string;
}>();

const liveExample = computed(() => resolveExampleComponent(props.model.name));
const still = computed(() => resolveStillExample(props.model.name));
const context = computed(() => resolveSectionExample(props.model.name, "context"));
const states = computed(() => resolveSectionExample(props.model.name, "states"));
// v1.38 shows the summary only where the Do card says something else.
const summary = computed(() => {
  const { summary: text, doAndDont } = props.model.usage;
  return text === doAndDont.do.join(" ") && doAndDont.dont.length ? null : text;
});
/* v1.38 puts the Usage sentence of these pages under the Do and Don't card, not over it. */
const SENTENCE_BELOW = new Set(["J3Code", "J3Dialog", "J3Status", "J3Table"]);

/* Samples that draw a card of their own: v1.38 puts no second box around them. */
const OWN_BOX = new Set([
  "J3AllocationSplit", "J3BalanceHero", "J3Budget", "J3CashFlow", "J3Diagnostics", "J3DocumentCard",
  "J3DocumentGallery", "J3DocumentViewer", "J3FxConverter", "J3FxRate", "J3ImageViewer", "J3JsonViewer", "J3Ledger",
  "J3PnLCalendar", "J3PriceChart", "J3SheetViewer", "J3StatList", "J3TextViewer", "J3Watchlist",
]);

const liveProps = computed(() =>
  examplePropsFor(props.model.name, { markdown: props.markdownText }),
);
</script>

<template>
  <div class="docs-component-body">
    <section id="example" class="docs-section" tabindex="-1">
      <h2>Example</h2>
      <h3 v-if="model.exampleTitle">{{ model.exampleTitle }}</h3>
      <J3ExampleFrame
        :class="['docs-example', { 'docs-example--bare': OWN_BOX.has(model.name) }]"
        :playground="model.example.playgroundHref"
        :code="model.example.source"
        :tabs="model.example.tabs"
        :label="model.example.label"
      >
        <!-- A box of its own: a sample whose root is a kit component, such as J3Fieldset, would keep that component's padding. -->
        <div
          v-if="liveExample"
          :class="['docs-example-live', { 'docs-tip-room': model.name === 'J3Tooltip', 'docs-narrow-frame': model.name === 'J3StackBar', 'docs-live-grid': model.name === 'J3HoverCard' }]"
        >
          <!-- v1.38 frames the side navigation on its own page only (A415). -->
          <div v-if="model.name === 'J3SidebarNav'" class="docs-nav-box"><component :is="liveExample" v-bind="liveProps" /></div>
          <!-- Names the width that J3PageActions folds its extra actions by, as the page head does. -->
          <div v-else-if="model.name === 'J3PageActions'" class="docs-actions-box"><component :is="liveExample" v-bind="liveProps" /></div>
          <component :is="liveExample" v-else v-bind="liveProps" />
        </div>
        <p v-else>Import {{ model.name }} from {{ model.importPath }}.</p>
        <component :is="still" v-if="still" />
      </J3ExampleFrame>
    </section>

    <section id="usage" class="docs-section" tabindex="-1">
      <h2>Usage</h2>
      <J3Code lang="ts" label="ts · import" :text="model.importSnippet" />
      <template v-if="model.usage.note">
        <h3>{{ model.usage.note.title }}</h3>
        <p v-for="paragraph in model.usage.note.paragraphs" :key="paragraph">{{ paragraph }}</p>
      </template>
      <p v-if="summary && !SENTENCE_BELOW.has(model.name)">{{ summary }}</p>
      <J3DosAndDonts
        v-if="model.usage.doAndDont.do.length && model.usage.doAndDont.dont.length"
        :good="model.usage.doAndDont.do.join(' ')"
        :bad="model.usage.doAndDont.dont.join(' ')"
      />
      <p v-if="summary && SENTENCE_BELOW.has(model.name)">{{ summary }}</p>
      <div class="docs-phone-note">
        <strong>On phones</strong>
        <p>{{ model.usage.onPhones }}</p>
      </div>
      <div class="docs-anatomy">
        <h3>Anatomy</h3>
        <p v-if="model.usage.anatomy.note">{{ model.usage.anatomy.note }}</p>
        <div v-else :class="{ 'docs-anatomy-drawn': model.name === 'J3Button' }">
          <!-- v1.38 draws the parts of a button beside their names, with its focus ring held. -->
          <div v-if="model.name === 'J3Button'" class="docs-anatomy-figure" inert>
            <J3Button class="docs-anatomy-focus" variant="secondary" icon="check">Save changes</J3Button>
          </div>
          <ol class="docs-anatomy-list">
            <li v-for="(line, index) in model.usage.anatomy.parts" :key="index">
              <template v-for="(part, at) in line" :key="at">
                <component :is="part.tag" v-if="part.tag">{{ part.text }}</component>
                <template v-else>{{ part.text }}</template>
              </template>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <section id="examples" class="docs-section" tabindex="-1">
      <h2>Examples</h2>
      <slot name="examples">
        <template v-if="context">
          <h3>{{ model.examplesTitle }}</h3>
          <div class="docs-case"><component :is="context" /></div>
        </template>
        <p v-else>Use {{ model.name }} with the props documented in the API reference below.</p>
      </slot>
    </section>

    <section id="states" class="docs-section" tabindex="-1">
      <h2>States</h2>
      <slot name="states">
        <div v-if="states" class="docs-case docs-case--states"><component :is="states" /></div>
        <ul v-else class="docs-states-list">
          <li v-for="state in model.states" :key="state" class="docs-state-item">{{ state }}</li>
        </ul>
      </slot>
    </section>

    <section id="accessibility" class="docs-section" tabindex="-1">
      <h2>Accessibility</h2>
      <p v-for="note in model.accessibility.notes" :key="note">{{ note }}</p>
      <div
        v-for="[keyChord, detail] in model.accessibility.keys"
        :key="keyChord"
        class="docs-key-row"
      >
        <div class="docs-key-caps">
          <J3Kbd v-for="keyName in keyChord.split(' ')" :key="keyName">{{ keyName }}</J3Kbd>
        </div>
        <span>{{ detail }}</span>
      </div>
      <p v-if="!model.accessibility.keys.length && !model.accessibility.notes.length">{{ model.accessibility.fallback }}</p>
    </section>

    <section id="api" class="docs-section" tabindex="-1">
      <h2>API</h2>
      <J3ApiTable :name="model.api.name" :rows="model.api.rows" />
      <template v-if="model.api.contract">
        <h3>{{ model.api.contract.title }}</h3>
        <J3ApiTable :name="model.api.contract.title" :rows="model.api.contract.rows" contract />
      </template>
    </section>

    <section id="related" class="docs-section" tabindex="-1">
      <h2>Related</h2>
      <div v-if="model.related.components.length" class="docs-related-list">
        <RelatedComponent v-for="item in model.related.components" :key="item.id" :item="item" />
      </div>
      <p v-if="model.related.guides.length" class="docs-related-guides">
        <span>Guides:</span>
        <a
          v-for="guide in model.related.guides"
          :key="guide.id"
          :href="guide.href"
        >{{ guide.label }}</a>
      </p>
      <p v-if="model.related.gallery" class="docs-related-guides">
        <a :href="model.related.gallery">See it with its group in Live specimens</a>
      </p>
      <p v-if="model.change">{{ model.change }}</p>
    </section>
  </div>
</template>
