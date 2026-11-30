/**
 * The visitor's contact data before the first message (OWNER «FINAL CUSTOMER CONTACT REQUIREMENTS», 30.11): a name, a telephone
 * and an e-mail, all required. The SAME rule as the server's (server/assistant/src/contact.ts) — the server checks again and
 * refuses with name_required / phone_invalid / email_invalid. Kept in the window's memory only (never in any browser storage).
 *
 *   every value  NFC, control characters removed, trimmed, inner whitespace collapsed to one space
 *   name         2–80 characters, at least one letter
 *   phone        at most 32 characters of + digits space ( ) - . (a + only first); 8–15 digits, a leading «00» not counted
 *   e-mail       at most 120 characters: local part (1–64) @ dot-separated labels, the last one at least 2 letters
 */
export type ContactInput = { name: string; phone: string; email: string };
export type ContactField = keyof ContactInput;
export type ContactCheck = { ok: true; value: ContactInput } | { ok: false; errors: Partial<Record<ContactField, true>> };

const PHONE = /^\+?[0-9 ()\-.]+$/;
const EMAIL = /^[^\s@<>()",;:]{1,64}@(?:[^\s@<>()",;:.]+\.)+\p{L}{2,63}$/u;

const tidy = (value: string) =>
  value
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/* one field each — the same rule for the chat window and the Visit Planner (visit-planner/contact-rule.ts re-exports them) */
export const nameOk = (raw: string) => {
  const name = tidy(raw);
  return name.length >= 2 && name.length <= 80 && /\p{L}/u.test(name);
};
export const phoneOk = (raw: string) => {
  const phone = tidy(raw);
  const digits = (phone.match(/\d/g) ?? []).length - (phone.startsWith("00") ? 2 : 0);
  return phone.length <= 32 && PHONE.test(phone) && digits >= 8 && digits <= 15;
};
export const emailOk = (raw: string) => {
  const email = tidy(raw);
  return email.length <= 120 && EMAIL.test(email);
};

export function checkContact(input: ContactInput): ContactCheck {
  const errors: Partial<Record<ContactField, true>> = {};
  if (!nameOk(input.name)) errors.name = true;
  if (!phoneOk(input.phone)) errors.phone = true;
  if (!emailOk(input.email)) errors.email = true;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name: tidy(input.name), phone: tidy(input.phone), email: tidy(input.email) } };
}
