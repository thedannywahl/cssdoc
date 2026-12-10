import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/decode-named-character-reference@1.3.0/node_modules/decode-named-character-reference/index.dom.js
function t(e) {
	let t = "&" + e + ";";
	n.innerHTML = t;
	let r = n.textContent;
	return r.charCodeAt(r.length - 1) === 59 && e !== "semi" ? !1 : r !== t && r;
}
var n;
function r() {
	return (r = e((() => {
		n = document.createElement("i");
	})))();
}
export { r as n, t };
