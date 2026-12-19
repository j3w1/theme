<script setup lang="ts">
// Compiled-template cases for v-j3-scroll: Vue's optimised patch paths
// (v-if, v-else, Transition, keyed moves) differ from h() array children.
import { ref } from "vue";

const shown = ref(true);
const shifted = ref(false);
const items = ref(["a", "b", "c"]);
const lines = Array.from({ length: 30 }, (_, i) => "Line " + (i + 1));
defineExpose({ shown, shifted, items });
</script>

<template>
  <div id="cases">
    <div id="branch-row" class="row">
      <div v-if="shown" id="branch" v-j3-scroll class="box"><div v-for="line in lines" :key="line">{{ line }}</div></div>
      <p v-else id="branch-else">Else</p>
      <span id="branch-tail">Tail</span>
    </div>
    <div id="fade-row" class="row">
      <Transition name="fade">
        <div v-if="shown" id="fade" v-j3-scroll class="box"><div v-for="line in lines" :key="line">{{ line }}</div></div>
      </Transition>
    </div>
    <div id="shift-row" class="row">
      <div v-if="shifted" id="spacer" style="height: 80px">Spacer</div>
      <div id="shift" v-j3-scroll class="box"><div v-for="line in lines" :key="line">{{ line }}</div></div>
    </div>
    <div id="list" class="row" style="display: flex; gap: 8px">
      <div v-for="item in items" :id="'item-' + item" :key="item" v-j3-scroll class="box" style="width: 120px">
        <div v-for="line in lines" :key="line">{{ item }} {{ line }}</div>
      </div>
    </div>
    <div id="pane" style="height: 150px; width: 260px; overflow: auto">
      <div style="height: 60px">Above</div>
      <pre id="code" v-j3-scroll style="height: 100px; width: 200px; margin: 0; overflow: auto">{{ lines.join("\n") }}</pre>
      <div style="height: 300px">Below</div>
    </div>
    <div id="still" v-j3-scroll class="box" style="overflow: hidden"><div v-for="line in lines" :key="line">{{ line }}</div></div>
    <div id="both" v-j3-scroll class="box" style="overflow: auto"><div style="width: 600px; height: 600px">Wide and tall</div></div>
  </div>
</template>

<style>
#cases .box { height: 200px; width: 200px; overflow: auto; }
#cases .row { margin: 8px 0; }
#cases .fade-leave-active { transition: opacity 0.2s; }
#cases .fade-leave-to { opacity: 0; }
</style>
