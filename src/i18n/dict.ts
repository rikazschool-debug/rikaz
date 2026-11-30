import { registerDict } from "./core";
import { ar } from "./ar";
import { en } from "./en";
import { wp1Ar } from "./wp1.ar";
import { wp1En } from "./wp1.en";
import { wp8ar } from "./wp8.ar";
import { wp8en } from "./wp8.en";

registerDict("ar", ar);
registerDict("en", en);
registerDict("ar", wp1Ar);
registerDict("en", wp1En);
registerDict("ar", wp8ar);
registerDict("en", wp8en);
