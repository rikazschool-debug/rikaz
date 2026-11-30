import { registerDict } from "./core";
import { ar } from "./ar";
import { en } from "./en";
import { wp1Ar } from "./wp1.ar";
import { wp1En } from "./wp1.en";
import { wp11ar } from "./wp11.ar";
import { wp11en } from "./wp11.en";

registerDict("ar", ar);
registerDict("en", en);
registerDict("ar", wp1Ar);
registerDict("en", wp1En);
registerDict("ar", wp11ar);
registerDict("en", wp11en);
import { wp11bar } from "./wp11b.ar";
import { wp11ben } from "./wp11b.en";
registerDict("ar", wp11bar);
registerDict("en", wp11ben);
