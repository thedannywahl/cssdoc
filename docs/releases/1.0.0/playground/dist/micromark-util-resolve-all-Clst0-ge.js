import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/micromark-util-resolve-all@2.0.1/node_modules/micromark-util-resolve-all/index.js
function t(e, t, n) {
	let r = [], i = -1;
	for (; ++i < e.length;) {
		let a = e[i].resolveAll;
		a && !r.includes(a) && (t = a(t, n), r.push(a));
	}
	return t;
}
function n() {
	return (n = e((() => {})))();
}
export { t as n, n as t };
