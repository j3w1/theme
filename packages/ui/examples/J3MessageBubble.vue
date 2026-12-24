<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Card, J3Link, J3MessageBubble } from "@j3w1/ui";
import parcel from "./assets/parcel.svg";

const note = ref("");
const upload = ref<"failed" | "sent">("failed");
</script>

<template>
  <div class="variants">
    <div role="list" aria-label="Message bubble variants">
      <small class="caption">Edited message</small>
      <J3MessageBubble
        text="Updated the Ember syntax contrast ratios on #000000."
        time="09:12"
        state="edited"
        :reactions="['✓ 3', '🔥 1']"
        @react="note = 'Reaction selected'"
      />
      <small class="caption own">Reply</small>
      <J3MessageBubble
        text="Checked every token."
        reply="Ana · Updated the Ember syntax contrast ratios on #000000."
        time="09:14"
        state="read"
        own
      />
      <small class="caption">Link preview &amp; file attachment</small>
      <J3MessageBubble text="Release notes" time="09:15" position="first">
        Release notes · <J3Link href="#main" label="docs/changelog" />
        <J3Card title="Release 5.0.0">Components, motion tokens, Ember scheme.</J3Card>
      </J3MessageBubble>
      <J3MessageBubble text="Signed tarball" file="j3w1-ui-5.0.0.tgz" size="412 KB" time="09:16" position="last" />
      <small class="caption">Review an image</small>
      <J3MessageBubble text="Review the package" :image="parcel" alt="Packing slip" time="09:17">
        <template #actions>
          <J3Button variant="primary" @click="note = 'Approved locally'">Approve</J3Button>
          <J3Button @click="note = 'On hold'">Hold</J3Button>
        </template>
      </J3MessageBubble>
      <small class="caption own">Delivery exceptions</small>
      <J3MessageBubble
        text="Uploading build"
        :state="upload"
        error="Network timeout"
        time="09:18"
        own
        @retry="upload = 'sent'"
      />
      <J3MessageBubble state="deleted" time="09:19" own />
    </div>
    <small role="status">{{ note }}</small>
  </div>
</template>

<style scoped>
.variants {
  width: min(100%, 560px);
  margin-inline: auto;
  padding-bottom: var(--v5-size-space-6);
}

.caption {
  display: block;
  margin-block: 12px 0;
  color: var(--color-v5-subtle);
  font-size: 11px;
  line-height: 1rem;
}

.caption:first-child {
  margin-top: 0;
}

/* Only for the layout of this page: the bubbles stand 8 px apart, as in a J3MessageList. An app uses the list. */
.variants :deep(.j3-message-bubble:not(.j3-message-bubble--grouped)) {
  margin-top: var(--v5-size-space-8);
}

.caption.own {
  text-align: end;
}
</style>
