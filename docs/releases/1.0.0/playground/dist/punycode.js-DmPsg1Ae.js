import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/punycode.js@2.3.1/node_modules/punycode.js/punycode.es6.js
function t(e) {
	throw RangeError(_[e]);
}
function n(e, t) {
	let n = [], r = e.length;
	for (; r--;) n[r] = t(e[r]);
	return n;
}
function r(e, t) {
	let r = e.split("@"), i = "";
	r.length > 1 && (i = r[0] + "@", e = r[1]), e = e.replace(g, ".");
	let a = n(e.split("."), t).join(".");
	return i + a;
}
function i(e) {
	let t = [], n = 0, r = e.length;
	for (; n < r;) {
		let i = e.charCodeAt(n++);
		if (i >= 55296 && i <= 56319 && n < r) {
			let r = e.charCodeAt(n++);
			(r & 64512) == 56320 ? t.push(((i & 1023) << 10) + (r & 1023) + 65536) : (t.push(i), n--);
		} else t.push(i);
	}
	return t;
}
var a, o, s, c, l, u, d, f, p, m, h, g, _, v, y, b, x, S, C, w, T, E, D, O, k;
function A() {
	return (A = e((() => {
		a = 0x7fffffff, o = 36, s = 1, c = 26, l = 38, u = 700, d = 72, f = 128, p = "-", m = /^xn--/, h = /[^\0-\x7F]/, g = /[\x2E\u3002\uFF0E\uFF61]/g, _ = {
			overflow: "Overflow: input needs wider integers to process",
			"not-basic": "Illegal input >= 0x80 (not a basic code point)",
			"invalid-input": "Invalid input"
		}, v = 35, y = Math.floor, b = String.fromCharCode, x = (e) => String.fromCodePoint(...e), S = function(e) {
			return e >= 48 && e < 58 ? 26 + (e - 48) : e >= 65 && e < 91 ? e - 65 : e >= 97 && e < 123 ? e - 97 : o;
		}, C = function(e, t) {
			return e + 22 + 75 * (e < 26) - ((t != 0) << 5);
		}, w = function(e, t, n) {
			let r = 0;
			for (e = n ? y(e / u) : e >> 1, e += y(e / t); e > 455; r += o) e = y(e / v);
			return y(r + 36 * e / (e + l));
		}, T = function(e) {
			let n = [], r = e.length, i = 0, l = f, u = d, m = e.lastIndexOf(p);
			m < 0 && (m = 0);
			for (let r = 0; r < m; ++r) e.charCodeAt(r) >= 128 && t("not-basic"), n.push(e.charCodeAt(r));
			for (let d = m > 0 ? m + 1 : 0; d < r;) {
				let f = i;
				for (let n = 1, l = o;; l += o) {
					d >= r && t("invalid-input");
					let f = S(e.charCodeAt(d++));
					f >= o && t("invalid-input"), f > y((a - i) / n) && t("overflow"), i += f * n;
					let p = l <= u ? s : l >= u + c ? c : l - u;
					if (f < p) break;
					let m = o - p;
					n > y(a / m) && t("overflow"), n *= m;
				}
				let p = n.length + 1;
				u = w(i - f, p, f == 0), y(i / p) > a - l && t("overflow"), l += y(i / p), i %= p, n.splice(i++, 0, l);
			}
			return String.fromCodePoint(...n);
		}, E = function(e) {
			let n = [];
			e = i(e);
			let r = e.length, l = f, u = 0, m = d;
			for (let t of e) t < 128 && n.push(b(t));
			let h = n.length, g = h;
			for (h && n.push(p); g < r;) {
				let r = a;
				for (let t of e) t >= l && t < r && (r = t);
				let i = g + 1;
				r - l > y((a - u) / i) && t("overflow"), u += (r - l) * i, l = r;
				for (let r of e) if (r < l && ++u > a && t("overflow"), r === l) {
					let e = u;
					for (let t = o;; t += o) {
						let r = t <= m ? s : t >= m + c ? c : t - m;
						if (e < r) break;
						let i = e - r, a = o - r;
						n.push(b(C(r + i % a, 0))), e = y(i / a);
					}
					n.push(b(C(e, 0))), m = w(u, i, g === h), u = 0, ++g;
				}
				++u, ++l;
			}
			return n.join("");
		}, D = function(e) {
			return r(e, function(e) {
				return m.test(e) ? T(e.slice(4).toLowerCase()) : e;
			});
		}, O = function(e) {
			return r(e, function(e) {
				return h.test(e) ? "xn--" + E(e) : e;
			});
		}, k = {
			version: "2.3.1",
			ucs2: {
				decode: i,
				encode: x
			},
			decode: T,
			encode: E,
			toASCII: O,
			toUnicode: D
		};
	})))();
}
export { k as n, A as t };
