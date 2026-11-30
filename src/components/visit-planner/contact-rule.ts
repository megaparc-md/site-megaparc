/**
 * The contact rule of the chat (cb, RC7 — server/assistant/src/contact.ts · validContact), so the planner, the chat and the server
 * accept the same values (OWNER «FINAL CUSTOMER CONTACT REQUIREMENTS», 30.11). The server is the judge; the site only answers the
 * visitor early. One rule on the site — the chat window's own module (site integration B, 30.11), which normalises exactly as the
 * server does (a tab or a line break inside a value becomes a space, other control characters go).
 */
export { emailOk, nameOk, phoneOk } from "@/components/assistant/contact";
