import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { c as t, l as n } from "./micromark-util-character-DdvjG1Fw.js";
import { r, t as i } from "./micromark-factory-space-DyS5xBLu.js";
// node_modules/.pnpm/micromark-factory-title@2.0.1/node_modules/micromark-factory-title/index.js
function a(e, t, r, a, o, s) {
	let c;
	return l;
	function l(t) {
		return t === 34 || t === 39 || t === 40 ? (e.enter(a), e.enter(o), e.consume(t), e.exit(o), c = t === 40 ? 41 : t, u) : r(t);
	}
	function u(n) {
		return n === c ? (e.enter(o), e.consume(n), e.exit(o), e.exit(a), t) : (e.enter(s), d(n));
	}
	function d(t) {
		return t === c ? (e.exit(s), u(c)) : t === null ? r(t) : n(t) ? (e.enter("lineEnding"), e.consume(t), e.exit("lineEnding"), i(e, d, "linePrefix")) : (e.enter("chunkString", { contentType: "string" }), f(t));
	}
	function f(t) {
		return t === c || t === null || n(t) ? (e.exit("chunkString"), d(t)) : (e.consume(t), t === 92 ? p : f);
	}
	function p(t) {
		return t === c || t === 92 ? (e.consume(t), f) : f(t);
	}
}
function o() {
	return (o = e((() => {
		r(), t();
	})))();
}
export { o as n, a as t };
