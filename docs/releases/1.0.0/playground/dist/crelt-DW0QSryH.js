import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/crelt@1.0.7/node_modules/crelt/index.js
function t() {
	var e = arguments[0];
	typeof e == "string" && (e = document.createElement(e));
	var t = 1, r = arguments[1];
	if (r && typeof r == "object" && r.nodeType == null && !Array.isArray(r)) {
		for (var i in r) if (Object.prototype.hasOwnProperty.call(r, i)) {
			var a = r[i];
			typeof a == "string" ? e.setAttribute(i, a) : a != null && (e[i] = a);
		}
		t++;
	}
	for (; t < arguments.length; t++) n(e, arguments[t]);
	return e;
}
function n(e, t) {
	if (typeof t == "string") e.appendChild(document.createTextNode(t));
	else if (t != null) {
		if (t.nodeType != null) e.appendChild(t);
		else if (Array.isArray(t)) for (var r = 0; r < t.length; r++) n(e, t[r]);
		else throw RangeError("Unsupported child node: " + t);
	}
}
function r() {
	return (r = e((() => {})))();
}
export { r as n, t };
