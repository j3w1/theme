<script setup lang="ts">
import { ref } from "vue";
import { J3Disclosure, J3Stack } from "@j3w1/ui";

const redactionOpen = ref(true);
const telemetryOpen = ref(false);
const exportsOpen = ref(false);
const included = ["Wire matcher", "PDF redactor", "Sheet normaliser", "FX cache", "Label checksum", "Batch verifier"];
</script>

<template>
  <div class="group">
    <small class="caption">Stacked disclosures with inset hairlines (one open with indented bullets)</small>
    <div class="stack">
      <div class="fold">
        <J3Disclosure v-model:open="redactionOpen" label="How local redaction works">
          <p class="copy">Sensitive fields stay masked on disk and in screenshots until revealed.</p>
          <ul class="points">
            <li>Press and hold to inspect a masked account or document preview.</li>
            <li>Release to restore redaction immediately with zero session persistence.</li>
          </ul>
        </J3Disclosure>
      </div>
      <div class="fold">
        <J3Disclosure v-model:open="telemetryOpen" label="What session telemetry is kept">
          <p class="copy">Only viewer zoom level, page number and privacy mask toggle stay in memory for the current tab.</p>
        </J3Disclosure>
      </div>
      <div class="fold">
        <J3Disclosure v-model:open="exportsOpen" label="Where exported bundles are written">
          <p class="copy">Exports write to the selected local folder and never upload files automatically.</p>
        </J3Disclosure>
      </div>
    </div>
  </div>
  <J3Stack :gap="6">
    <small class="caption">Compact summary variant (“Included: … and 3 more”)</small>
    <J3Disclosure variant="summary" summary-prefix="Included" :summary-items="included" />
  </J3Stack>
</template>

<style scoped>
.group {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-6);
  min-width: 0;
}

.caption {
  font-size: var(--v5-type-font-caption);
  line-height: calc(1.230769rem * 0.8125);
  color: var(--color-v5-subtle);
}

.stack {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.fold {
  position: relative;
}

.fold + .fold::before {
  content: "";
  position: absolute;
  top: 0;
  right: var(--v5-size-space-12);
  left: var(--v5-size-space-12);
  height: 1px;
  background: var(--color-v5-line);
  pointer-events: none;
}

.copy {
  margin: 0;
  line-height: 1.55;
}

.points {
  display: grid;
  gap: var(--v5-size-space-4);
  margin: var(--v5-size-space-6) 0 0;
  padding-inline-start: 18px;
  line-height: 1.55;
}

/* On phones v1.38 sets this paragraph in the reading size. */
@media (max-width: 800px) {
  .copy {
    font-size: var(--v5-type-font-panel);
    line-height: 1.6;
  }
}
</style>
