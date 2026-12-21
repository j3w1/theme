// Isolated J3Menu adapter for J3FileBrowser explorer commands (C5-08, #294).
// Kept behind one import boundary so any upstream J3Menu (#274 / PR #465) API revision
// touches only this module.
import J3Menu from "../components/J3Menu.vue";
import type { J3MenuEntry, J3MenuItem } from "../metadata/menu";

export { J3Menu };
export type { J3MenuEntry, J3MenuItem };

export function toExplorerMenuItems(labels: readonly string[]): J3MenuItem[] {
  return labels.map((label) => ({ label, value: label }));
}
