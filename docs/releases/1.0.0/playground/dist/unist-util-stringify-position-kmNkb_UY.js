import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/unist-util-stringify-position@4.0.0/node_modules/unist-util-stringify-position/lib/index.js
function t(e) {
	return !e || typeof e != "object" ? "" : "position" in e || "type" in e ? r(e.position) : "start" in e || "end" in e ? r(e) : "line" in e || "column" in e ? n(e) : "";
}
function n(e) {
	return i(e && e.line) + ":" + i(e && e.column);
}
function r(e) {
	return n(e && e.start) + "-" + n(e && e.end);
}
function i(e) {
	return e && typeof e == "number" ? e : 1;
}
function a() {
	return (a = e((() => {})))();
}
export { t as n, a as t };
