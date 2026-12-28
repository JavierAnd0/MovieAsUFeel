/** Username from what people paste: "dave", "@dave" or a profile URL. Null when it can't be one. */
export function normalizeUsername(input: string): string | null {
  const match = input.trim().match(
    /^(?:(?:https?:\/\/)?(?:www\.)?letterboxd\.com\/([\w-]{2,30})(?:[/?#].*)?|@?([\w-]{2,30}))$/i,
  );
  return match?.[1] ?? match?.[2] ?? null;
}
