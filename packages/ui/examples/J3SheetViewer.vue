<script setup lang="ts">
import { ref } from "vue";
import { J3SheetViewer, type J3Sheet, type J3SheetSelection } from "@j3w1/ui";

const active = ref("");
const sheets: readonly J3Sheet[] = [
  {
    name: "Container Goods",
    columns: ["SKU", "Description", "Supplier", "Cartons", "Unit (CNY)", "Total (CNY)", "Status"],
    rows: [
      ["NP-101", "Ceramic mug set 350 ml", "Tallowbox Packaging Co", 14, 420, 5880, "Confirmed"],
      ["NP-102", "Display tray matte black", "Tallowbox Packaging Co", 10, 615, 6150, "Confirmed"],
      ["NP-104", "Shelf bracket steel pair", "Larkspur Port Clearing", 18, 310.5, 5589, "Checking"],
    ],
  },
  {
    name: "FX Splits",
    columns: ["Wire", "Date", "Sent (USD)", "Rate", "Received (CNY)"],
    rows: [
      ["W12", "Dec 14", 18400, 7.2485, 133372.4],
      ["W14", "Dec 13", 4320.5, 7.241, 31284.74],
    ],
  },
];

function onSelect(selection: J3SheetSelection): void {
  active.value = `${selection.sheet} ${selection.ref}`;
}
</script>

<template>
  <J3SheetViewer title="December container goods workbook.xlsx" :sheets="sheets" @select="onSelect" />
  <p>Active cell: {{ active || "Container Goods A1" }}</p>
</template>
