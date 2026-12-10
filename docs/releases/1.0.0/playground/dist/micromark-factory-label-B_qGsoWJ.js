import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { c as t, d as n, l as r } from "./micromark-util-character-DdvjG1Fw.js";
// node_modules/.pnpm/micromark-factory-label@2.0.1/node_modules/micromark-factory-label/index.js
function i(e, t, i, a, o, s) {
	let c = this, l = 0, u;
	return d;
	function d(t) {
		return e.enter(a), e.enter(o), e.consume(t), e.exit(o), e.enter(s), f;
	}
	function f(n) {
		return l > 999 || n === null || n === 91 || n === 93 && !u || 
		/* c8 ignore next 3 */
		n === 94 && !l && "_hiddenFootnoteSupport" in c.parser.constructs ? i(n) : n === 93 ? (e.exit(s), e.enter(o), e.consume(n), e.exit(o), e.exit(a), t) : r(n) ? (e.enter("lineEnding"), e.consume(n), e.exit("lineEnding"), f) : (e.enter("chunkString", { contentType: "string" }), p(n));
	}
	function p(t) {
		return t === null || t === 91 || t === 93 || r(t) || l++ > 999 ? (e.exit("chunkString"), f(t)) : (e.consume(t), u ||= !n(t), t === 92 ? m : p);
	}
	function m(t) {
		return t === 91 || t === 92 || t === 93 ? (e.consume(t), l++, p) : p(t);
	}
}
function a() {
	return (a = e((() => {
		t();
	})))();
}
export { a as n, i as t };
