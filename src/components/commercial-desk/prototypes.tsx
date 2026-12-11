"use client";

/**
 * COMMERCIAL DESK — THE PROTOTYPES' ONE ENTRY (OWNER «FINAL DESIGN & CORE FUNCTIONALITY», 10.12.2026).
 * The media library, the commercial-offer builder the vacancies and the contracts (RM 10.12) are interactive prototypes of the demonstration cabinet: seed data, the real
 * catalogue of the objects' files, a visible «prototype» mark. They are imported ONLY through this module — the production edition
 * aliases it to src/editions/production/desk-prototypes.tsx (next.config.ts), so their code and wording never reach that artifact —
 * and they show only in the demonstration mode (no booking server): the working cabinet never offers what is not built.
 */
import { serverMode } from "@/components/visit-planner/remote";

export const PROTOTYPES_ON = !serverMode;
export { MediaLibraryPrototype, PropertyMediaTab, hasPropertyMedia, usePropertyMediaLabel } from "@/components/commercial-desk/proto-media";
export { OfferPrototype } from "@/components/commercial-desk/proto-offers";
export { VacanciesPrototype } from "@/components/commercial-desk/proto-careers";
// «Активный поиск» (0b) and «Договоры» (22) — OWNER «FINAL BUSINESS ARCHITECTURE»: views over the funnel's own-search opportunities and its contracts
export { ActiveSearchPrototype } from "@/components/commercial-desk/proto-search";
export { ContractsPrototype } from "@/components/commercial-desk/proto-contracts";
// 86 · «Маркетинг и финансы» (RM «FINAL BUSINESS ARCHITECTURE», 10.12.2026): «Каналы привлечения · Все каналы», «Контент-план», «Партнёры · Рекомендации»
export { ChannelsPrototype } from "@/components/commercial-desk/proto-channels";
export { ContentPlanPrototype } from "@/components/commercial-desk/proto-content-plan";
export { RecommendationsPrototype, useRecommendationsTabLabel } from "@/components/commercial-desk/proto-recs";
// «Задачи» → «Поручения» (assignments) and «Согласования» (approvals; DealApprovalsTab = the approvals of one opportunity) — OWNER 11.12.2026
export { AssignmentsPrototype } from "@/components/commercial-desk/proto-assignments";
export { ApprovalsPrototype, DealApprovalsTab } from "@/components/commercial-desk/proto-approvals";
export { useApprovalsTabLabels } from "@/components/commercial-desk/proto-approvals-text";
// «Аналитика» → «Search & Market Intelligence» (OWNER 11.12.2026): the workspace and the labels of the two parts of the section
export { SearchIntelPrototype } from "@/components/commercial-desk/proto-intel";
export { useIntelPartLabels } from "@/components/commercial-desk/proto-intel-common";
