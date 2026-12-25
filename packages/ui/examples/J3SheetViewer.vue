<script setup lang="ts">
import { J3SheetViewer, type J3Sheet } from "@j3w1/ui";

const sheets: readonly J3Sheet[] = [
  {
    name: "Container Goods",
    columns: ["SKU", "Description", "Supplier", "Cartons", "Unit (CNY)", "Total (CNY)", "Status"],
    rows: [
      ["NP-101", "Ceramic mug set 350 ml", "Tallowbox Packaging Co", 14, 420, 5880, "Confirmed"],
      ["NP-102", "Display tray matte black", "Tallowbox Packaging Co", 10, 615, 6150, "Confirmed"],
      ["NP-104", "Shelf bracket steel pair", "Larkspur Port Clearing", 18, 310.5, 5589, "Confirmed"],
      ["NP-108", "Thermal label roll 40 × 20", "North Pier Logistics", 24, 88, 2112, "Confirmed"],
      ["NP-112", "Reinforced export carton", "Tallowbox Packaging Co", 42, 46, 1932, "Checking"],
      ["NP-115", "Moisture silica pack 500 g", "Larkspur Port Clearing", 12, 64, 768, "Confirmed"],
      ["TOTAL", "All 6 line items", "Case HL-2026-14", 120, "—", 22431, "Ready"],
    ],
  },
  {
    name: "FX Splits",
    columns: ["Wire", "Date", "Sent (USD)", "Rate", "Received (CNY)", "Fee (USD)", "Match"],
    rows: [
      ["W12", "Dec 14", 18400, 7.2485, 133372.4, 0, "Matched · R12"],
      ["W14", "Dec 13", 4320.5, 7.241, 31284.74, 25, "Partial · R14"],
      ["W15", "Dec 14", 9200, 7.2485, 66686.2, 0, "Awaiting"],
    ],
  },
];
</script>

<template>
  <J3SheetViewer title="December container goods workbook.xlsx" :sheets="sheets" />
</template>
