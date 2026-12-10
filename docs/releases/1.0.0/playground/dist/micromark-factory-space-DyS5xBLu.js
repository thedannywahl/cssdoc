import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { c as t, d as n } from "./micromark-util-character-DdvjG1Fw.js";
// node_modules/.pnpm/micromark-factory-space@2.1.0/node_modules/micromark-factory-space/index.js
function r(e, t, r, i) {
	let a = i ? i - 1 : 1e400, o = 0;
	return s;
	function s(i) {
		return n(i) ? (e.enter(r), c(i)) : t(i);
	}
	function c(i) {
		return n(i) && o++ < a ? (e.consume(i), c) : (e.exit(r), t(i));
	}
}
function i(e, t, r, i, a, o) {
	let s = 0;
	return c;
	function c(t) {
		return o > 0 && n(t) ? (e.enter(i), l(t)) : u(t);
	}
	function l(t) {
		return n(t) && s < o ? (e.consume(t), s++, l) : (e.exit(i), u(t));
	}
	function u(e) {
		return s >= a ? t(e) : r(e);
	}
}
function a() {
	return (a = e((() => {
		t();
	})))();
}
export { i as n, a as r, r as t };
