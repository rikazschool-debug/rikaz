import { registerDict } from "./core";
import { ar } from "./ar";
import { en } from "./en";
import { wp1Ar } from "./wp1.ar";
import { wp1En } from "./wp1.en";

import { wp12Ar } from "./wp12.ar";
import { wp12En } from "./wp12.en";

registerDict("ar", ar);
registerDict("ar", wp12Ar);
registerDict("en", en);
registerDict("ar", wp1Ar);
registerDict("en", wp1En);
registerDict("en", wp12En);
