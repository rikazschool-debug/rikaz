import type { AdMe, FmCaps, OdCaps, Sch } from "../../../api/staff-admissions";

/**
 * صلاحيات مسار القبول والوثائق والخريطة. القراءة من RPC الخادم نفسها التي يستعملها الويب
 * (ad_me / od_caps / fm_caps): الدور الافتراضي + المنح − bt_* لكل فرع. الواجهة تخفي وتعطّل فقط؛ الخادم هو الحكم.
 * مفاتيح الصلاحية: admissions.{view,view_branch,create,edit,contact,assign,transfer,decide,export,link,students,settings}
 *  · org_docs.{view,create,edit,download} · school_map.{view,create,edit(يشمل الحذف)}.
 */
export const AD_KEYS = ["view", "view_branch", "create", "edit", "contact", "assign", "transfer", "decide", "export", "link", "students", "settings"] as const;

export const uniqSchools = (a: Sch[][]): Sch[] => [...new Map(a.flat().map((s) => [s.id, s])).values()];
export const adHasAccess = (m: AdMe | undefined | null) => !!m?.enabled && !!m.caps && (m.caps.view.length > 0 || m.caps.view_branch.length > 0 || !!m.org_level);
export const adCanSettings = (m: AdMe) => !!m.org_level || (m.caps?.settings.length ?? 0) > 0;
export const adCanCreate = (m: AdMe) => (m.caps?.create.length ?? 0) > 0;

export const odCanView = (c: OdCaps) => c.owner || c.group.view || c.schools.some((s) => s.view);
export const odCanCreate = (c: OdCaps) => c.owner || c.group.create || c.schools.some((s) => s.create);
/** نطاق الوثيقة: null = المجموعة. */
export const odCan = (c: OdCaps, a: "create" | "edit" | "download", sid: string | null) => c.owner || (sid ? !!c.schools.find((s) => s.id === sid)?.[a] : c.group[a]);
/** المتعهد يرتبط بعدة مدارس: التعديل يتطلب الصلاحية في كلها، والتنزيل في إحداها (كما الويب). */
export const odCanAll = (c: OdCaps, a: "edit" | "download", ids: string[]) => c.owner || ids.every((id) => !!c.schools.find((s) => s.id === id)?.[a]);
export const odCanAny = (c: OdCaps, a: "download", ids: string[]) => c.owner || ids.some((id) => !!c.schools.find((s) => s.id === id)?.[a]);

export const fmVisible = (c: FmCaps) => c.schools.filter((s) => s.view);
