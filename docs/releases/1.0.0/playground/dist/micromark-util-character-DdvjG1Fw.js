import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/micromark-util-character@2.1.1/node_modules/micromark-util-character/index.js
function t(e) {
	return e !== null && (e < 32 || e === 127);
}
function n(e) {
	return e !== null && e < -2;
}
function r(e) {
	return e !== null && (e < 0 || e === 32);
}
function i(e) {
	return e === -2 || e === -1 || e === 32;
}
function a(e) {
	return t;
	function t(t) {
		return t !== null && t > -1 && e.test(String.fromCharCode(t));
	}
}
var o, s, c, l, u, d, f, p;
function m() {
	return (m = e((() => {
		o = a(/[A-Za-z]/), s = a(/[\dA-Za-z]/), c = a(/[#-'*+\--9=?A-Z^-~]/), l = a(/\d/), u = a(/[\dA-Fa-f]/), d = a(/[!-/:-@[-`{-~]/), f = a(/\p{P}|\p{S}/u), p = a(/\s/);
	})))();
}
export { l as a, m as c, i as d, f, t as i, n as l, s as n, u as o, p, c as r, d as s, o as t, r as u };
