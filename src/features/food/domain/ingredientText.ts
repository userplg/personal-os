/**
 * Ingredients are typed as one line: "Chicken breast, diced". Everything after
 * the first comma is a preparation note, so the shopping list combines
 * "chicken breast, diced" and "chicken breast, sliced" as one ingredient.
 */
export function splitNameAndNote(text: string): { name: string; note: string | null } {
  const index = text.indexOf(',');
  if (index === -1) return { name: text.trim(), note: null };
  return { name: text.slice(0, index).trim(), note: text.slice(index + 1).trim() || null };
}

export function joinNameAndNote(name: string, note: string | null): string {
  return note ? `${name}, ${note}` : name;
}
