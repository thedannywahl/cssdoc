import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { r as t } from "./micromark-util-chunked-nWECEbl4.js";
// node_modules/.pnpm/micromark-util-combine-extensions@2.0.1/node_modules/micromark-util-combine-extensions/index.js
function n(e) {
	let t = {}, n = -1;
	for (; ++n < e.length;) r(t, e[n]);
	return t;
}
function r(e, t) {
	let n;
	for (n in t) {
		let r = (a.call(e, n) ? e[n] : void 0) || (e[n] = {}), o = t[n], s;
		if (o) for (s in o) {
			a.call(r, s) || (r[s] = []);
			let e = o[s];
			i(r[s], Array.isArray(e) ? e : e ? [e] : []);
		}
	}
}
function i(e, n) {
	let r = -1, i = [];
	for (; ++r < n.length;) (n[r].add === "after" ? e : i).push(n[r]);
	t(e, 0, 0, i);
}
var a;
function o() {
	return (o = e((() => {
		a = {}.hasOwnProperty;
	})))();
}
export { o as n, n as t };
