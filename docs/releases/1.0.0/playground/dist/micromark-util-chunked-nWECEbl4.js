import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/micromark-util-chunked@2.0.1/node_modules/micromark-util-chunked/index.js
function t(e, t, n, r) {
	let i = e.length, a = 0, o;
	if (t = t < 0 ? -t > i ? 0 : i + t : t > i ? i : t, n = n > 0 ? n : 0, r.length < 1e4) o = Array.from(r), o.unshift(t, n), e.splice(...o);
	else for (n && e.splice(t, n); a < r.length;) o = r.slice(a, a + 1e4), o.unshift(t, 0), e.splice(...o), a += 1e4, t += 1e4;
}
function n(e, n) {
	return e.length > 0 ? (t(e, e.length, 0, n), e) : n;
}
function r() {
	return (r = e((() => {})))();
}
export { n, t as r, r as t };
