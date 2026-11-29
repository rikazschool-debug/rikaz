/** عرض العام الدراسي كما في الويب (academic-year.ts): «1448/1449 هـ» أو «2026/2027 م»؛ الاسم المخزّن لا يتغير. */
export function formatAcademicYearAr(name: string | null | undefined): string {
  const raw = String(name ?? "").trim();
  const nums = raw.match(/\d{4}/g)?.map(Number) ?? [];
  const first = nums[0];
  if (first == null) return raw || "—";
  const second = nums[1] != null && nums[1] === first + 1 ? nums[1] : first + 1;
  return `${first}/${second} ${first < 1700 ? "هـ" : "م"}`;
}
/** تاريخ بالأرقام اللاتينية (ar-SA-u-nu-latn). */
export const dateAr = (s?: string | null) => (s ? new Date(s).toLocaleDateString("ar-SA-u-nu-latn") : "—");
