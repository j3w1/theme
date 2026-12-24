<script setup lang="ts">
import { J3PnLCalendar, type J3PnLDay } from "@j3w1/ui";

const days: readonly J3PnLDay[] = [
  { day: 1, amount: 1420 },
  { day: 2, amount: -380 },
  { day: 3, amount: 920 },
  { day: 4, amount: 2150 },
  { day: 5, amount: 0 },
  { day: 6, amount: 0 },
  { day: 7, amount: 640 },
  { day: 8, amount: -1120 },
  { day: 9, amount: 1890 },
  { day: 10, amount: 740 },
  { day: 11, amount: 1310 },
  { day: 12, amount: -260 },
  { day: 13, amount: 0 },
  { day: 14, amount: 2480 },
  { day: 15, amount: 510 },
  { day: 16, amount: -690 },
  { day: 17, amount: 1190 },
  { day: 18, amount: 830 },
  { day: 19, amount: 0 },
  { day: 20, amount: 0 },
  { day: 21, amount: 1640 },
  { day: 22, amount: -410 },
  { day: 23, amount: 980 },
  { day: 24, amount: 1520 },
  { day: 25, amount: 0 },
  { day: 26, amount: 420 },
  { day: 27, amount: -890 },
  { day: 28, amount: 2110 },
];
</script>

<template>
  <J3PnLCalendar month="Dec 2026" currency="USD" :days="days" :start-offset="2" />
</template>
