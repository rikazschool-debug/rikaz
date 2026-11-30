import { registerDict } from "./core";
import { ar } from "./ar";
import { en } from "./en";
import { wp1Ar } from "./wp1.ar";
import { wp1En } from "./wp1.en";

registerDict("ar", ar);
registerDict("en", en);
registerDict("ar", wp1Ar);
registerDict("en", wp1En);

import { wp10AR } from "./wp10.ar";
import { wp10EN } from "./wp10.en";
registerDict("ar", wp10AR);
registerDict("en", wp10EN);
