import { registerDict } from "./core";
import { ar } from "./ar";
import { en } from "./en";
import { wp3ar } from "./wp3.ar";
import { wp3en } from "./wp3.en";

registerDict("ar", ar);
registerDict("en", en);
registerDict("ar", wp3ar);
registerDict("en", wp3en);
