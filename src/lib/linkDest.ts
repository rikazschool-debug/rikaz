/** وجهة داخل التطبيق لرابط إشعار من المنصة. null = لا مقابل في التطبيق فيُفتح الويب. */
export type LinkDest =
  | "chat" | "tasks" | "meetings" | "duties" | "homework" | "classrooms" | "schedule" | "events" | "lessons" | "visits"
  | "supervision" | "talent" | "referral" | "student_plan" | "results" | "attendance" | "pickup"
  | "hr" | "hr:leaves" | "hr:att" | "hr:salary" | "hr:contract" | "hr:docs" | "hr:letters" | "hr:perf" | "hr:ins" | "hr:custody" | "hr:perms";

const RULES: [RegExp, LinkDest][] = [
  [/^\/app\/communication/, "chat"],
  [/^\/app\/admin\/tasks/, "tasks"],
  [/^\/app\/admin\/meetings/, "meetings"],
  [/^\/app\/admin\/duties/, "duties"],
  [/^\/app\/my-employment/, "hr"],
  [/^\/app\/hr\/leave/, "hr:leaves"],
  [/^\/app\/hr\/attendance/, "hr:att"],
  [/^\/app\/hr\/payroll/, "hr:salary"],
  [/^\/app\/hr\/contracts/, "hr:contract"],
  [/^\/app\/hr\/documents/, "hr:docs"],
  [/^\/app\/hr\/letters/, "hr:letters"],
  [/^\/app\/hr\/performance/, "hr:perf"],
  [/^\/app\/hr\/insurance/, "hr:ins"],
  [/^\/app\/hr\/assets/, "hr:custody"],
  [/^\/app\/permissions/, "hr:perms"],
  [/^\/app\/homework/, "homework"],
  [/^\/app\/classrooms/, "classrooms"],
  [/^\/app\/schedule/, "schedule"],
  [/^\/app\/events/, "events"],
  [/^\/app\/family-visits/, "visits"],
  [/^\/app\/attendance(?!-)/, "attendance"],
  [/^\/app\/supervision/, "supervision"],
  [/^\/app\/gifted-care/, "talent"],
  [/^\/app\/student-guidance/, "referral"],
  [/^\/app\/remedial-plans/, "student_plan"],
  [/^\/app\/results/, "results"],
  [/^\/app\/pickup/, "pickup"],
];

export function linkDest(link: unknown): LinkDest | null {
  if (typeof link !== "string") return null;
  let path = link.trim();
  const m = /^https?:\/\/[^/]+(\/.*)$/i.exec(path);
  if (m && /(^|\.)kalmalki\.com$|rikaz/i.test(path.split("/")[2] ?? "")) path = m[1]!;
  if (!path.startsWith("/")) return null;
  for (const [re, d] of RULES) if (re.test(path)) return d;
  return null;
}

