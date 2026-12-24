/* The filter of the token, icon and component lists: every word must occur, whatever its case and accents. */

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const searchWords = (query: string) => plain(query).split(/\s+/).filter(Boolean);

export const matchesAll = (text: string, words: readonly string[]) => words.every((word) => plain(text).includes(word));
export const matchesAny = (text: string, words: readonly string[]) => words.some((word) => plain(text).includes(word));
