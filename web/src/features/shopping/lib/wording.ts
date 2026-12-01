/** "פריט אחד" or "3 פריטים". */
export function itemCount(n: number): string {
  return n === 1 ? 'פריט אחד' : `${n} פריטים`
}

/** The undo toast after deleting items. */
export function deletedMessage(names: readonly string[]): string {
  if (names.length === 1) return `נמחק מהרשימה: ${names[0]}`
  return `נמחקו ${itemCount(names.length)}`
}

/** The undo toast after "ביטול סימון". */
export function uncheckedMessage(n: number): string {
  return n === 1 ? 'פריט אחד חזר לרשימה' : `${n} פריטים חזרו לרשימה`
}

/** The undo toast after finishing a trip. */
export function tripMessage(n: number, withExpense: boolean): string {
  const moved = n === 1 ? 'פריט אחד עבר להיסטוריה' : `${n} פריטים עברו להיסטוריה`
  return withExpense ? `הקנייה נשמרה והוספה להתחשבנות. ${moved}` : `הקנייה נשמרה. ${moved}`
}
