
import { t as tr } from "../../../i18n";
import { lazy } from "../../../i18n/wp12lazy";/** تسميات القبول والتسجيل (نفس components/admissions/shared.ts في الويب). */
export const STATUS: Record<string, string> = lazy(() => ({
  new: tr("wp12.ads.384"), received: tr("wp12.ads.385"), following: tr("wp12.ads.116"), incomplete: tr("wp12.ads.386"), evaluating: tr("wp12.ads.118"),
  waitlist: tr("wp12.ads.119"), accepted: tr("wp12.adm.238"), rejected: tr("wp12.ads.387"), withdrawn: tr("wp12.ads.388"), closed: tr("wp12.ads.389"),
}));
export const CHANNEL: Record<string, string> = lazy(() => ({ call: tr("wp12.ads.390"), whatsapp: tr("wp12.ads.391"), sms: tr("wp12.ads.392"), email: tr("wp12.ads.393"), visit: tr("wp12.ads.394"), other: tr("wp12.ads.178") }));
export const OUTCOME: Record<string, string> = lazy(() => ({ reached: tr("wp12.ads.395"), no_answer: tr("wp12.adm.380"), wrong_number: tr("wp12.ads.396"), callback: tr("wp12.ads.397"), other: tr("wp12.ads.178") }));
export const ACTION: Record<string, string> = lazy(() => ({ create: tr("wp12.ads.398"), status: tr("wp12.ads.399"), contact: tr("wp12.ads.400"), note: tr("wp12.ads.53"), follow: tr("wp12.ads.401"), decide: tr("wp12.ads.402"), reopen: tr("wp12.ads.35"), assign: tr("wp12.adm.207"), transfer: tr("wp12.ads.403"), edit: tr("wp12.ads.404"), link: tr("wp12.ads.405"), unlink: tr("wp12.ads.59") }));
