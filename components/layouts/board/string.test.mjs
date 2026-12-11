/* npm test */
import assert from "node:assert";
import { hang, near, CATCH } from "./string.ts";

assert.equal(hang([{ x: 0, y: 0 }]), "M0.0 0.0");
const low = (d) => Number(d.match(/Q\S+ (\S+)/)[1]);
assert(low(hang([{ x: 0, y: 0 }, { x: 100, y: 0 }])) > low(hang([{ x: 0, y: 0 }, { x: 500, y: 0 }])), "a short string sags more");
assert(low(hang([{ x: 0, y: 0 }, { x: 100, y: 0 }], 0)) === 0, "a taut string does not sag");
assert(near({ x: 0, y: 0 }, { x: CATCH - 1, y: 0 }) && !near({ x: 0, y: 0 }, { x: CATCH, y: 0 }));
console.log("string: ok");
