/** وقت الرياض 12 ساعة بأرقام لاتينية. */
export const hm = (t?: string | null) => (t ? new Date(t).toLocaleTimeString("ar-SA-u-nu-latn", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }) : "—");
