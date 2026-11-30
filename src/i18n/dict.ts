import { registerDict } from "./core";
import { ar } from "./ar";
import { en } from "./en";
import { wp1Ar } from "./wp1.ar";
import { wp1En } from "./wp1.en";
import { wpxAr } from "./wpx.ar";
import { wpxEn } from "./wpx.en";

registerDict("ar", ar);
registerDict("en", en);
registerDict("ar", wp1Ar);
registerDict("en", wp1En);
registerDict("ar", wpxAr);
registerDict("en", wpxEn);
