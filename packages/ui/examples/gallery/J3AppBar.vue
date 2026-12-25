<script setup lang="ts">
import { ref } from "vue";
import { J3AppBar, J3Button, J3Cluster, J3Icon, J3IconButton, J3Menu, J3Popover, J3Select, J3Status, J3Switch, J3ToggleButton } from "@j3w1/ui";

const view = ref<string | number>("Overview");
const auto = ref(false);
const stopped = ref(false);
const message = ref("");
</script>

<template>
  <!-- One root keeps the empty status line from taking space. -->
  <div>
    <J3AppBar brand="Workspace">
      <template #brand>
        <J3Select v-model="view" :options="['Overview', 'Releases', 'Settings']">
          <template #trigger="{ toggle, open }">
            <J3Button icon="globe" aria-label="Workspace" :aria-expanded="open" @click="toggle">
              <J3Icon name="down" :size="12" />
            </J3Button>
          </template>
        </J3Select>
      </template>
      <template #actions>
        <J3Popover label="0" icon="agents"><J3Status state="idle" label="No active agents" /></J3Popover>
        <J3Cluster :gap="8">
          <J3Popover label="Inbox" icon="inbox">
            <template #trigger="{ toggle, open }">
              <J3IconButton icon="inbox" label="Inbox" :aria-expanded="open" @click="toggle" />
            </template>
            Nothing new
          </J3Popover>
          <J3Switch v-model="auto" label="Auto" :disabled="stopped" />
          <J3ToggleButton v-model="stopped" label="Stop" icon="stop" variant="danger" />
          <J3Menu label="More" :items="['Activity', 'Settings']" @select="message = $event.label">
            <template #default="{ toggle, open, controls }">
              <J3IconButton label="More" icon="more" aria-haspopup="menu" :aria-expanded="open" :aria-controls="controls" @click="toggle" />
            </template>
          </J3Menu>
        </J3Cluster>
      </template>
    </J3AppBar>
    <small role="status">{{ message }}</small>
  </div>
</template>
