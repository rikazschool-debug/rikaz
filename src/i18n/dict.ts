import { registerDict } from "./core";
import { ar } from "./ar";
import { en } from "./en";

registerDict("ar", ar);
registerDict("en", en);
import { wp11ar } from "./wp11.ar";
import { wp11en } from "./wp11.en";
registerDict("ar", wp11ar);
registerDict("en", wp11en);
