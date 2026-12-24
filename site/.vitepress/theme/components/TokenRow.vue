<script setup lang="ts">
import { onMounted, ref } from "vue";
import { withBase } from "vitepress";
import { J3CopyButton, J3HoverCard, J3Match } from "@j3w1/ui";
import type { Token } from "../pages/tokens.data";

/* One row of the token list. Its name opens a card with the token's contrast, its source and the components that use
   it. The page holds every row and starts them in blocks as they come into view, so the list costs little to open. */
defineProps<{ token: Token; query: string }>();

// The copy button needs the script, so it is not in the served page. Its place keeps the row's height.
const started = ref(false);
onMounted(() => { started.value = true; });
</script>

<template>
  <div role="row" class="docs-token">
    <span role="cell">
      <J3HoverCard :label="`Token ${token.name}`">
        <button type="button" class="docs-token-name"><code><J3Match v-if="query" :text="token.name" :query="query" /><template v-else>{{ token.name }}</template></code></button>
        <template #card>
          <dl class="docs-token-card">
            <dt>Variable</dt><dd><J3CopyButton :value="`var(${token.name})`" :label="`Copy var(${token.name})`" /></dd>
            <dt>Value</dt><dd><J3CopyButton :value="token.value" :label="`Copy ${token.value}`" /></dd>
            <template v-if="token.ratio"><dt>On black</dt><dd>{{ token.ratio }}:1</dd></template>
            <template v-if="token.alias"><dt>Alias</dt><dd><code>{{ token.alias }}</code></dd></template>
            <dt>Used by</dt>
            <dd>
              {{ token.users.length }}<template v-for="(name, index) in token.users.slice(0, 4)" :key="name">
                {{ index ? "" : " · " }}<a :href="withBase(`/components/${name.toLowerCase()}/`)">{{ name }}</a>
              </template><template v-if="token.users.length > 4"> +{{ token.users.length - 4 }}</template>
            </dd>
          </dl>
        </template>
      </J3HoverCard>
    </span>
    <small role="cell"><J3Match v-if="query" :text="token.group" :query="query" /><template v-else>{{ token.group }}</template></small>
    <span role="cell" class="docs-token-value">
      <i v-if="token.ratio" :style="{ background: `var(${token.name})` }" />
      <J3Match v-if="query" :text="token.value" :query="query" /><template v-else>{{ token.value }}</template>
    </span>
    <!-- The button is the cell itself, so it counts as part of the row and takes the row's ink. -->
    <J3CopyButton v-if="started" role="cell" :label="`Copy ${token.name}`" :text="token.name" />
    <span v-else role="cell" />
  </div>
</template>
