import type { J3StatusState } from "../metadata/display";
import type {
  J3HandoffItem,
  J3HandoffItemStatus,
  J3HandoffStage,
  J3HandoffStageId,
  J3HandoffStep,
} from "../metadata/handoff";

export interface J3HandoffField {
  readonly text: string;
  readonly recorded: boolean;
}

export interface J3NormalizedHandoffStage {
  readonly id: J3HandoffStageId;
  readonly key: string;
  readonly index: number;
  readonly label: string;
  readonly role: J3HandoffField;
  readonly state: J3StatusState | null;
  readonly time: J3HandoffField;
  readonly summary: string | null;
  readonly raw: J3HandoffStage;
}

export interface J3NormalizedHandoffItem {
  readonly id: string;
  readonly label: string;
  readonly status: J3HandoffItemStatus;
  readonly value: J3HandoffField;
  readonly reason: J3HandoffField;
  readonly kind: string | null;
  readonly raw: J3HandoffItem;
}

export interface J3NormalizedHandoffStep {
  readonly id: string | number;
  readonly key: string;
  readonly index: number;
  readonly stepCode: string;
  readonly from: J3HandoffStageId;
  readonly to: J3HandoffStageId;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly label: string;
  readonly state: J3StatusState | null;
  readonly time: J3HandoffField;
  readonly live: boolean;
  readonly items: readonly J3NormalizedHandoffItem[];
  readonly passed: readonly J3NormalizedHandoffItem[];
  readonly dropped: readonly J3NormalizedHandoffItem[];
  readonly flagged: readonly J3NormalizedHandoffItem[];
  readonly raw: J3HandoffStep;
}

export interface J3HandoffSummary {
  readonly stageCount: number;
  readonly handoffCount: number;
  readonly passedCount: number;
  readonly droppedCount: number;
  readonly flaggedCount: number;
}

export interface J3HandoffTableRow {
  readonly key: string;
  readonly handoffId: string | number;
  readonly stepCode: string;
  readonly route: string;
  readonly handoffTime: J3HandoffField;
  readonly itemLabel: string;
  readonly status: J3HandoffItemStatus | "empty";
  readonly statusGlyph: string;
  readonly statusText: string;
  readonly value: J3HandoffField;
  readonly reason: J3HandoffField;
}

export interface J3HandoffCurveGeometry {
  readonly viewBox: string;
  readonly width: number;
  readonly height: number;
  readonly path: string;
  readonly start: { readonly x: number; readonly y: number };
  readonly end: { readonly x: number; readonly y: number };
  readonly mid: { readonly x: number; readonly y: number };
  readonly arrow: string;
}

export const DEFAULT_NOT_RECORDED = "Not recorded";

export const HANDOFF_STATUS_META: Record<
  J3HandoffItemStatus,
  { readonly glyph: string; readonly label: string; readonly heading: string }
> = {
  passed: { glyph: "✓", label: "Passed", heading: "Passed along" },
  dropped: { glyph: "✕", label: "Dropped", heading: "Left behind" },
  flagged: { glyph: "▲", label: "Flagged", heading: "Flagged" },
};

export function cleanText(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

export function formatRecorded(
  value: string | number | null | undefined,
  notRecordedLabel: string = DEFAULT_NOT_RECORDED,
): J3HandoffField {
  const cleaned = cleanText(value);
  if (cleaned === null) {
    return { text: notRecordedLabel, recorded: false };
  }
  return { text: cleaned, recorded: true };
}

export function formatStepCode(index: number): string {
  return String(index + 1).padStart(2, "0");
}

export function normalizeHandoffStages(
  stages: readonly J3HandoffStage[] | undefined,
  notRecordedLabel: string = DEFAULT_NOT_RECORDED,
): readonly J3NormalizedHandoffStage[] {
  if (!Array.isArray(stages) || stages.length === 0) return [];
  return stages.map((stage, index) => {
    const id = stage.id ?? `stage-${index + 1}`;
    const label = cleanText(stage.label) ?? notRecordedLabel;
    return {
      id,
      key: `stage:${String(id)}`,
      index,
      label,
      role: formatRecorded(stage.role, notRecordedLabel),
      state: (cleanText(stage.state) as J3StatusState | null),
      time: formatRecorded(stage.time, notRecordedLabel),
      summary: cleanText(stage.summary),
      raw: stage,
    };
  });
}

function normalizeItemStatus(status: unknown): J3HandoffItemStatus {
  if (status === "dropped" || status === "flagged" || status === "passed") {
    return status;
  }
  return "passed";
}

export function normalizeHandoffSteps(
  handoffs: readonly J3HandoffStep[] | undefined,
  stages: readonly J3NormalizedHandoffStage[],
  notRecordedLabel: string = DEFAULT_NOT_RECORDED,
): readonly J3NormalizedHandoffStep[] {
  if (!Array.isArray(handoffs) || handoffs.length === 0) return [];
  const stageById = new Map<string, J3NormalizedHandoffStage>();
  for (const stage of stages) {
    stageById.set(String(stage.id), stage);
  }

  return handoffs.map((handoff, index) => {
    const id = handoff.id ?? `handoff-${index + 1}`;
    const fromStage = stageById.get(String(handoff.from));
    const toStage = stageById.get(String(handoff.to));
    const fromLabel = fromStage ? fromStage.label : (cleanText(handoff.from) ?? notRecordedLabel);
    const toLabel = toStage ? toStage.label : (cleanText(handoff.to) ?? notRecordedLabel);
    const stepCode = formatStepCode(index);
    const label = cleanText(handoff.label) ?? `${fromLabel} → ${toLabel}`;

    const rawItems: readonly J3HandoffItem[] = Array.isArray(handoff.items) ? handoff.items : [];
    const items: J3NormalizedHandoffItem[] = rawItems.map((item: J3HandoffItem, itemIndex: number) => ({
      id: String(item.id ?? `${String(id)}-item-${itemIndex + 1}`),
      label: cleanText(item.label) ?? notRecordedLabel,
      status: normalizeItemStatus(item.status),
      value: formatRecorded(item.value, notRecordedLabel),
      reason: formatRecorded(item.reason, notRecordedLabel),
      kind: cleanText(item.kind),
      raw: item,
    }));

    return {
      id,
      key: `handoff:${String(id)}`,
      index,
      stepCode,
      from: handoff.from,
      to: handoff.to,
      fromLabel,
      toLabel,
      label,
      state: (cleanText(handoff.state) as J3StatusState | null),
      time: formatRecorded(handoff.time, notRecordedLabel),
      live: Boolean(handoff.live),
      items,
      passed: items.filter((item) => item.status === "passed"),
      dropped: items.filter((item) => item.status === "dropped"),
      flagged: items.filter((item) => item.status === "flagged"),
      raw: handoff,
    };
  });
}

export function summarizeHandoffs(
  stages: readonly J3NormalizedHandoffStage[],
  handoffs: readonly J3NormalizedHandoffStep[],
): J3HandoffSummary {
  let passedCount = 0;
  let droppedCount = 0;
  let flaggedCount = 0;
  for (const step of handoffs) {
    passedCount += step.passed.length;
    droppedCount += step.dropped.length;
    flaggedCount += step.flagged.length;
  }
  return {
    stageCount: stages.length,
    handoffCount: handoffs.length,
    passedCount,
    droppedCount,
    flaggedCount,
  };
}

export function buildHandoffTableRows(
  handoffs: readonly J3NormalizedHandoffStep[],
  notRecordedLabel: string = DEFAULT_NOT_RECORDED,
): readonly J3HandoffTableRow[] {
  const rows: J3HandoffTableRow[] = [];
  for (const step of handoffs) {
    const route = `${step.fromLabel} → ${step.toLabel}`;
    if (step.items.length === 0) {
      rows.push({
        key: `${step.key}:empty`,
        handoffId: step.id,
        stepCode: step.stepCode,
        route,
        handoffTime: step.time,
        itemLabel: "No handoff items recorded",
        status: "empty",
        statusGlyph: "—",
        statusText: notRecordedLabel,
        value: { text: notRecordedLabel, recorded: false },
        reason: { text: notRecordedLabel, recorded: false },
      });
      continue;
    }
    for (const item of step.items) {
      const meta = HANDOFF_STATUS_META[item.status];
      rows.push({
        key: `${step.key}:${item.id}`,
        handoffId: step.id,
        stepCode: step.stepCode,
        route,
        handoffTime: step.time,
        itemLabel: item.label,
        status: item.status,
        statusGlyph: meta.glyph,
        statusText: meta.label,
        value: item.value,
        reason:
          item.status === "passed" && !item.reason.recorded
            ? { text: "—", recorded: true }
            : item.reason,
      });
    }
  }
  return rows;
}

export function buildConnectorCurve(
  index: number,
  orientation: "horizontal" | "vertical",
): J3HandoffCurveGeometry {
  if (orientation === "vertical") {
    const width = 120;
    const height = 40;
    const flip = index % 2 === 1;
    const x1 = flip ? 74 : 46;
    const x2 = flip ? 46 : 74;
    const y1 = 5;
    const y2 = 34;
    const midY = 20;
    const path = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
    const arrow = `M ${x2 - 4} ${y2 - 6} L ${x2} ${y2} L ${x2 + 4} ${y2 - 6} L ${x2} ${y2 - 4.2} Z`;
    return {
      viewBox: `0 0 ${width} ${height}`,
      width,
      height,
      path,
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      mid: { x: width / 2, y: midY },
      arrow,
    };
  }

  const width = 44;
  const height = 40;
  const even = index % 2 === 0;
  const y1 = 20;
  const y2 = 20;
  const x1 = 4;
  const x2 = 39;
  const c1y = even ? 6 : 34;
  const c2y = even ? 34 : 6;
  const path = `M ${x1} ${y1} C 16 ${c1y}, 28 ${c2y}, ${x2} ${y2}`;
  const arrow = `M ${x2 - 6} ${y2 - 3.5} L ${x2} ${y2} L ${x2 - 6} ${y2 + 3.5} L ${x2 - 4.2} ${y2} Z`;
  return {
    viewBox: `0 0 ${width} ${height}`,
    width,
    height,
    path,
    start: { x: x1, y: y1 },
    end: { x: x2, y: y2 },
    mid: { x: width / 2, y: height / 2 },
    arrow,
  };
}
