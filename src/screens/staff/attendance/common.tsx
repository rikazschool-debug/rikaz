import React from "react";
import { View } from "react-native";
import { SBadge } from "../../../components/student/SKit";
import { AppText } from "../../../components/ui";
import { DAY_STATUS } from "../../../api/staff-attendance";
import { ltr } from "../students/kit";

export { ltr };
export { hm } from "./time";
/** yyyy/mm/dd معزول LTR من نص yyyy-mm-dd. */
export const ymd = (d?: string | null) => (d ? ltr(String(d).slice(0, 10).replace(/-/g, "/")) : "—");
const TONE: Record<string, "mint" | "amber" | "danger" | "muted" | "blue"> = { present: "mint", late: "amber", pending_review: "muted", absent: "danger", excused: "blue", in_school_absent: "danger" };
export const StatusPill: React.FC<{ s: string }> = ({ s }) => <SBadge label={DAY_STATUS[s] ?? s} tone={TONE[s] ?? "muted"} />;
export const Hint: React.FC<{ children: React.ReactNode }> = ({ children }) => <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{children}</AppText>;
export const Gap: React.FC<{ children: React.ReactNode }> = ({ children }) => <View style={{ gap: 10 }}>{children}</View>;
export const DAY_LABEL: Record<string, string> = { present: "حاضر", late: "متأخر", absent: "غائب", excused: "بعذر", in_school_absent: "دخل المدرسة ولم يحضر الفصل", pending_review: "بانتظار المراجعة" };
