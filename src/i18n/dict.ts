import { wp6AR } from "./wp6.ar";
import { wp6EN } from "./wp6.en";
import { registerDict } from "./core";
import { ar } from "./ar";
import { en } from "./en";
import { wp1Ar } from "./wp1.ar";
import { wp1En } from "./wp1.en";

registerDict("ar", ar);
registerDict("en", en);
registerDict("ar", wp1Ar);
registerDict("en", wp1En);
registerDict("ar", wp6AR);
registerDict("en", wp6EN);
