import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { n as t, t as n } from "./decode-named-character-reference-BpDHbg2W.js";
import { t as r } from "./micromark-util-decode-numeric-character-reference-CoaFI62m.js";
// node_modules/.pnpm/micromark-util-decode-string@2.0.1/node_modules/micromark-util-decode-string/index.js
function i(e) {
	return e.replace(o, a);
}
function a(e, t, i) {
	if (t) return t;
	if (i.charCodeAt(0) === 35) {
		let e = i.charCodeAt(1), t = e === 120 || e === 88;
		return r(i.slice(t ? 2 : 1), t ? 16 : 10);
	}
	return n(i) || e;
}
var o;
function s() {
	return (s = e((() => {
		t(), o = /\\([!-/:-@[-`{-~])|&(#(?:\d{1,7}|x[\da-f]{1,6})|[\da-z]{1,31});/gi;
	})))();
}
export { s as n, i as t };
