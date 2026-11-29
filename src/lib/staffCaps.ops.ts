// Ops workstream (ws/14) capability helpers — same logic as the web (rikazschool-debug/smart-school-management).
// All caps are server-computed (mt_me / support_caps / mq_caps / au_me); these are pure helpers over their results.
import type { MtKind, MtMe } from "../api/staff-ops";

/** هل يملك أي قدرة صيانة لهذا النوع (في أي فرع)؟ — مطابق hasKind في الويب. */
export const mtHasKind = (me: MtMe | undefined | null, k: MtKind): boolean =>
  !!me?.enabled && !!me.caps && Object.values(me.caps[k]).some((s) => s.length > 0);
/** إدارة أسطول الباصات — مطابق canFleet في الويب. */
export const mtCanFleet = (me: MtMe | undefined | null): boolean => (me?.caps?.bus.fleet.length ?? 0) > 0;
