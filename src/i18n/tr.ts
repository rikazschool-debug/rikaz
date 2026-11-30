import "./dict";
import { translate } from "./core";

/** t() بلا React Native: يصلح للملفات النقية (lib وmodels) والاختبارات. يسجّل القواميس عند الاستيراد. */
export const tr = (key: string, params?: Record<string, string | number>) => translate(key, params);
