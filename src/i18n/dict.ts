import { registerDict } from "./core";
import { ar } from "./ar";
import { en } from "./en";
import { wp1Ar } from "./wp1.ar";
import { wp1En } from "./wp1.en";
import { wpx2Ar } from "./wpx2.ar";
import { wpx2En } from "./wpx2.en";

registerDict("ar", ar);
registerDict("en", en);
registerDict("ar", wp1Ar);
registerDict("en", wp1En);
registerDict("ar", wpx2Ar);
registerDict("en", wpx2En);
