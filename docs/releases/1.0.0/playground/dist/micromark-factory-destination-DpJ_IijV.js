import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { c as t, i as n, l as r, u as i } from "./micromark-util-character-DdvjG1Fw.js";
// node_modules/.pnpm/micromark-factory-destination@2.0.1/node_modules/micromark-factory-destination/index.js
function a(e, t, a, o, s, c, l, u, d) {
	let f = d || 1e400, p = 0;
	return m;
	function m(t) {
		return t === 60 ? (e.enter(o), e.enter(s), e.enter(c), e.consume(t), e.exit(c), h) : t === null || t === 32 || t === 41 || n(t) ? a(t) : (e.enter(o), e.enter(l), e.enter(u), e.enter("chunkString", { contentType: "string" }), v(t));
	}
	function h(n) {
		return n === 62 ? (e.enter(c), e.consume(n), e.exit(c), e.exit(s), e.exit(o), t) : (e.enter(u), e.enter("chunkString", { contentType: "string" }), g(n));
	}
	function g(t) {
		return t === 62 ? (e.exit("chunkString"), e.exit(u), h(t)) : t === null || t === 60 || r(t) ? a(t) : (e.consume(t), t === 92 ? _ : g);
	}
	function _(t) {
		return t === 60 || t === 62 || t === 92 ? (e.consume(t), g) : g(t);
	}
	function v(r) {
		return !p && (r === null || r === 41 || i(r)) ? (e.exit("chunkString"), e.exit(u), e.exit(l), e.exit(o), t(r)) : p < f && r === 40 ? (e.consume(r), p++, v) : r === 41 ? (e.consume(r), p--, v) : r === null || r === 32 || r === 40 || n(r) ? a(r) : (e.consume(r), r === 92 ? y : v);
	}
	function y(t) {
		return t === 40 || t === 41 || t === 92 ? (e.consume(t), v) : v(t);
	}
}
function o() {
	return (o = e((() => {
		t();
	})))();
}
export { o as n, a as t };
