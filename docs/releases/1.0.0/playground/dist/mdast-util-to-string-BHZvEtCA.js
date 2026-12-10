import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/mdast-util-to-string@4.0.0/node_modules/mdast-util-to-string/lib/index.js
function t(e, t) {
	let r = t || a;
	return n(e, typeof r.includeImageAlt != "boolean" || r.includeImageAlt, typeof r.includeHtml != "boolean" || r.includeHtml);
}
function n(e, t, n) {
	if (i(e)) {
		if ("value" in e) return e.type === "html" && !n ? "" : e.value;
		if (t && "alt" in e && e.alt) return e.alt;
		if ("children" in e) return r(e.children, t, n);
	}
	return Array.isArray(e) ? r(e, t, n) : "";
}
function r(e, t, r) {
	let i = [], a = -1;
	for (; ++a < e.length;) i[a] = n(e[a], t, r);
	return i.join("");
}
function i(e) {
	return !!(e && typeof e == "object");
}
var a;
function o() {
	return (o = e((() => {
		a = {};
	})))();
}
export { t as n, o as t };
