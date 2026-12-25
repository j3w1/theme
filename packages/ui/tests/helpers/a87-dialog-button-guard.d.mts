export interface A87DialogButtonGuardSources {
  buttonMetadataSource?: string;
  buttonCssSource?: string;
}

export function assertNoJ3ButtonDialogToneHook(sources?: A87DialogButtonGuardSources): void;

export function buildA87DialogButtonEntries<T>(entries: T, sources?: A87DialogButtonGuardSources): T;
