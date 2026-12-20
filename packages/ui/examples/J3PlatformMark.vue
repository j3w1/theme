<script setup lang="ts">
import { J3Chip, J3Cluster, J3PlatformMark, registerMarks } from "@j3w1/ui";

registerMarks({
  north: {
    svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>',
    color: "#ffa2a7",
  },
});
</script>

<template>
  <J3Cluster>
    <J3Chip><J3PlatformMark platform="north" /> north</J3Chip>
    <J3Chip><J3PlatformMark platform="aliwangwang" /> AliWangwang</J3Chip>
    <J3Chip><J3PlatformMark platform="telegram" /> Telegram</J3Chip>
    <J3Chip><J3PlatformMark platform="wechat" :brand="false" /> WeChat mono</J3Chip>
    <J3Chip><J3PlatformMark platform="github" :brand="false" /> GitHub</J3Chip>
  </J3Cluster>
</template>
