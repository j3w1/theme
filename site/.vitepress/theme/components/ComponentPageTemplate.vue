<script setup lang="ts">
import { computed } from "vue";
import { J3Code, J3Kbd } from "@j3w1/ui";
import { J3ExampleFrame } from "@j3w1/ui/docs";
import { examplePropsFor, resolveExampleComponent } from "../examples";
import type { ComponentPageModel } from "../types";

const props = defineProps<{
  model: ComponentPageModel;
  markdownText?: string;
}>();

const liveExample = computed(() => resolveExampleComponent(props.model.name));
const liveProps = computed(() =>
  examplePropsFor(props.model.name, { markdown: props.markdownText }),
);
</script>

<template>
  <div class="docs-component-body">
    <section id="example" class="docs-section" tabindex="-1">
      <h2>Example</h2>
      <J3ExampleFrame
        :playground="model.example.playgroundHref"
        :code="model.example.source"
        :tabs="model.example.tabs"
        :label="model.example.label"
      >
        <component :is="liveExample" v-if="liveExample" v-bind="liveProps" />
        <p v-else>Import {{ model.name }} from {{ model.importPath }}.</p>
      </J3ExampleFrame>
    </section>

    <section id="usage" class="docs-section" tabindex="-1">
      <h2>Usage</h2>
      <J3Code lang="ts" label="ts · import" :text="model.importSnippet" />
      <p>{{ model.usage.summary }}</p>
      <slot
        name="dos-and-donts"
        :good="model.usage.doAndDont.good"
        :bad="model.usage.doAndDont.bad"
      >
        <div class="docs-dos-donts">
          <p><strong>Do:</strong> {{ model.usage.doAndDont.good }}</p>
          <p><strong>Don’t:</strong> {{ model.usage.doAndDont.bad }}</p>
        </div>
      </slot>
      <div class="docs-phone-note">
        <strong>On phones</strong>
        <p>{{ model.usage.onPhones }}</p>
      </div>
    </section>

    <section id="examples" class="docs-section" tabindex="-1">
      <h2>Examples</h2>
      <slot name="examples">
        <p>Use {{ model.name }} with the props documented in the API reference below.</p>
      </slot>
    </section>

    <section id="states" class="docs-section" tabindex="-1">
      <h2>States</h2>
      <slot name="states">
        <ul class="docs-states-list">
          <li v-for="state in model.states" :key="state" class="docs-state-item">{{ state }}</li>
        </ul>
      </slot>
    </section>

    <section id="accessibility" class="docs-section" tabindex="-1">
      <h2>Accessibility</h2>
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
      <p v-for="note in model.accessibility.notes" :key="note">{{ note }}</p>
      <p v-if="!model.accessibility.keys.length && !model.accessibility.notes.length">
        {{ model.accessibility.fallback }}
      </p>
    </section>

    <section id="api" class="docs-section" tabindex="-1">
      <h2>API</h2>
      <slot name="api" :name="model.api.name" :rows="model.api.rows">
        <div role="table" :aria-label="`${model.api.name} API`">
          <div role="row">
            <span role="columnheader">Name</span>
            <span role="columnheader">Type and default</span>
            <span role="columnheader">Description</span>
          </div>
          <div v-for="[key, typeText, detail] in model.api.rows" :key="`${key}-${typeText}`" role="row">
            <code role="cell">{{ key }}</code>
            <span role="cell">{{ typeText }}</span>
            <span role="cell">{{ detail }}</span>
          </div>
        </div>
      </slot>
    </section>

    <section id="related" class="docs-section" tabindex="-1">
      <h2>Related</h2>
      <div v-if="model.related.components.length" class="docs-related-list">
        <a
          v-for="item in model.related.components"
          :key="item.id"
          :href="item.href"
        >{{ item.label }}</a>
      </div>
      <p v-if="model.related.guides.length" class="docs-related-guides">
        <span>Guides:</span>
        <a
          v-for="guide in model.related.guides"
          :key="guide.id"
          :href="guide.href"
        >{{ guide.label }}</a>
      </p>
      <p v-if="model.change">{{ model.change }}</p>
    </section>
  </div>
</template>
