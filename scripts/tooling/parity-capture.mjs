// Shared by parity-lib.mjs and classified-report.mjs; it imports nothing, so the report tool stays light.
/** A not applicable capture was never taken, so any result on it is false. */
export const hasComparison = c => c.pass === true || c.rasterOnly === true || c.rectsAllowed === true || Boolean(c.notComparable) || Boolean(c.facts) ||
  Boolean(c.record?.kit) || Boolean(c.record?.v138) || c.differences?.length > 0 || c.rectDeltas?.length > 0 || c.allowed?.length > 0 ||
  c.shiftAttempts?.length > 0 || Boolean(c.shifted) || Object.entries(c.pixels ?? {}).some(([key, value]) => key !== "changed" || value !== 0);
