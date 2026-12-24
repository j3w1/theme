<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Cluster, J3FileBrowser, J3TextField, type J3FileBrowserRow } from "@j3w1/ui";

const folders = ["Apps", "Attachments", "Audiobooks", "Desktop", "Documents", "Music", "Pictures", "Settings", "Videos"];
const tree = [{
  id: "personal",
  label: "Personal",
  children: folders.map((label) => ({
    id: label.toLowerCase(), label, children: [{ id: `${label.toLowerCase()}-archive`, label: "Archive" }],
  })),
}];
const file = (
  name: string, date: string, time: number, type: string, size: string, bytes: number, group: string,
  kind: J3FileBrowserRow["kind"] = "file",
): J3FileBrowserRow => ({ id: name, name, date, time, timeUnit: "mmdd", type, size, bytes, group, kind });

const rows = ref<J3FileBrowserRow[]>([
  file("release-notes-5.0.md", "Dec 12, 06:55", 1212.0655, "MD File", "341 KB", 349184, "Today"),
  file("theme-renovation-prompt.md", "Dec 12, 05:08", 1212.0508, "MD File", "15.0 KB", 15360, "Today"),
  file("j3w1 theme 5.0 docs.html", "Dec 12, 04:55", 1212.0455, "HTML Document", "2.74 MB", 2873098, "Today"),
  file("handoff-2026-12-12.md", "Dec 12, 04:41", 1212.0441, "MD File", "42.7 KB", 43725, "Today"),
  file("carton-marks.zip", "Dec 12, 03:35", 1212.0335, "Compressed (zipped) Folder", "286 KB", 292864, "Today", "zip"),
  file("Screenshot 2026-12-09 102647.png", "Dec 9, 10:27", 1209.1027, "PNG File", "525 KB", 537600, "Earlier this week", "image"),
  file("label-sheet-preview.png", "Dec 9, 10:26", 1209.1026, "PNG File", "259 KB", 265216, "Earlier this week", "image"),
  file("actions-bolt.png", "Dec 5, 17:31", 1205.1731, "PNG File", "4.54 KB", 4649, "Last week", "image"),
  file("setup_x64.exe", "Dec 5, 11:50", 1205.115, "Application", "35.7 MB", 37434163, "Last week"),
  file("carton-front.jpg", "Dec 4, 16:43", 1204.1643, "JPG File", "187 KB", 191488, "Last week", "image"),
  file("carton-side.jpg", "Dec 4, 16:42", 1204.1642, "JPG File", "736 KB", 753664, "Last week", "image"),
  file("pallet-label.jpg", "Dec 4, 16:42", 1204.16421, "JPG File", "183 KB", 187392, "Last week", "image"),
  file("customs-form.jpg", "Dec 4, 16:41", 1204.1641, "JPG File", "116 KB", 118784, "Last week", "image"),
  file("Shipment photos", "Dec 4, 23:51", 1204.2351, "File folder", "", 0, "Last week", "folder"),
  file("Supplier invoices", "Dec 3, 09:35", 1203.0935, "File folder", "", 0, "Last week", "folder"),
]);
const folder = ref<string | number>("personal");
const expanded = ref<(string | number)[]>(["personal"]);
const selected = ref<string | number>("handoff-2026-12-12.md");
const clipboard = ref<J3FileBrowserRow | null>(null);
const renaming = ref(false);
const newName = ref("");
const note = ref("");
const current = computed(() => rows.value.find((row) => row.id === selected.value));

function add(pattern: string, type: string, size: string, bytes: number, kind: J3FileBrowserRow["kind"]): void {
  let number = 1;
  while (rows.value.some((row) => row.id === pattern.replace("#", String(number)))) number += 1;
  const name = pattern.replace("#", String(number));
  rows.value.unshift(file(name, "Dec 12, 19:02", 1212.1902, type, size, bytes, "Today", kind));
  selected.value = name;
}

function run(command: string): void {
  const row = current.value;
  const copied = clipboard.value;
  if (command === "New Folder") add("New folder (#)", "File folder", "", 0, "folder");
  else if (command === "New Markdown file") add("Untitled-#.md", "MD File", "0 KB", 0, "file");
  else if (command === "New Text document") add("Untitled-#.txt", "Text Document", "0 KB", 0, "file");
  else if (command === "Paste" && copied) {
    add(copied.name.replace(/(\.[^.]+)?$/, " - Copy (#)$1"), copied.type ?? "", copied.size ?? "", copied.bytes ?? 0, copied.kind);
  } else if (row) {
    if (command === "Copy" || command === "Cut") clipboard.value = row;
    if (command === "Cut" || command === "Delete") {
      rows.value = rows.value.filter((item) => item !== row);
      selected.value = "";
    }
    if (command === "Rename") {
      newName.value = row.name;
      renaming.value = true;
    }
  }
  note.value = `${command} · local preview`;
}

function rename(): void {
  const name = newName.value.trim();
  const from = selected.value;
  if (!name || rows.value.some((row) => row.id === name && row.id !== from)) return;
  rows.value = rows.value.map((row) => (row.id === from ? { ...row, id: name, name } : row));
  selected.value = name;
  renaming.value = false;
}
</script>

<template>
  <J3FileBrowser
    v-model="folder"
    v-model:expanded="expanded"
    v-model:selected="selected"
    explorer
    :tabs="[{ label: 'Downloads', icon: 'download' }]"
    :path="['Downloads']"
    :items="tree"
    :rows="rows"
    :pinned="[{ label: 'Desktop', icon: 'pc' }, { label: 'Downloads', icon: 'download' }]"
    :total="531 + rows.length"
    :clipboard="clipboard !== null"
    @command="run"
  />
  <form v-if="renaming" @submit.prevent="rename">
    <J3Cluster>
      <J3TextField v-model="newName" label="New name" />
      <J3Button variant="primary" type="submit">Rename</J3Button>
      <J3Button @click="renaming = false">Cancel</J3Button>
    </J3Cluster>
  </form>
  <p v-if="note" role="status">{{ note }}</p>
</template>
