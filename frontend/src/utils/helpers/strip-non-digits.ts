/** Keeps only 0-9 for roll / numeric-only fields. */
export const stripNonDigits = (value: string) => value.replace(/\D/g, '');
