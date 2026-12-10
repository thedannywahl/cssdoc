import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { c as t, d as n, l as r } from "./micromark-util-character-DdvjG1Fw.js";
import { r as i, t as a } from "./micromark-factory-space-DyS5xBLu.js";
// node_modules/.pnpm/micromark-factory-whitespace@2.0.1/node_modules/micromark-factory-whitespace/index.js
function o(e, t) {
	let i;
	return o;
	function o(s) {
		return r(s) ? (e.enter("lineEnding"), e.consume(s), e.exit("lineEnding"), i = !0, o) : n(s) ? a(e, o, i ? "linePrefix" : "lineSuffix")(s) : t(s);
	}
}
function s() {
	return (s = e((() => {
		i(), t();
	})))();
}
export { s as n, o as t };
