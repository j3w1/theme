<script setup lang="ts">
// Compiled-template cases for v-j3-scroll: Vue's optimised patch paths
// (v-if, v-else, Transition, keyed moves) differ from h() array children.
import { ref } from "vue";

const shown = ref(true);
const shifted = ref(false);
const fixed = ref(false);
const held = ref(false);
const items = ref(["a", "b", "c"]);
const lines = Array.from({ length: 30 }, (_, i) => "Line " + (i + 1));
defineExpose({ shown, shifted, items, fixed, held });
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
    <!-- An absolute element escaping a clipping card that is not positioned: neither clips it. -->
    <div id="card-holder" style="position: relative; height: 60px">
      <div id="card" style="overflow: hidden; height: 40px; width: 260px">
        <div id="escape" v-j3-scroll class="box" style="position: absolute; top: 0; left: 0; height: 160px; width: 180px"><div v-for="line in lines" :key="line">{{ line }}</div></div>
      </div>
    </div>
    <div style="height: 120px">Room for the escaping box</div>
    <!-- A fixed element inside a clipping wrapper, shown only by its own test. -->
    <div id="fixed-wrap" style="overflow: hidden; height: 20px">
      <div v-if="fixed" id="fixed" v-j3-scroll class="box" style="position: fixed; top: 20px; right: 20px; height: 160px; width: 150px"><div v-for="line in lines" :key="line">{{ line }}</div></div>
    </div>
    <!-- A fixed element inside a positioned clipping wrapper, shown only by its own test. -->
    <div id="held-wrap" style="position: relative; overflow: hidden; height: 20px">
      <div v-if="held" id="held" v-j3-scroll class="box" style="position: fixed; top: 20px; left: 20px; height: 160px; width: 150px"><div v-for="line in lines" :key="line">{{ line }}</div></div>
    </div>
    <!-- Clipping cards that are not positioned, around nodes that make no containing block. -->
    <div id="contents-card" style="overflow: hidden; height: 40px; width: 260px">
      <div style="display: contents; position: relative">
        <div id="in-contents" v-j3-scroll class="box"><div v-for="line in lines" :key="line">{{ line }}</div></div>
      </div>
    </div>
    <!-- A display contents node draws no box, so its own overflow clips nothing. -->
    <div id="hidden-contents-card" style="overflow: hidden; height: 40px; width: 260px">
      <div style="display: contents; overflow: hidden">
        <div id="in-hidden-contents" v-j3-scroll class="box"><div v-for="line in lines" :key="line">{{ line }}</div></div>
      </div>
    </div>
    <div id="inline-card" style="overflow: hidden; height: 40px; width: 260px">
      <span style="transform: translateX(0); filter: none; contain: paint">
        <div id="in-inline" v-j3-scroll class="box"><div v-for="line in lines" :key="line">{{ line }}</div></div>
      </span>
    </div>
    <div style="height: 200px">Room below the cards</div>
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
