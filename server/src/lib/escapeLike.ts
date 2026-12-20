/**
 * Escapes PostgreSQL LIKE/ILIKE wildcard characters (%, _, \) so user input
 * is matched literally.
 */
export function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (match) => `\\${match}`);
}
