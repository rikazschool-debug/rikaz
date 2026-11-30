import "./dict";
import { translate, getLang, isRtlLang, localeOf, type Params } from "./core";

/** t بلا اعتماد على react-native: للملفات الخالصة في lib (تعمل في jest). */
export const t = (key: string, params?: Params) => translate(key, params);
export { getLang, isRtlLang, localeOf };
