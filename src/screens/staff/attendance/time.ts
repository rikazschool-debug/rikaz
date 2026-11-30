import { localeOf } from "../../../i18n/pure";
/** وقت الرياض 12 ساعة بأرقام لاتينية. */
export const hm = (t?: string | null) => (t ? new Date(t).toLocaleTimeString(localeOf(), { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }) : "—");
