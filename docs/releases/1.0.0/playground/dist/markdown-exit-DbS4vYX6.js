import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { a as t, i as n, l as r, n as i, s as a, t as o } from "./mdurl-Bik8Q-9m.js";
import { i as s, o as c, r as l, s as u } from "./uc.micro-DluYlhDS.js";
import { n as d, t as f } from "./character-entities-CZebYcLN.js";
import { n as p, t as m } from "./punycode.js-DmPsg1Ae.js";
import { n as h, t as g } from "./linkify-it-BUraa-Cl.js";
// node_modules/.pnpm/markdown-exit@2.1.3/node_modules/markdown-exit/dist/chunk-CXurZ27M.js
var _, v;
function y() {
	return (y = e((() => {
		_ = Object.defineProperty, v = (e, t) => {
			let n = {};
			for (var r in e) _(n, r, {
				get: e[r],
				enumerable: !0
			});
			return t && _(n, Symbol.toStringTag, { value: "Module" }), n;
		};
	})))();
}
// node_modules/.pnpm/markdown-exit@2.1.3/node_modules/markdown-exit/dist/index.core-BrabpolG.js
function b(e) {
	St = e;
}
function x() {
	return St?.();
}
function S(e) {
	if (!e) throw Error("markdown-exit/core does not include linkify-it. Set `md.linkify = new LinkifyIt()` before enabling `linkify`.");
	return e;
}
function C(e) {
	return Ct.call(f, e) ? f[e] : void 0;
}
function ee(e) {
	let t = function(...n) {
		return Reflect.construct(e, n, new.target && new.target !== t ? new.target : e);
	};
	return Object.defineProperty(t, "name", { value: e.name }), Object.setPrototypeOf(t, e), t.prototype = e.prototype, t;
}
function te(e, t, n) {
	return e.slice(0, t).concat(n, e.slice(t + 1));
}
function ne(e) {
	return !(e >= 55296 && e <= 57343 || e >= 64976 && e <= 65007 || (e & 65535) == 65535 || (e & 65535) == 65534 || e >= 0 && e <= 8 || e === 11 || e >= 14 && e <= 31 || e >= 127 && e <= 159 || e > 1114111);
}
function w(e) {
	if (e > 65535) {
		e -= 65536;
		let t = 55296 + (e >> 10), n = 56320 + (e & 1023);
		return String.fromCharCode(t, n);
	}
	return String.fromCharCode(e);
}
function re(e, t) {
	if (t.charCodeAt(0) === 35 && Et.test(t)) {
		let n = t[1].toLowerCase() === "x" ? Number.parseInt(t.slice(2), 16) : Number.parseInt(t.slice(1), 10);
		return ne(n) ? w(n) : e;
	}
	return C(t) ?? e;
}
function ie(e) {
	return e.includes("\\") ? e.replace(L, "$1") : e;
}
function T(e) {
	return !e.includes("\\") && !e.includes("&") ? e : e.replace(Tt, (e, t, n) => t || re(e, n));
}
function ae(e) {
	return kt[e];
}
function E(e) {
	return Dt.test(e) ? e.replace(Ot, ae) : e;
}
function oe(e) {
	return e.replace(At, "\\$&");
}
function D(e) {
	switch (e) {
		case 9:
		case 32: return !0;
	}
	return !1;
}
function O(e) {
	if (e >= 8192 && e <= 8202) return !0;
	switch (e) {
		case 9:
		case 10:
		case 11:
		case 12:
		case 13:
		case 32:
		case 160:
		case 5760:
		case 8239:
		case 8287:
		case 12288: return !0;
	}
	return !1;
}
function se(e) {
	return l.test(e) || s.test(e);
}
function k(e) {
	return se(w(e));
}
function A(e) {
	switch (e) {
		case 33:
		case 34:
		case 35:
		case 36:
		case 37:
		case 38:
		case 39:
		case 40:
		case 41:
		case 42:
		case 43:
		case 44:
		case 45:
		case 46:
		case 47:
		case 58:
		case 59:
		case 60:
		case 61:
		case 62:
		case 63:
		case 64:
		case 91:
		case 92:
		case 93:
		case 94:
		case 95:
		case 96:
		case 123:
		case 124:
		case 125:
		case 126: return !0;
		default: return !1;
	}
}
function j(e) {
	return e = e.trim().replace(/\s+/g, " "), e.toLowerCase().toUpperCase();
}
function ce(e) {
	return e === 32 || e === 9 || e === 10 || e === 13;
}
function M(e) {
	let t = 0;
	for (; t < e.length && ce(e.charCodeAt(t)); t++);
	let n = e.length - 1;
	for (; n >= t && ce(e.charCodeAt(n)); n--);
	return e.slice(t, n + 1);
}
function N(e) {
	return typeof e?.then == "function";
}
function le(e, t, n, r) {
	let i = e.bMarks[t] + e.tShift[t], a = e.eMarks[t], o = e.lineMax;
	if (e.sCount[t] - e.blkIndent >= 4 || e.src.charCodeAt(i) !== 62) return !1;
	if (r) return !0;
	let s = [], c = [], l = [], u = [], d = e.md.block.ruler.getRules("blockquote"), f = e.parentType;
	e.parentType = "blockquote";
	let p = !1, m;
	for (m = t; m < n; m++) {
		let t = e.sCount[m] < e.blkIndent;
		if (i = e.bMarks[m] + e.tShift[m], a = e.eMarks[m], i >= a) break;
		if (e.src.charCodeAt(i++) === 62 && !t) {
			let t = e.sCount[m] + 1, n, r;
			e.src.charCodeAt(i) === 32 ? (i++, t++, r = !1, n = !0) : e.src.charCodeAt(i) === 9 ? (n = !0, (e.bsCount[m] + t) % 4 == 3 ? (i++, t++, r = !1) : r = !0) : n = !1;
			let o = t;
			for (s.push(e.bMarks[m]), e.bMarks[m] = i; i < a;) {
				let t = e.src.charCodeAt(i);
				if (D(t)) t === 9 ? o += 4 - (o + e.bsCount[m] + +!!r) % 4 : o++;
				else break;
				i++;
			}
			p = i >= a, c.push(e.bsCount[m]), e.bsCount[m] = e.sCount[m] + 1 + +!!n, l.push(e.sCount[m]), e.sCount[m] = o - t, u.push(e.tShift[m]), e.tShift[m] = i - e.bMarks[m];
			continue;
		}
		if (p) break;
		let r = !1;
		for (let t = 0, i = d.length; t < i; t++) if (d[t](e, m, n, !0)) {
			r = !0;
			break;
		}
		if (r) {
			e.lineMax = m, e.blkIndent !== 0 && (s.push(e.bMarks[m]), c.push(e.bsCount[m]), u.push(e.tShift[m]), l.push(e.sCount[m]), e.sCount[m] -= e.blkIndent);
			break;
		}
		s.push(e.bMarks[m]), c.push(e.bsCount[m]), u.push(e.tShift[m]), l.push(e.sCount[m]), e.sCount[m] = -1;
	}
	let h = e.blkIndent;
	e.blkIndent = 0;
	let g = e.push("blockquote_open", "blockquote", 1);
	g.markup = ">";
	let _ = [t, 0];
	g.map = _, e.md.block.tokenize(e, t, m);
	let v = e.push("blockquote_close", "blockquote", -1);
	v.markup = ">", e.lineMax = o, e.parentType = f, _[1] = e.line;
	for (let n = 0; n < u.length; n++) e.bMarks[n + t] = s[n], e.tShift[n + t] = u[n], e.sCount[n + t] = l[n], e.bsCount[n + t] = c[n];
	return e.blkIndent = h, !0;
}
function ue(e, t, n) {
	if (e.sCount[t] - e.blkIndent < 4) return !1;
	let r = t + 1, i = r;
	for (; r < n;) if (e.isEmpty(r)) r++;
	else if (e.sCount[r] - e.blkIndent >= 4) r++, i = r;
	else break;
	e.line = i;
	let a = e.push("code_block", "code", 0);
	return a.content = `${e.getLines(t, i, 4 + e.blkIndent, !1)}\n`, a.map = [t, e.line], !0;
}
function de(e, t, n, r) {
	let i = e.bMarks[t] + e.tShift[t], a = e.eMarks[t];
	if (e.sCount[t] - e.blkIndent >= 4 || i + 3 > a) return !1;
	let o = e.src.charCodeAt(i);
	if (o !== 126 && o !== 96) return !1;
	let s = i;
	i = e.skipChars(i, o);
	let c = i - s;
	if (c < 3) return !1;
	let l = e.src.slice(s, i), u = e.src.slice(i, a);
	if (o === 96 && u.includes(String.fromCharCode(o))) return !1;
	if (r) return !0;
	let d = t, f = !1;
	for (; d++, !(d >= n || (i = s = e.bMarks[d] + e.tShift[d], a = e.eMarks[d], i < a && e.sCount[d] < e.blkIndent));) if (e.src.charCodeAt(i) === o && !(e.sCount[d] - e.blkIndent >= 4) && (i = e.skipChars(i, o), !(i - s < c) && (i = e.skipSpaces(i), !(i < a)))) {
		f = !0;
		break;
	}
	c = e.sCount[t], e.line = d + +!!f;
	let p = e.push("fence", "code", 0);
	return p.info = u, p.content = e.getLines(t + 1, d, c, !0), p.markup = l, p.map = [t, e.line], !0;
}
function fe(e, t, n, r) {
	let i = e.bMarks[t] + e.tShift[t], a = e.eMarks[t];
	if (e.sCount[t] - e.blkIndent >= 4) return !1;
	let o = e.src.charCodeAt(i);
	if (o !== 35 || i >= a) return !1;
	let s = 1;
	for (o = e.src.charCodeAt(++i); o === 35 && i < a && s <= 6;) s++, o = e.src.charCodeAt(++i);
	if (s > 6 || i < a && !D(o)) return !1;
	if (r) return !0;
	a = e.skipSpacesBack(a, i);
	let c = e.skipCharsBack(a, 35, i);
	c > i && D(e.src.charCodeAt(c - 1)) && (a = c), e.line = t + 1;
	let l = e.push("heading_open", `h${String(s)}`, 1);
	l.markup = "########".slice(0, s), l.map = [t, e.line];
	let u = e.push("inline", "", 0);
	u.content = M(e.src.slice(i, a)), u.map = [t, e.line], u.children = [];
	let d = e.push("heading_close", `h${String(s)}`, -1);
	return d.markup = "########".slice(0, s), !0;
}
function pe(e, t, n, r) {
	let i = e.eMarks[t];
	if (e.sCount[t] - e.blkIndent >= 4) return !1;
	let a = e.bMarks[t] + e.tShift[t], o = e.src.charCodeAt(a++);
	if (o !== 42 && o !== 45 && o !== 95) return !1;
	let s = 1;
	for (; a < i;) {
		let t = e.src.charCodeAt(a++);
		if (t !== o && !D(t)) return !1;
		t === o && s++;
	}
	if (s < 3) return !1;
	if (r) return !0;
	e.line = t + 1;
	let c = e.push("hr", "hr", 0);
	return c.map = [t, e.line], c.markup = String.fromCharCode(o).repeat(s), !0;
}
function me(e, t, n, r) {
	let i = e.bMarks[t] + e.tShift[t], a = e.eMarks[t];
	if (e.sCount[t] - e.blkIndent >= 4 || !e.md.options.html || e.src.charCodeAt(i) !== 60) return !1;
	let o = e.src.slice(i, a), s = 0;
	for (; s < W.length && !W[s][0].test(o); s++);
	if (s === W.length) return !1;
	if (r) return W[s][2];
	let c = t + 1, l = W[s][1].test("");
	if (!W[s][1].test(o)) {
		for (; c < n && !(e.sCount[c] < e.blkIndent && (l || !e.isEmpty(c))); c++) if (i = e.bMarks[c] + e.tShift[c], a = e.eMarks[c], o = e.src.slice(i, a), W[s][1].test(o)) {
			o.length !== 0 && c++;
			break;
		}
	}
	e.line = c;
	let u = e.push("html_block", "", 0);
	return u.map = [t, c], u.content = e.getLines(t, c, e.blkIndent, !0), !0;
}
function he(e, t, n) {
	let r = e.md.block.ruler.getRules("paragraph");
	if (e.sCount[t] - e.blkIndent >= 4) return !1;
	let i = e.parentType;
	e.parentType = "paragraph";
	let a = 0, o, s = t + 1;
	for (; s < n && !e.isEmpty(s); s++) {
		if (e.sCount[s] - e.blkIndent > 3) continue;
		if (e.sCount[s] >= e.blkIndent) {
			let t = e.bMarks[s] + e.tShift[s], n = e.eMarks[s];
			if (t < n && (o = e.src.charCodeAt(t), (o === 45 || o === 61) && (t = e.skipChars(t, o), t = e.skipSpaces(t), t >= n))) {
				a = o === 61 ? 1 : 2;
				break;
			}
		}
		if (e.sCount[s] < 0) continue;
		let t = !1;
		for (let i = 0, a = r.length; i < a; i++) if (r[i](e, s, n, !0)) {
			t = !0;
			break;
		}
		if (t) break;
	}
	if (!a || o === void 0) return e.parentType = i, !1;
	let c = M(e.getLines(t, s, e.blkIndent, !1));
	e.line = s + 1;
	let l = e.push("heading_open", `h${String(a)}`, 1);
	l.markup = String.fromCharCode(o), l.map = [t, e.line];
	let u = e.push("inline", "", 0);
	u.content = c, u.map = [t, e.line - 1], u.children = [];
	let d = e.push("heading_close", `h${String(a)}`, -1);
	return d.markup = String.fromCharCode(o), e.parentType = i, !0;
}
function ge(e, t) {
	let n = e.eMarks[t], r = e.bMarks[t] + e.tShift[t], i = e.src.charCodeAt(r++);
	return i !== 42 && i !== 45 && i !== 43 || r < n && !D(e.src.charCodeAt(r)) ? -1 : r;
}
function _e(e, t) {
	let n = e.bMarks[t] + e.tShift[t], r = e.eMarks[t], i = n;
	if (i + 1 >= r) return -1;
	let a = e.src.charCodeAt(i++);
	if (a < 48 || a > 57) return -1;
	for (;;) {
		if (i >= r) return -1;
		if (a = e.src.charCodeAt(i++), a >= 48 && a <= 57) {
			if (i - n >= 10) return -1;
		} else {
			if (a === 41 || a === 46) break;
			return -1;
		}
	}
	return i < r && (a = e.src.charCodeAt(i), !D(a)) ? -1 : i;
}
function ve(e, t) {
	let n = e.level + 2;
	for (let r = t + 2, i = e.tokens.length - 2; r < i; r++) e.tokens[r].level === n && e.tokens[r].type === "paragraph_open" && (e.tokens[r + 2].hidden = !0, e.tokens[r].hidden = !0, r += 2);
}
function ye(e, t, n, r) {
	let i, a, o, s, c = t, l = !0;
	if (e.sCount[c] - e.blkIndent >= 4 || e.listIndent >= 0 && e.sCount[c] - e.listIndent >= 4 && e.sCount[c] < e.blkIndent) return !1;
	let u = !1;
	r && e.parentType === "paragraph" && e.sCount[c] >= e.blkIndent && (u = !0);
	let d, f, p = _e(e, c);
	if (p >= 0) {
		if (d = !0, o = e.bMarks[c] + e.tShift[c], f = Number(e.src.slice(o, p - 1)), u && f !== 1) return !1;
	} else if (p = ge(e, c), p >= 0) d = !1;
	else return !1;
	if (u && e.skipSpaces(p) >= e.eMarks[c]) return !1;
	if (r) return !0;
	let m = e.src.charCodeAt(p - 1), h = e.tokens.length;
	d ? (s = e.push("ordered_list_open", "ol", 1), f !== 1 && (s.attrs = [["start", f.toString()]])) : s = e.push("bullet_list_open", "ul", 1);
	let g = [c, 0];
	s.map = g, s.markup = String.fromCharCode(m);
	let _ = !1, v = e.md.block.ruler.getRules("list"), y = e.parentType;
	for (e.parentType = "list"; c < n;) {
		a = p, i = e.eMarks[c];
		let t = e.sCount[c] + p - (e.bMarks[c] + e.tShift[c]), r = t;
		for (; a < i;) {
			let t = e.src.charCodeAt(a);
			if (t === 9) r += 4 - (r + e.bsCount[c]) % 4;
			else if (t === 32) r++;
			else break;
			a++;
		}
		let u = a, f;
		f = u >= i ? 1 : r - t, f > 4 && (f = 1);
		let h = t + f;
		s = e.push("list_item_open", "li", 1), s.markup = String.fromCharCode(m);
		let g = [c, 0];
		s.map = g, d && (s.info = e.src.slice(o, p - 1));
		let y = e.tight, b = e.tShift[c], x = e.sCount[c], S = e.listIndent;
		if (e.listIndent = e.blkIndent, e.blkIndent = h, e.tight = !0, e.tShift[c] = u - e.bMarks[c], e.sCount[c] = r, u >= i && e.isEmpty(c + 1) ? e.line = Math.min(e.line + 2, n) : e.md.block.tokenize(e, c, n, !0), (!e.tight || _) && (l = !1), _ = e.line - c > 1 && e.isEmpty(e.line - 1), e.blkIndent = e.listIndent, e.listIndent = S, e.tShift[c] = b, e.sCount[c] = x, e.tight = y, s = e.push("list_item_close", "li", -1), s.markup = String.fromCharCode(m), c = e.line, g[1] = c, c >= n || e.sCount[c] < e.blkIndent || e.sCount[c] - e.blkIndent >= 4) break;
		let C = !1;
		for (let t = 0, r = v.length; t < r; t++) if (v[t](e, c, n, !0)) {
			C = !0;
			break;
		}
		if (C) break;
		if (d) {
			if (p = _e(e, c), p < 0) break;
			o = e.bMarks[c] + e.tShift[c];
		} else if (p = ge(e, c), p < 0) break;
		if (m !== e.src.charCodeAt(p - 1)) break;
	}
	return s = d ? e.push("ordered_list_close", "ol", -1) : e.push("bullet_list_close", "ul", -1), s.markup = String.fromCharCode(m), g[1] = c, e.line = c, e.parentType = y, l && ve(e, h), !0;
}
function be(e, t, n) {
	let r = e.md.block.ruler.getRules("paragraph"), i = e.parentType, a = t + 1;
	for (e.parentType = "paragraph"; a < n && !e.isEmpty(a); a++) {
		if (e.sCount[a] - e.blkIndent > 3 || e.sCount[a] < 0) continue;
		let t = !1;
		for (let i = 0, o = r.length; i < o; i++) if (r[i](e, a, n, !0)) {
			t = !0;
			break;
		}
		if (t) break;
	}
	let o = M(e.getLines(t, a, e.blkIndent, !1));
	e.line = a;
	let s = e.push("paragraph_open", "p", 1);
	s.map = [t, e.line];
	let c = e.push("inline", "", 0);
	return c.content = o, c.map = [t, e.line], c.children = [], e.push("paragraph_close", "p", -1), e.parentType = i, !0;
}
function xe(e) {
	let t = e.length;
	for (let n = 0; n < e.length - 1; n++) {
		let r = e.charCodeAt(n);
		if (r < 55296 || r > 56319) continue;
		let i = e.charCodeAt(n + 1);
		i >= 56320 && i <= 57343 && (t--, n++);
	}
	return t;
}
function P(e, t) {
	return Math.min(e.eMarks[t] + 1, e.src.length);
}
function F(e, t) {
	let n = e.lineMax;
	if (t >= n || e.isEmpty(t)) return -1;
	let r = !1;
	if (e.sCount[t] - e.blkIndent > 3 && (r = !0), e.sCount[t] < 0 && (r = !0), !r) {
		let r = e.md.block.ruler.getRules("reference"), i = e.parentType;
		e.parentType = "reference";
		let a = !1;
		for (let i = 0, o = r.length; i < o; i++) if (r[i](e, t, n, !0)) {
			a = !0;
			break;
		}
		if (e.parentType = i, a) return -1;
	}
	return e.bMarks[t] + e.tShift[t];
}
function Se(e, t, n, r) {
	let i = e.src, a = e.bMarks[t] + e.tShift[t], o = t + 1;
	if (e.sCount[t] - e.blkIndent >= 4 || i.charCodeAt(a) !== 91) return !1;
	let s = P(e, t), c = "", l = -1, u = ++a;
	for (; a < s;) {
		if (c.length + a - u > G * 2) return !1;
		let t = i.charCodeAt(a);
		if (t === 91) return !1;
		if (t === 93) {
			l = a;
			break;
		}
		if (t === 92 && (t = i.charCodeAt(++a)), t === 10 && a < s) {
			let t = F(e, o);
			if (t < 0) return !1;
			c += i.slice(u, s), a = u = t, s = P(e, o++);
		} else a++;
	}
	if (l < 0 || i.charCodeAt(l + 1) !== 58 || (c += i.slice(u, l), c.length > G && xe(c) > G)) return !1;
	for (a = l + 2; a < s;) {
		let t = i.charCodeAt(a);
		if (t === 10) {
			let t = F(e, o);
			if (t < 0) break;
			a = t, s = P(e, o++);
		} else if (D(t)) a++;
		else break;
	}
	let d = e.md.helpers.parseLinkDestination(i, a, s);
	if (!d.ok) return !1;
	let f = e.md.normalizeLink(d.str);
	if (!e.md.validateLink(f)) return !1;
	a = d.pos;
	let p = a, m = s, h = o;
	for (; a < s;) {
		let t = i.charCodeAt(a);
		if (t === 10) {
			let t = F(e, o);
			if (t < 0) break;
			a = t, s = P(e, o++);
		} else if (D(t)) a++;
		else break;
	}
	let g = a, _ = e.md.helpers.parseLinkTitle(i, a, s);
	for (; _.can_continue;) {
		let t = F(e, o);
		if (t < 0) break;
		a = t, s = P(e, o++), _ = e.md.helpers.parseLinkTitle(i, a, s, _);
	}
	let v;
	for (g !== p && _.ok ? (v = _.str, a = _.pos) : (v = "", a = p, s = m, o = h); a < s && D(i.charCodeAt(a));) a++;
	if (a < s && i.charCodeAt(a) !== 10 && v) for (v = "", a = p, s = m, o = h; a < s && D(i.charCodeAt(a));) a++;
	if (a < s && i.charCodeAt(a) !== 10) return !1;
	let y = j(c);
	if (!y) return !1;
	/* istanbul ignore if */
	if (r) return !0;
	e.env.references === void 0 && (e.env.references = {}), e.env.references[y] === void 0 && (e.env.references[y] = {
		title: v,
		href: f
	}), e.line = o;
	let b = e.push("reference_definition", "", 0);
	b.map = [t, e.line], b.hidden = !0, b.info = y;
	let x = Object.create(null);
	return x.label = y, x.title = v, x.href = f, b.meta = x, !0;
}
function Ce(e, t) {
	let n = e.bMarks[t] + e.tShift[t], r = e.eMarks[t];
	return e.src.slice(n, r);
}
function we(e) {
	let t = [], n = e.length, r = 0, i = e.charCodeAt(r), a = !1, o = 0, s = "";
	for (; r < n;) i === 124 && (a ? (s += e.substring(o, r - 1), o = r) : (t.push(s + e.substring(o, r)), s = "", o = r + 1)), a = i === 92, r++, i = e.charCodeAt(r);
	return t.push(s + e.substring(o)), t;
}
function Te(e, t, n, r) {
	if (t + 2 > n) return !1;
	let i = t + 1;
	if (e.sCount[i] < e.blkIndent || e.sCount[i] - e.blkIndent >= 4) return !1;
	let a = e.bMarks[i] + e.tShift[i];
	if (a >= e.eMarks[i]) return !1;
	let o = e.src.charCodeAt(a++);
	if (o !== 124 && o !== 45 && o !== 58 || a >= e.eMarks[i]) return !1;
	let s = e.src.charCodeAt(a++);
	if (s !== 124 && s !== 45 && s !== 58 && !D(s) || o === 45 && D(s)) return !1;
	for (; a < e.eMarks[i];) {
		let t = e.src.charCodeAt(a);
		if (t !== 124 && t !== 45 && t !== 58 && !D(t)) return !1;
		a++;
	}
	let c = Ce(e, t + 1), l = c.split("|"), u = [];
	for (let e = 0; e < l.length; e++) {
		let t = l[e].trim();
		if (!t) {
			if (e === 0 || e === l.length - 1) continue;
			return !1;
		}
		if (!/^:?-+:?$/.test(t)) return !1;
		t.charCodeAt(t.length - 1) === 58 ? u.push(t.charCodeAt(0) === 58 ? "center" : "right") : t.charCodeAt(0) === 58 ? u.push("left") : u.push("");
	}
	if (c = Ce(e, t).trim(), !c.includes("|") || e.sCount[t] - e.blkIndent >= 4) return !1;
	l = we(c), l.length && l[0] === "" && l.shift(), l.length && l[l.length - 1] === "" && l.pop();
	let d = l.length;
	if (d === 0 || d !== u.length) return !1;
	if (r) return !0;
	let f = e.parentType;
	e.parentType = "table";
	let p = e.md.block.ruler.getRules("blockquote"), m = e.push("table_open", "table", 1), h = [t, 0];
	m.map = h;
	let g = e.push("thead_open", "thead", 1);
	g.map = [t, t + 1];
	let _ = e.push("tr_open", "tr", 1);
	_.map = [t, t + 1];
	for (let t = 0; t < l.length; t++) {
		let n = e.push("th_open", "th", 1);
		u[t] && (n.attrs = [["style", `text-align:${u[t]}`]]);
		let r = e.push("inline", "", 0);
		r.content = l[t].trim(), r.children = [], e.push("th_close", "th", -1);
	}
	e.push("tr_close", "tr", -1), e.push("thead_close", "thead", -1);
	let v, y = 0;
	for (i = t + 2; i < n && !(e.sCount[i] < e.blkIndent); i++) {
		let r = !1;
		for (let t = 0, a = p.length; t < a; t++) if (p[t](e, i, n, !0)) {
			r = !0;
			break;
		}
		if (r || (c = Ce(e, i).trim(), !c) || e.sCount[i] - e.blkIndent >= 4 || (l = we(c), l.length && l[0] === "" && l.shift(), l.length && l[l.length - 1] === "" && l.pop(), y += d - l.length, y > Ft)) break;
		if (i === t + 2) {
			let n = e.push("tbody_open", "tbody", 1);
			n.map = v = [t + 2, 0];
		}
		let a = e.push("tr_open", "tr", 1);
		a.map = [i, i + 1];
		for (let t = 0; t < d; t++) {
			let n = e.push("td_open", "td", 1);
			u[t] && (n.attrs = [["style", `text-align:${u[t]}`]]);
			let r = e.push("inline", "", 0);
			r.content = l[t] ? l[t].trim() : "", r.children = [], e.push("td_close", "td", -1);
		}
		e.push("tr_close", "tr", -1);
	}
	return v && (e.push("tbody_close", "tbody", -1), v[1] = i), e.push("table_close", "table", -1), h[1] = i, e.parentType = f, e.line = i, !0;
}
function Ee(e) {
	let t;
	e.inlineMode ? (t = new e.Token("inline", "", 0), t.content = e.src, t.map = [0, 1], t.children = [], e.tokens.push(t)) : e.md.block.parse(e.src, e.md, e.env, e.tokens);
}
function De(e) {
	let t = e.tokens;
	for (let n = 0, r = t.length; n < r; n++) {
		let r = t[n];
		r.type === "inline" && e.md.inline.parse(r.content, e.md, e.env, r.children);
	}
}
function Oe(e) {
	return /^<a[>\s]/i.test(e);
}
function ke(e) {
	return /^<\/a\s*>/i.test(e);
}
function Ae(e) {
	if (!e.md.options.linkify) return;
	let t = e.tokens, n = S(e.md.linkify);
	for (let r = 0, i = t.length; r < i; r++) {
		if (t[r].type !== "inline" || !n.test(t[r].content)) continue;
		let i = t[r].children, a = [], o = 0;
		for (let t = i.length - 1; t >= 0; t--) {
			let r = i[t];
			if (r.type === "link_close") for (t--; i[t].level !== r.level && i[t].type !== "link_open";) t--;
			else if (r.type === "html_inline" && (Oe(r.content) && o > 0 && o--, ke(r.content) && o++), !(o > 0) && r.type === "text") {
				let o = r.content;
				if (!n.test(o)) continue;
				let s = n.match(o);
				if (!s?.length) continue;
				let c = [], l = r.level, u = 0, d = +(s[0].index === 0 && t > 0 && i[t - 1].type === "text_special");
				for (let t = d; t < s.length; t++) {
					let n = s[t], r = e.md.normalizeLink(n.url);
					if (!e.md.validateLink(r)) continue;
					let i = n.text;
					i = n.schema ? n.schema === "mailto:" && !/^mailto:/i.test(i) ? e.md.normalizeLinkText(`mailto:${i}`).replace(/^mailto:/, "") : e.md.normalizeLinkText(i) : e.md.normalizeLinkText(`http://${i}`).replace(/^http:\/\//, "");
					let a = n.index;
					if (a > u) {
						let t = new e.Token("text", "", 0);
						t.content = o.slice(u, a), t.level = l, c.push(t);
					}
					let d = new e.Token("link_open", "a", 1);
					d.attrs = [["href", r]], d.level = l++, d.markup = "linkify", d.info = "auto", c.push(d);
					let f = new e.Token("text", "", 0);
					f.content = i, f.level = l, c.push(f);
					let p = new e.Token("link_close", "a", -1);
					p.level = --l, p.markup = "linkify", p.info = "auto", c.push(p), u = n.lastIndex;
				}
				if (u < o.length) {
					let t = new e.Token("text", "", 0);
					t.content = o.slice(u), t.level = l, c.push(t);
				}
				a.push({
					index: t,
					nodes: c
				});
			}
		}
		if (a.length > 0) {
			let e = i.length;
			for (let t of a) e += t.nodes.length - 1;
			let n = Array(e), o = 0, s = 0;
			a.reverse();
			for (let e = 0; e < i.length; e++) {
				let t = a[o];
				if (t?.index === e) {
					for (let e of t.nodes) n[s++] = e;
					o++;
				} else n[s++] = i[e];
			}
			t[r].children = n;
		}
	}
}
function je(e) {
	let t = e.src, n = t.includes("\r"), r = t.includes("\0");
	(n || r) && (n && (t = t.replace(It, "\n")), r && (t = t.replace(Lt, "�")), e.src = t);
}
function Me(e, t) {
	return Bt[t.toLowerCase()];
}
function Ne(e) {
	let t = 0;
	for (let n = e.length - 1; n >= 0; n--) {
		let r = e[n];
		r.type === "text" && !t && (r.content = r.content.replace(zt, Me)), r.type === "link_open" && r.info === "auto" && t--, r.type === "link_close" && r.info === "auto" && t++;
	}
}
function Pe(e) {
	let t = 0;
	for (let n = e.length - 1; n >= 0; n--) {
		let r = e[n];
		r.type === "text" && !t && J.test(r.content) && (r.content = r.content.replace(/\+-/g, "±").replace(/\.{2,}/g, "…").replace(/([?!])…/g, "$1..").replace(/([?!]){4,}/g, "$1$1$1").replace(/,{2,}/g, ",").replace(/(^|[^-])---(?=[^-]|$)/gm, "$1—").replace(/(^|\s)--(?=\s|$)/gm, "$1–").replace(/(^|[^-\s])--(?=[^-\s]|$)/gm, "$1–")), r.type === "link_open" && r.info === "auto" && t--, r.type === "link_close" && r.info === "auto" && t++;
	}
}
function Fe(e) {
	let t;
	if (e.md.options.typographer) for (t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && (Rt.test(e.tokens[t].content) && Ne(e.tokens[t].children), J.test(e.tokens[t].content) && Pe(e.tokens[t].children));
}
function Ie(e, t, n) {
	for (; e.length > n;) {
		let n = e.pop();
		n.isSingleQuote ? t.single = n.prevSameQuoteIdx : t.double = n.prevSameQuoteIdx;
	}
}
function I(e, t, n, r) {
	e[t] || (e[t] = []), e[t].push({
		pos: n,
		ch: r
	});
}
function Le(e, t) {
	let n = "", r = 0;
	t.sort((e, t) => e.pos - t.pos);
	for (let i = 0; i < t.length; i++) {
		let a = t[i];
		n += e.slice(r, a.pos) + a.ch, r = a.pos + 1;
	}
	return n + e.slice(r);
}
function Re(e, t) {
	let n, r = [], i = {
		single: -1,
		double: -1
	}, a = {};
	for (let o = 0; o < e.length; o++) {
		let s = e[o], c = e[o].level;
		for (n = r.length - 1; n >= 0 && !(r[n].level <= c); n--);
		if (Ie(r, i, n + 1), s.type !== "text") continue;
		let l = s.content, u = 0, d = l.length;
		for (; u < d;) {
			Ht.lastIndex = u;
			let s = Ht.exec(l);
			if (!s) break;
			let f = !0, p = !0;
			u = s.index + 1;
			let m = s[0] === "'", h = 32;
			if (s.index - 1 >= 0) h = l.charCodeAt(s.index - 1);
			else for (n = o - 1; n >= 0 && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n--) if (e[n].content) {
				h = e[n].content.charCodeAt(e[n].content.length - 1);
				break;
			}
			let g = 32;
			if (u < d) g = l.charCodeAt(u);
			else for (n = o + 1; n < e.length && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n++) if (e[n].content) {
				g = e[n].content.charCodeAt(0);
				break;
			}
			let _ = A(h) || k(h), v = A(g) || k(g), y = O(h), b = O(g);
			if (b ? f = !1 : v && (y || _ || (f = !1)), y ? p = !1 : _ && (b || v || (p = !1)), g === 34 && s[0] === "\"" && h >= 48 && h <= 57 && (p = f = !1), f && p && (f = _, p = v), !f && !p) m && I(a, o, s.index, Ut);
			else {
				if (p && (n = m ? i.single : i.double, n >= 0 && r[n].level === c)) {
					let e = r[n], c, l;
					m ? (c = t.md.options.quotes[2], l = t.md.options.quotes[3]) : (c = t.md.options.quotes[0], l = t.md.options.quotes[1]), I(a, o, s.index, l), I(a, e.tokenIdx, e.contentPos, c), Ie(r, i, n);
					continue;
				}
				if (f) {
					if (r.length >= Wt) return;
					r.push({
						tokenIdx: o,
						contentPos: s.index,
						isSingleQuote: m,
						level: c,
						prevSameQuoteIdx: m ? i.single : i.double
					}), m ? i.single = r.length - 1 : i.double = r.length - 1;
				} else p && m && I(a, o, s.index, Ut);
			}
		}
	}
	Object.keys(a).forEach((t) => {
		e[t].content = Le(e[t].content, a[t]);
	});
}
function ze(e) {
	if (e.md.options.typographer) for (let t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && Vt.test(e.tokens[t].content) && Re(e.tokens[t].children, e);
}
function Be(e) {
	let t = e.tokens, n = 0;
	for (let e = 0; e < t.length; e++) t[e].type !== "reference_definition" && (e !== n && (t[n] = t[e]), n++);
	t.length !== n && (t.length = n);
}
function Ve(e) {
	let t, n, r = e.length;
	for (t = 0; t < r; t++) e[t].type === "text_special" && (e[t].type = "text");
	for (t = n = 0; t < r; t++) e[t].type === "text" && t + 1 < r && e[t + 1].type === "text" ? e[t + 1].content = e[t].content + e[t + 1].content : (t !== n && (e[n] = e[t]), n++);
	t !== n && (e.length = n);
}
function He(e) {
	let t, n, r = e.tokens, i = r.length;
	for (let e = 0; e < i; e++) {
		if (r[e].type !== "inline") continue;
		let i = r[e].children, a = i.length;
		for (t = 0; t < a; t++) i[t].type === "text_special" && (i[t].type = "text"), i[t].children && Ve(i[t].children);
		for (t = n = 0; t < a; t++) i[t].type === "text" && t + 1 < a && i[t + 1].type === "text" ? i[t + 1].content = i[t].content + i[t + 1].content : (t !== n && (i[n] = i[t]), n++);
		t !== n && (i.length = n);
	}
}
function Ue(e, t, n) {
	let r, i = t, a = {
		ok: !1,
		pos: 0,
		str: ""
	};
	if (e.charCodeAt(i) === 60) {
		for (i++; i < n;) {
			if (r = e.charCodeAt(i), r === 10 || r === 60) return a;
			if (r === 62) return a.pos = i + 1, a.str = T(e.slice(t + 1, i)), a.ok = !0, a;
			r === 92 && i + 1 < n ? i += 2 : i++;
		}
		return a;
	}
	let o = 0;
	for (; i < n && (r = e.charCodeAt(i), !(r === 32 || r < 32 || r === 127));) if (r === 92 && i + 1 < n) {
		if (e.charCodeAt(i + 1) === 32) {
			i++;
			continue;
		}
		i += 2;
	} else {
		if (r === 40 && (o++, o > 32)) return a;
		if (r === 41) {
			if (o === 0) break;
			o--;
		}
		i++;
	}
	return t === i || o !== 0 || (a.str = T(e.slice(t, i)), a.pos = i, a.ok = !0), a;
}
function We(e, t, n = !1) {
	let r, i = !1, a, o, s = e.posMax, c = e.pos;
	for (e.pos = t + 1, r = 1; e.pos < s;) {
		if (a = e.src.charCodeAt(e.pos), a === 93 && (r--, r === 0)) {
			i = !0;
			break;
		}
		if (o = e.pos, e.md.inline.skipToken(e), a === 91) {
			if (o === e.pos - 1) r++;
			else if (n) return e.pos = c, -1;
		}
	}
	let l = -1;
	return i && (l = e.pos), e.pos = c, l;
}
function Ge(e, t, n, r) {
	let i, a = t, o = {
		ok: !1,
		can_continue: !1,
		pos: 0,
		str: "",
		marker: 0
	};
	if (r) o.str = r.str, o.marker = r.marker;
	else {
		if (a >= n) return o;
		let r = e.charCodeAt(a);
		if (r !== 34 && r !== 39 && r !== 40) return o;
		t++, a++, r === 40 && (r = 41), o.marker = r;
	}
	for (; a < n;) {
		if (i = e.charCodeAt(a), i === o.marker) return o.pos = a + 1, o.str += T(e.slice(t, a)), o.ok = !0, o;
		if (i === 40 && o.marker === 41) return o;
		i === 92 && a + 1 < n && a++, a++;
	}
	return o.can_continue = !0, o.str += T(e.slice(t, a)), o;
}
function Ke(e, t) {
	let n = e.pos;
	if (e.src.charCodeAt(n) !== 60) return !1;
	let r = e.pos, i = e.posMax;
	for (;;) {
		if (++n >= i) return !1;
		let t = e.src.charCodeAt(n);
		if (t === 60) return !1;
		if (t === 62) break;
	}
	let a = e.src.slice(r + 1, n);
	if (Jt.test(a)) {
		let n = e.md.normalizeLink(a);
		if (!e.md.validateLink(n)) return !1;
		if (!t) {
			let t = e.push("link_open", "a", 1);
			t.attrs = [["href", n]], t.markup = "autolink", t.info = "auto";
			let r = e.push("text", "", 0);
			r.content = e.md.normalizeLinkText(a);
			let i = e.push("link_close", "a", -1);
			i.markup = "autolink", i.info = "auto";
		}
		return e.pos += a.length + 2, !0;
	}
	if (qt.test(a)) {
		let n = e.md.normalizeLink(`mailto:${a}`);
		if (!e.md.validateLink(n)) return !1;
		if (!t) {
			let t = e.push("link_open", "a", 1);
			t.attrs = [["href", n]], t.markup = "autolink", t.info = "auto";
			let r = e.push("text", "", 0);
			r.content = e.md.normalizeLinkText(a);
			let i = e.push("link_close", "a", -1);
			i.markup = "autolink", i.info = "auto";
		}
		return e.pos += a.length + 2, !0;
	}
	return !1;
}
function qe(e) {
	let t = {}, n = 0;
	for (; n = e.indexOf("`", n), n !== -1;) {
		let r = n;
		for (; e.charCodeAt(++n) === 96;);
		t[n - r] = r;
	}
	return t;
}
function Je(e, t) {
	let n = e.pos, r = e.src;
	if (r.charCodeAt(n) !== 96) return !1;
	let i = e.posMax, a = n + 1;
	for (; a < i && r.charCodeAt(a) === 96;) a++;
	let o = r.slice(n, a), s = o.length;
	if (e.backticksScanned ||= (e.backticks = qe(r), !0), (e.backticks[s] ?? -1) >= a) {
		let n = a;
		for (;;) {
			let c = r.indexOf("`", n);
			if (c === -1 || c >= i) break;
			for (n = c + 1; r.charCodeAt(n) === 96;) n++;
			if (n > i) break;
			if (n - c === s) {
				if (!t) {
					let t = e.push("code_inline", "code", 0);
					t.markup = o;
					let n = r.slice(a, c).replace(/\n/g, " ");
					n.startsWith(" ") && n.endsWith(" ") && /[^ ]/.test(n) && (n = n.slice(1, -1)), t.content = n;
				}
				return e.pos = n, !0;
			}
		}
	}
	return t || (e.pending += o), e.pos = a, !0;
}
function Ye(e) {
	let t = {}, n = e.length;
	if (!n) return;
	let r = 0, i = -2, a = [];
	for (let o = 0; o < n; o++) {
		let n = e[o];
		if (a.push(0), (e[r].marker !== n.marker || i !== n.token - 1) && (r = o), i = n.token, n.length = n.length || 0, !n.close) continue;
		t.hasOwnProperty(n.marker) || (t[n.marker] = [
			-1,
			-1,
			-1,
			-1,
			-1,
			-1
		]);
		let s = t[n.marker][(n.open ? 3 : 0) + n.length % 3], c = r - a[r] - 1, l = c;
		for (; c > s; c -= a[c] + 1) {
			let t = e[c];
			if (t.marker === n.marker && t.open && t.end < 0) {
				let r = !1;
				if ((t.close || n.open) && (t.length + n.length) % 3 == 0 && (t.length % 3 != 0 || n.length % 3 != 0) && (r = !0), !r) {
					let r = c > 0 && !e[c - 1].open ? a[c - 1] + 1 : 0;
					a[o] = o - c + r, a[c] = r, n.open = !1, t.end = o, t.close = !1, l = -1, i = -2;
					break;
				}
			}
		}
		l !== -1 && (t[n.marker][(n.open ? 3 : 0) + (n.length || 0) % 3] = l);
	}
}
function Xe(e) {
	let t = e.tokens_meta, n = e.tokens_meta.length;
	Ye(e.delimiters);
	for (let e = 0; e < n; e++) {
		let n = t[e]?.delimiters;
		n && Ye(n);
	}
}
function Ze(e, t) {
	let n = e.pos, r = e.src.charCodeAt(n);
	if (t || r !== 95 && r !== 42) return !1;
	let i = e.scanDelims(e.pos, r === 42);
	for (let t = 0; t < i.length; t++) {
		let t = e.push("text", "", 0);
		t.content = String.fromCharCode(r), e.delimiters.push({
			marker: r,
			length: i.length,
			token: e.tokens.length - 1,
			end: -1,
			open: i.can_open,
			close: i.can_close
		});
	}
	return e.pos += i.length, !0;
}
function Qe(e, t) {
	let n = t.length;
	for (let r = n - 1; r >= 0; r--) {
		let n = t[r];
		if (n.marker !== 95 && n.marker !== 42 || n.end === -1) continue;
		let i = t[n.end], a = r > 0 && t[r - 1].end === n.end + 1 && t[r - 1].marker === n.marker && t[r - 1].token === n.token - 1 && t[n.end + 1].token === i.token + 1, o = String.fromCharCode(n.marker), s = e.tokens[n.token];
		s.type = a ? "strong_open" : "em_open", s.tag = a ? "strong" : "em", s.nesting = 1, s.markup = a ? o + o : o, s.content = "";
		let c = e.tokens[i.token];
		c.type = a ? "strong_close" : "em_close", c.tag = a ? "strong" : "em", c.nesting = -1, c.markup = a ? o + o : o, c.content = "", a && (e.tokens[t[r - 1].token].content = "", e.tokens[t[n.end + 1].token].content = "", r--);
	}
}
function $e(e) {
	let t = e.tokens_meta, n = e.tokens_meta.length;
	Qe(e, e.delimiters);
	for (let r = 0; r < n; r++) {
		let n = t[r]?.delimiters;
		n && Qe(e, n);
	}
}
function et(e, t) {
	let n = e.pos, r = e.posMax;
	if (e.src.charCodeAt(n) !== 38 || n + 1 >= r) return !1;
	if (e.src.charCodeAt(n + 1) === 35) {
		let r = e.src.slice(n).match(Xt);
		if (r) {
			if (!t) {
				let t = r[1][0].toLowerCase() === "x" ? Number.parseInt(r[1].slice(1), 16) : Number.parseInt(r[1], 10), n = e.push("text_special", "", 0);
				n.content = ne(t) ? w(t) : w(65533), n.markup = r[0], n.info = "entity";
			}
			return e.pos += r[0].length, !0;
		}
	} else {
		let r = e.src.slice(n).match(Zt);
		if (r) {
			let n = C(r[1]);
			if (n !== void 0) {
				if (!t) {
					let t = e.push("text_special", "", 0);
					t.content = n, t.markup = r[0], t.info = "entity";
				}
				return e.pos += r[0].length, !0;
			}
		}
	}
	return !1;
}
function tt(e, t) {
	let n = e.pos, r = e.posMax;
	if (e.src.charCodeAt(n) !== 92 || (n++, n >= r)) return !1;
	let i = e.src.charCodeAt(n);
	if (i === 10) {
		for (t || e.push("hardbreak", "br", 0), n++; n < r && (i = e.src.charCodeAt(n), D(i));) n++;
		return e.pos = n, !0;
	}
	if (i === 32) {
		if (!t) {
			let t = e.push("text_special", "", 0);
			t.content = "\\", t.markup = "\\", t.info = "escape";
		}
		return e.pos = n, !0;
	}
	let a = e.src[n];
	if (i >= 55296 && i <= 56319 && n + 1 < r) {
		let t = e.src.charCodeAt(n + 1);
		t >= 56320 && t <= 57343 && (a += e.src[n + 1], n++);
	}
	let o = `\\${a}`;
	if (!t) {
		let t = e.push("text_special", "", 0);
		t.content = i < 256 && X[i] !== 0 ? a : o, t.markup = o, t.info = "escape";
	}
	return e.pos = n + 1, !0;
}
function nt(e) {
	let t, n, r = 0, i = e.tokens, a = e.tokens.length;
	for (t = n = 0; t < a; t++) i[t].nesting < 0 && r--, i[t].level = r, i[t].nesting > 0 && r++, i[t].type === "text" && t + 1 < a && i[t + 1].type === "text" ? i[t + 1].content = i[t].content + i[t + 1].content : (t !== n && (i[n] = i[t]), n++);
	t !== n && (i.length = n);
}
function rt(e) {
	return /^<a[>\s]/i.test(e);
}
function it(e) {
	return /^<\/a\s*>/i.test(e);
}
function at(e) {
	let t = e | 32;
	return t >= 97 && t <= 122;
}
function ot(e, t) {
	let n = e.src, r, i;
	if (n.startsWith("<!--", t)) {
		if (n.startsWith(">", t + 4)) return t + 5;
		if (n.startsWith("->", t + 4)) return t + 6;
		r = t + 4, i = "-->";
	} else if (n.startsWith("<![CDATA[", t)) r = t + 9, i = "]]>";
	else if (n.charCodeAt(t + 1) === 63) r = t + 2, i = "?>";
	else if (at(n.charCodeAt(t + 2))) r = t + 3, i = ">";
	else return -1;
	if (e.skipHtmlSpecial) return -1;
	let a = n.indexOf(i, r);
	return a < 0 ? (e.skipHtmlSpecial = !0, -1) : a + i.length;
}
function st(e, t) {
	if (!e.md.options.html) return !1;
	let n = e.posMax, r = e.pos;
	if (e.src.charCodeAt(r) !== 60 || r + 2 >= n) return !1;
	let i, a = e.src.charCodeAt(r + 1);
	if (a === 33 || a === 63) i = ot(e, r);
	else if (a === 47 || at(a)) {
		let t = e.src.slice(r).match(U);
		i = t ? r + t[0].length : -1;
	} else return !1;
	if (i < 0) return !1;
	if (!t) {
		let t = e.push("html_inline", "", 0);
		t.content = e.src.slice(r, i), rt(t.content) && e.linkLevel++, it(t.content) && e.linkLevel--;
	}
	return e.pos = i, !0;
}
function ct(e, t) {
	let n, r, i, a, o, s, c, l, u = "", d = e.pos, f = e.posMax;
	if (e.src.charCodeAt(e.pos) !== 33 || e.src.charCodeAt(e.pos + 1) !== 91) return !1;
	let p = e.pos + 2, m = e.md.helpers.parseLinkLabel(e, e.pos + 1, !1);
	if (m < 0) return !1;
	if (a = m + 1, a < f && e.src.charCodeAt(a) === 40) {
		for (a++; a < f && (n = e.src.charCodeAt(a), D(n) || n === 10); a++);
		if (a >= f) return !1;
		for (l = a, s = e.md.helpers.parseLinkDestination(e.src, a, e.posMax), s.ok && (u = e.md.normalizeLink(s.str), e.md.validateLink(u) ? a = s.pos : u = ""), l = a; a < f && (n = e.src.charCodeAt(a), D(n) || n === 10); a++);
		if (s = e.md.helpers.parseLinkTitle(e.src, a, e.posMax), a < f && l !== a && s.ok) for (c = s.str, a = s.pos; a < f && (n = e.src.charCodeAt(a), D(n) || n === 10); a++);
		else c = "";
		if (a >= f || e.src.charCodeAt(a) !== 41) return e.pos = d, !1;
		a++;
	} else {
		if (e.env.references === void 0) return !1;
		if (a < f && e.src.charCodeAt(a) === 91 ? (l = a + 1, a = e.md.helpers.parseLinkLabel(e, a), a >= 0 ? i = e.src.slice(l, a++) : a = m + 1) : a = m + 1, i ||= e.src.slice(p, m), i = j(i), o = e.env.references[i], !o) return e.pos = d, !1;
		u = o.href, c = o.title;
	}
	if (!t) {
		r = e.src.slice(p, m);
		let t = [];
		e.md.inline.parse(r, e.md, e.env, t);
		let n = e.push("image", "img", 0), a = [["src", u], ["alt", ""]];
		if (n.attrs = a, n.children = t, n.content = r, c && a.push(["title", c]), i) {
			let e = Object.create(null);
			e.label = i, n.meta = e;
		}
	}
	return e.pos = a, e.posMax = f, !0;
}
function lt(e, t) {
	let n, r, i, a, o = "", s = "", c = e.pos, l = !0;
	if (e.src.charCodeAt(e.pos) !== 91) return !1;
	let u = e.pos, d = e.posMax, f = e.pos + 1, p = e.md.helpers.parseLinkLabel(e, e.pos, !0);
	if (p < 0) return !1;
	let m = p + 1;
	if (m < d && e.src.charCodeAt(m) === 40) {
		for (l = !1, m++; m < d && (n = e.src.charCodeAt(m), D(n) || n === 10); m++);
		if (m >= d) return !1;
		if (c = m, i = e.md.helpers.parseLinkDestination(e.src, m, e.posMax), i.ok) {
			for (o = e.md.normalizeLink(i.str), e.md.validateLink(o) ? m = i.pos : o = "", c = m; m < d && (n = e.src.charCodeAt(m), D(n) || n === 10); m++);
			if (i = e.md.helpers.parseLinkTitle(e.src, m, e.posMax), m < d && c !== m && i.ok) for (s = i.str, m = i.pos; m < d && (n = e.src.charCodeAt(m), D(n) || n === 10); m++);
		}
		(m >= d || e.src.charCodeAt(m) !== 41) && (l = !0), m++;
	}
	if (l) {
		if (e.env.references === void 0) return !1;
		if (m < d && e.src.charCodeAt(m) === 91 ? (c = m + 1, m = e.md.helpers.parseLinkLabel(e, m), m >= 0 ? r = e.src.slice(c, m++) : m = p + 1) : m = p + 1, r ||= e.src.slice(f, p), r = j(r), a = e.env.references[r], !a) return e.pos = u, !1;
		o = a.href, s = a.title;
	}
	if (!t) {
		e.pos = f, e.posMax = p;
		let t = e.push("link_open", "a", 1), n = [["href", o]];
		if (t.attrs = n, s && n.push(["title", s]), r) {
			let e = Object.create(null);
			e.label = r, t.meta = e;
		}
		e.linkLevel++, e.md.inline.tokenize(e), e.linkLevel--, e.push("link_close", "a", -1);
	}
	return e.pos = m, e.posMax = d, !0;
}
function ut(e) {
	return e >= 65 && e <= 90 || e >= 97 && e <= 122;
}
function dt(e) {
	return e >= 65 && e <= 90 || e >= 97 && e <= 122 || e >= 48 && e <= 57 || e === 43 || e === 45 || e === 46;
}
function ft(e, t) {
	if (!e.md.options.linkify || e.linkLevel > 0) return !1;
	let n = e.pos, r = e.posMax;
	if (n + 3 > r || e.src.charCodeAt(n) !== 58 || e.src.charCodeAt(n + 1) !== 47 || e.src.charCodeAt(n + 2) !== 47) return !1;
	let i = n - Math.min(10, e.pending.length, n), a = n;
	for (; a > i && dt(e.src.charCodeAt(a - 1));) a--;
	if (a === n || !ut(e.src.charCodeAt(a))) return !1;
	let o = n - a, s = S(e.md.linkify).matchAtStart(e.src.slice(a));
	if (!s) return !1;
	let c = s.url;
	if (c.length <= o) return !1;
	let l = c.length;
	for (; l > 0 && c.charCodeAt(l - 1) === 42;) l--;
	l !== c.length && (c = c.slice(0, l));
	let u = e.md.normalizeLink(c);
	if (!e.md.validateLink(u)) return !1;
	if (!t) {
		e.pending = e.pending.slice(0, -o);
		let t = e.push("link_open", "a", 1);
		t.attrs = [["href", u]], t.markup = "linkify", t.info = "auto";
		let n = e.push("text", "", 0);
		n.content = e.md.normalizeLinkText(c);
		let r = e.push("link_close", "a", -1);
		r.markup = "linkify", r.info = "auto";
	}
	return e.pos += c.length - o, !0;
}
function pt(e, t) {
	let n = e.pos;
	if (e.src.charCodeAt(n) !== 10) return !1;
	let r = e.pending.length - 1, i = e.posMax;
	if (!t) {
		if (r >= 0 && e.pending.charCodeAt(r) === 32) {
			if (r >= 1 && e.pending.charCodeAt(r - 1) === 32) {
				let t = r - 1;
				for (; t >= 1 && e.pending.charCodeAt(t - 1) === 32;) t--;
				e.pending = e.pending.slice(0, t), e.push("hardbreak", "br", 0);
			} else e.pending = e.pending.slice(0, -1), e.push("softbreak", "br", 0);
		} else e.push("softbreak", "br", 0);
	}
	for (n++; n < i && D(e.src.charCodeAt(n));) n++;
	return e.pos = n, !0;
}
function mt(e, t) {
	let n = e.pos, r = e.src.charCodeAt(n);
	if (t || r !== 126) return !1;
	let i = e.scanDelims(e.pos, !0), a = i.length, o = String.fromCharCode(r);
	if (a < 2) return !1;
	let s;
	a % 2 && (s = e.push("text", "", 0), s.content = o, a--);
	for (let t = 0; t < a; t += 2) s = e.push("text", "", 0), s.content = o + o, e.delimiters.push({
		marker: r,
		length: 0,
		token: e.tokens.length - 1,
		end: -1,
		open: i.can_open,
		close: i.can_close
	});
	return e.pos += i.length, !0;
}
function ht(e, t) {
	let n, r = [], i = t.length;
	for (let a = 0; a < i; a++) {
		let i = t[a];
		if (i.marker !== 126 || i.end === -1) continue;
		let o = t[i.end];
		n = e.tokens[i.token], n.type = "s_open", n.tag = "s", n.nesting = 1, n.markup = "~~", n.content = "", n = e.tokens[o.token], n.type = "s_close", n.tag = "s", n.nesting = -1, n.markup = "~~", n.content = "", e.tokens[o.token - 1].type === "text" && e.tokens[o.token - 1].content === "~" && r.push(o.token - 1);
	}
	for (; r.length;) {
		let t = r.pop(), i = t + 1;
		for (; i < e.tokens.length && e.tokens[i].type === "s_close";) i++;
		i--, t !== i && (n = e.tokens[i], e.tokens[i] = e.tokens[t], e.tokens[t] = n);
	}
}
function gt(e) {
	let t = e.tokens_meta, n = e.tokens_meta.length;
	ht(e, e.delimiters);
	for (let r = 0; r < n; r++) {
		let n = t[r]?.delimiters;
		n && ht(e, n);
	}
}
function _t(e) {
	switch (e) {
		case 10:
		case 33:
		case 35:
		case 36:
		case 37:
		case 38:
		case 42:
		case 43:
		case 45:
		case 58:
		case 60:
		case 61:
		case 62:
		case 64:
		case 91:
		case 92:
		case 93:
		case 94:
		case 95:
		case 96:
		case 123:
		case 125:
		case 126: return !0;
		default: return !1;
	}
}
function vt(e, t) {
	let n = e.pos, r = e.src;
	for (; n < e.posMax && !_t(r.charCodeAt(n));) n++;
	return n !== e.pos && (t || (e.pending += r.slice(e.pos, n)), e.pos = n, !0);
}
function yt(e) {
	let t = e.trim().toLowerCase();
	return !en.test(t) || tn.test(t);
}
function bt(e) {
	let r = n(e, !0);
	if (r.hostname && (!r.protocol || nn.includes(r.protocol))) try {
		r.hostname = p.toASCII(r.hostname);
	} catch {}
	return r.auth &&= a(r.auth), r.hostname &&= a(r.hostname), r.pathname &&= a(r.pathname), r.search &&= a(r.search), r.hash &&= a(r.hash), t(r);
}
function xt(e) {
	let i = n(e, !0);
	if (i.hostname && (!i.protocol || nn.includes(i.protocol))) try {
		i.hostname = p.toUnicode(i.hostname);
	} catch {}
	return r(t(i), `${r.defaultChars}%`);
}
var St, Ct, wt, L, Tt, Et, Dt, Ot, kt, At, jt, R, z, B, V, H, Mt, Nt, Pt, U, W, G, Ft, K, q, It, Lt, J, Rt, zt, Bt, Vt, Ht, Ut, Wt, Y, Gt, Kt, qt, Jt, Yt, Xt, Zt, X, Qt, Z, Q, $t, en, tn, nn, rn, an, on, sn, cn, $, ln, un, dn;
function fn() {
	return (fn = e((() => {
		y(), o(), u(), d(), m(), Ct = Object.prototype.hasOwnProperty, wt = /* @__PURE__ */ v({
			arrayReplaceAt: () => te,
			asciiTrim: () => M,
			callable: () => ee,
			escapeHtml: () => E,
			escapeRE: () => oe,
			fromCodePoint: () => w,
			isMdAsciiPunct: () => A,
			isPromiseLike: () => N,
			isPunctChar: () => se,
			isPunctCharCode: () => k,
			isSpace: () => D,
			isValidEntityCode: () => ne,
			isWhiteSpace: () => O,
			lib: () => jt,
			normalizeReference: () => j,
			unescapeAll: () => T,
			unescapeMd: () => ie
		}), L = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g, Tt = RegExp(`${L.source}|&([a-z#][a-z0-9]{1,31});`, "gi"), Et = /^#(x[a-f0-9]{1,8}|\d{1,8})$/i, Dt = /[&<>"]/, Ot = /[&<>"]/g, kt = {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			"\"": "&quot;"
		}, At = /[.?*+^$[\]\\(){}|-]/g, jt = {
			mdurl: i,
			ucmicro: c
		}, R = class {
			type;
			tag;
			attrs = null;
			map = null;
			nesting;
			level = 0;
			children = null;
			content = "";
			markup = "";
			info = "";
			meta = null;
			block = !1;
			hidden = !1;
			constructor(e, t, n) {
				this.type = e, this.tag = t, this.nesting = n;
			}
			attrIndex(e) {
				if (!this.attrs) return -1;
				let t = this.attrs;
				for (let n = 0, r = t.length; n < r; n++) if (t[n][0] === e) return n;
				return -1;
			}
			attrPush(e) {
				this.attrs ? this.attrs.push(e) : this.attrs = [e];
			}
			attrSet(e, t) {
				let n = this.attrIndex(e), r = [e, t];
				n < 0 ? this.attrPush(r) : this.attrs[n] = r;
			}
			attrGet(e) {
				let t = this.attrIndex(e), n = null;
				return t >= 0 && (n = this.attrs[t][1]), n;
			}
			attrJoin(e, t) {
				let n = this.attrIndex(e);
				n < 0 ? this.attrPush([e, t]) : this.attrs[n][1] = `${this.attrs[n][1]} ${t}`;
			}
		}, z = class {
			src;
			md;
			env;
			tokens;
			bMarks = [];
			eMarks = [];
			tShift = [];
			sCount = [];
			bsCount = [];
			blkIndent = 0;
			line = 0;
			lineMax = 0;
			tight = !1;
			listIndent = -1;
			parentType = "root";
			level = 0;
			Token = R;
			constructor(e, t, n, r) {
				this.src = e, this.md = t, this.env = n, this.tokens = r;
				let i = this.src, a = i.length;
				for (let e = 0; e < a;) {
					let t = i.indexOf("\n", e), n = t === -1 ? a : t, r = 0, o = 0, s = e;
					for (; s < n;) {
						let e = i.charCodeAt(s);
						if (D(e)) r++, o += e === 9 ? 4 - o % 4 : 1, s++;
						else break;
					}
					this.bMarks.push(e), this.eMarks.push(n), this.tShift.push(r), this.sCount.push(o), this.bsCount.push(0), e = n + 1;
				}
				this.bMarks.push(i.length), this.eMarks.push(i.length), this.tShift.push(0), this.sCount.push(0), this.bsCount.push(0), this.lineMax = this.bMarks.length - 1;
			}
			push(e, t, n) {
				let r = new R(e, t, n);
				return r.block = !0, n < 0 && this.level--, r.level = this.level, n > 0 && this.level++, this.tokens.push(r), r;
			}
			isEmpty(e) {
				return this.bMarks[e] + this.tShift[e] >= this.eMarks[e];
			}
			skipEmptyLines(e) {
				for (let t = this.lineMax; e < t && !(this.bMarks[e] + this.tShift[e] < this.eMarks[e]); e++);
				return e;
			}
			skipSpaces(e) {
				let t = this.src;
				for (let n = t.length; e < n && D(t.charCodeAt(e)); e++);
				return e;
			}
			skipSpacesBack(e, t) {
				if (e <= t) return e;
				let n = this.src;
				for (; e > t;) if (!D(n.charCodeAt(--e))) return e + 1;
				return e;
			}
			skipChars(e, t) {
				let n = this.src;
				for (let r = n.length; e < r && n.charCodeAt(e) === t; e++);
				return e;
			}
			skipCharsBack(e, t, n) {
				if (e <= n) return e;
				let r = this.src;
				for (; e > n;) if (t !== r.charCodeAt(--e)) return e + 1;
				return e;
			}
			getLines(e, t, n, r) {
				if (e >= t) return "";
				let i = Array(t - e), a = this.src;
				for (let o = 0, s = e; s < t; s++, o++) {
					let e = 0, c = this.bMarks[s], l = c, u;
					for (u = s + 1 < t || r ? this.eMarks[s] + 1 : this.eMarks[s]; l < u && e < n;) {
						let t = a.charCodeAt(l);
						if (D(t)) t === 9 ? e += 4 - (e + this.bsCount[s]) % 4 : e++;
						else if (l - c < this.tShift[s]) e++;
						else break;
						l++;
					}
					e > n ? i[o] = " ".repeat(e - n) + this.src.slice(l, u) : i[o] = this.src.slice(l, u);
				}
				return i.join("");
			}
		}, B = class {
			src;
			env;
			tokens = [];
			inlineMode = !1;
			md;
			constructor(e, t, n) {
				this.src = e, this.env = n, this.md = t;
			}
			Token = R;
		}, V = class {
			src;
			env;
			md;
			tokens;
			tokens_meta;
			pos = 0;
			posMax;
			level = 0;
			pending = "";
			pendingLevel = 0;
			cache = {};
			delimiters = [];
			_prev_delimiters = [];
			backticks = {};
			backticksScanned = !1;
			skipHtmlSpecial = !1;
			linkLevel = 0;
			constructor(e, t, n, r) {
				this.src = e, this.env = n, this.md = t, this.tokens = r, this.tokens_meta = Array(r.length), this.posMax = this.src.length;
			}
			pushPending() {
				let e = new R("text", "", 0);
				return e.content = this.pending, e.level = this.pendingLevel, this.tokens.push(e), this.pending = "", e;
			}
			push(e, t, n) {
				this.pending && this.pushPending();
				let r = new R(e, t, n), i = null;
				return n < 0 && (this.level--, this.delimiters = this._prev_delimiters.pop() ?? []), r.level = this.level, n > 0 && (this.level++, this._prev_delimiters.push(this.delimiters), this.delimiters = [], i = { delimiters: this.delimiters }), this.pendingLevel = this.level, this.tokens.push(r), this.tokens_meta.push(i), r;
			}
			scanDelims(e, t) {
				let n = this.src, r = this.posMax, i = n.charCodeAt(e), a;
				if (e === 0) a = 32;
				else if (e === 1) a = this.src.charCodeAt(0), (a & 63488) == 55296 && (a = 65533);
				else if (a = this.src.charCodeAt(e - 1), (a & 64512) == 56320) {
					let t = this.src.charCodeAt(e - 2);
					a = (t & 64512) == 55296 ? 65536 + (t - 55296 << 10) + (a - 56320) : 65533;
				} else (a & 64512) == 55296 && (a = 65533);
				let o = e;
				for (; o < r && n.charCodeAt(o) === i;) o++;
				let s = o - e, c = o < r ? this.src.charCodeAt(o) : 32;
				if ((c & 64512) == 55296) {
					let e = this.src.charCodeAt(o + 1);
					c = (e & 64512) == 56320 ? 65536 + (c - 55296 << 10) + (e - 56320) : 65533;
				} else (c & 64512) == 56320 && (c = 65533);
				let l = A(a) || k(a), u = A(c) || k(c), d = O(a), f = O(c), p = !f && (!u || d || l), m = !d && (!l || f || u);
				return {
					can_open: p && (t || !m || l),
					can_close: m && (t || !p || u),
					length: s
				};
			}
			Token = R;
		}, H = class {
			__rules__ = [];
			__cache__ = null;
			__find__(e) {
				for (let t = 0; t < this.__rules__.length; t++) if (this.__rules__[t].name === e) return t;
				return -1;
			}
			__compile__() {
				let e = /* @__PURE__ */ new Set([""]);
				for (let t of this.__rules__) if (t.enabled) for (let n of t.alt) e.add(n);
				this.__cache__ = Object.create(null);
				for (let t of e) {
					let e = [];
					for (let n of this.__rules__) n.enabled && (!t || n.alt.includes(t)) && e.push(n.fn);
					this.__cache__[t] = e;
				}
			}
			at(e, t, n = {}) {
				let r = this.__find__(e), i = n || {};
				if (r === -1) throw Error(`Parser rule not found: ${e}`);
				this.__rules__[r].fn = t, this.__rules__[r].alt = i.alt || [], this.__cache__ = null;
			}
			before(e, t, n, r) {
				let i = this.__find__(e), a = r || {};
				if (i === -1) throw Error(`Parser rule not found: ${e}`);
				this.__rules__.splice(i, 0, {
					name: t,
					enabled: !0,
					fn: n,
					alt: a.alt || []
				}), this.__cache__ = null;
			}
			after(e, t, n, r) {
				let i = this.__find__(e), a = r || {};
				if (i === -1) throw Error(`Parser rule not found: ${e}`);
				this.__rules__.splice(i + 1, 0, {
					name: t,
					enabled: !0,
					fn: n,
					alt: a.alt || []
				}), this.__cache__ = null;
			}
			push(e, t, n) {
				let r = n || {};
				this.__rules__.push({
					name: e,
					enabled: !0,
					fn: t,
					alt: r.alt || []
				}), this.__cache__ = null;
			}
			enable(e, t) {
				Array.isArray(e) || (e = [e]);
				let n = [];
				for (let r of e) {
					let e = this.__find__(r);
					if (e < 0) {
						if (t) continue;
						throw Error(`Rules manager: invalid rule name ${r}`);
					}
					this.__rules__[e].enabled = !0, n.push(r);
				}
				return this.__cache__ = null, n;
			}
			enableOnly(e, t) {
				Array.isArray(e) || (e = [e]);
				for (let e of this.__rules__) e.enabled = !1;
				this.enable(e, t);
			}
			disable(e, t) {
				Array.isArray(e) || (e = [e]);
				let n = [];
				for (let r of e) {
					let e = this.__find__(r);
					if (e < 0) {
						if (t) continue;
						throw Error(`Rules manager: invalid rule name ${r}`);
					}
					this.__rules__[e].enabled = !1, n.push(r);
				}
				return this.__cache__ = null, n;
			}
			getRules(e) {
				return this.__cache__ === null && this.__compile__(), this.__cache__[e] || [];
			}
		}, Mt = /* @__PURE__ */ "address.article.aside.base.basefont.blockquote.body.caption.center.col.colgroup.dd.details.dialog.dir.div.dl.dt.fieldset.figcaption.figure.footer.form.frame.frameset.h1.h2.h3.h4.h5.h6.head.header.hr.html.iframe.legend.li.link.main.menu.menuitem.nav.noframes.ol.optgroup.option.p.param.search.section.summary.table.tbody.td.tfoot.th.thead.title.tr.track.ul".split("."), Nt = "<[A-Za-z][A-Za-z0-9\\-]*(?:\\s+[a-zA-Z_:][a-zA-Z0-9:._-]*(?:\\s*=\\s*(?:[^\"'=<>`\\x00-\\x20]+|'[^']*'|\"[^\"]*\"))?)*\\s*\\/?>", Pt = "<\\/[A-Za-z][A-Za-z0-9\\-]*\\s*>", U = /* @__PURE__ */ RegExp(`^(?:${Nt}|${Pt})`), W = [
			[
				/^<(script|pre|style|textarea)(?=(\s|>|$))/i,
				/<\/(script|pre|style|textarea)>/i,
				!0
			],
			[
				/^<!--/,
				/-->/,
				!0
			],
			[
				/^<\?/,
				/\?>/,
				!0
			],
			[
				/^<![a-z]/i,
				/>/,
				!0
			],
			[
				/^<!\[CDATA\[/,
				/\]\]>/,
				!0
			],
			[
				RegExp(`^</?(${Mt.join("|")})(?=(\\s|/?>|$))`, "i"),
				/^$/,
				!0
			],
			[
				/* @__PURE__ */ RegExp(`${U.source}\\s*$`),
				/^$/,
				!1
			]
		], G = 999, Ft = 65536, K = [
			[
				"table",
				Te,
				["paragraph", "reference"]
			],
			["code", ue],
			[
				"fence",
				de,
				[
					"paragraph",
					"reference",
					"blockquote",
					"list"
				]
			],
			[
				"blockquote",
				le,
				[
					"paragraph",
					"reference",
					"blockquote",
					"list"
				]
			],
			[
				"hr",
				pe,
				[
					"paragraph",
					"reference",
					"blockquote",
					"list"
				]
			],
			[
				"list",
				ye,
				[
					"paragraph",
					"reference",
					"blockquote"
				]
			],
			["reference", Se],
			[
				"html_block",
				me,
				[
					"paragraph",
					"reference",
					"blockquote"
				]
			],
			[
				"heading",
				fe,
				[
					"paragraph",
					"reference",
					"blockquote"
				]
			],
			["lheading", he],
			["paragraph", be]
		], q = class {
			ruler;
			constructor() {
				this.ruler = new H();
				for (let e = 0; e < K.length; e++) this.ruler.push(K[e][0], K[e][1], { alt: (K[e][2] || []).slice() });
			}
			tokenize(e, t, n, r) {
				let i = this.ruler.getRules(""), a = i.length, o = e.md.options.maxNesting, s = t, c = !1;
				for (; s < n && (e.line = s = e.skipEmptyLines(s), !(s >= n || e.sCount[s] < e.blkIndent));) {
					if (e.level >= o) {
						e.line = n;
						break;
					}
					let t = e.line, r = !1;
					for (let o = 0; o < a; o++) if (r = i[o](e, s, n, !1)) {
						if (t >= e.line) throw Error("block rule didn't increment state.line");
						break;
					}
					if (!r) throw Error("none of the block rules matched");
					e.tight = !c, e.isEmpty(e.line - 1) && (c = !0), s = e.line, s < n && e.isEmpty(s) && (c = !0, s++, e.line = s);
				}
			}
			parse(e, t, n, r) {
				if (!e) return;
				let i = new this.State(e, t, n, r);
				this.tokenize(i, i.line, i.lineMax);
			}
			State = z;
		}, It = /\r\n?/g, Lt = /\0/g, J = /\+-|\.\.|\?\?\?\?|!!!!|,,|--/, Rt = /\((?:c|tm|r)\)/i, zt = /\((c|tm|r)\)/gi, Bt = {
			c: "©",
			r: "®",
			tm: "™"
		}, Vt = /['"]/, Ht = /['"]/g, Ut = "’", Wt = 1e3, Y = [
			["normalize", je],
			["block", Ee],
			["strip_references", Be],
			["inline", De],
			["linkify", Ae],
			["replacements", Fe],
			["smartquotes", ze],
			["text_join", He]
		], Gt = class {
			ruler;
			constructor() {
				this.ruler = new H();
				for (let e = 0; e < Y.length; e++) this.ruler.push(Y[e][0], Y[e][1]);
			}
			process(e) {
				let t = this.ruler.getRules("");
				for (let n = 0, r = t.length; n < r; n++) t[n](e);
			}
			State = B;
		}, Kt = {
			parseLinkDestination: Ue,
			parseLinkLabel: We,
			parseLinkTitle: Ge
		}, qt = /^([\w.!#$%&'*+/=?^`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*)$/i, Jt = /^([a-z][a-z0-9+.-]{1,31}):([^<>\x00-\x20]*)$/i, Yt = {
			tokenize: Ze,
			postProcess: $e
		}, Xt = /^&#(x[a-f0-9]{1,6}|\d{1,7});/i, Zt = /^&([a-z][a-z0-9]{1,31});/i, X = [];
		for (let e = 0; e < 256; e++) X.push(0);
		for (let e of "\\!\"#$%&'()*+,./:;<=>?@[]^_`{|}~-".split("")) X[e.charCodeAt(0)] = 1;
		Qt = {
			tokenize: mt,
			postProcess: gt
		}, Z = [
			["text", vt],
			["linkify", ft],
			["newline", pt],
			["escape", tt],
			["backticks", Je],
			["strikethrough", Qt.tokenize],
			["emphasis", Yt.tokenize],
			["link", lt],
			["image", ct],
			["autolink", Ke],
			["html_inline", st],
			["entity", et]
		], Q = [
			["balance_pairs", Xe],
			["strikethrough", Qt.postProcess],
			["emphasis", Yt.postProcess],
			["fragments_join", nt]
		], $t = class {
			ruler;
			ruler2;
			constructor() {
				this.ruler = new H();
				for (let e = 0; e < Z.length; e++) this.ruler.push(Z[e][0], Z[e][1]);
				this.ruler2 = new H();
				for (let e = 0; e < Q.length; e++) this.ruler2.push(Q[e][0], Q[e][1]);
			}
			skipToken(e) {
				let t = e.pos, n = this.ruler.getRules(""), r = n.length, i = e.md.options.maxNesting, a = e.cache, o = a[t];
				if (o !== void 0) {
					e.pos = o;
					return;
				}
				let s = !1;
				if (e.level < i) {
					for (let i = 0; i < r; i++) if (e.level++, s = n[i](e, !0), e.level--, s) {
						if (t >= e.pos) throw Error("inline rule didn't increment state.pos");
						break;
					}
				} else e.pos = e.posMax;
				s || e.pos++, a[t] = e.pos;
			}
			tokenize(e) {
				let t = this.ruler.getRules(""), n = t.length, r = e.posMax, i = e.md.options.maxNesting;
				for (; e.pos < r;) {
					let a = e.pos, o = !1;
					if (e.level < i) {
						for (let r = 0; r < n; r++) if (o = t[r](e, !1)) {
							if (a >= e.pos) throw Error("inline rule didn't increment state.pos");
							break;
						}
					}
					if (o) {
						if (e.pos >= r) break;
					} else e.pending += e.src[e.pos++];
				}
				e.pending && e.pushPending();
			}
			parse(e, t, n, r) {
				let i = new this.State(e, t, n, r);
				this.tokenize(i);
				let a = this.ruler2.getRules(""), o = a.length;
				for (let e = 0; e < o; e++) a[e](i);
			}
			State = V;
		}, en = /^(vbscript|javascript|file|data):/, tn = /^data:image\/(gif|png|jpeg|webp);/, nn = [
			"http:",
			"https:",
			"mailto:"
		], rn = {
			html: !1,
			linkify: !1,
			typographer: !1,
			quotes: "“”‘’",
			maxNesting: 100
		}, an = class {
			inline = new $t();
			block = new q();
			core = new Gt();
			linkify = x();
			validateLink(e) {
				return yt(e);
			}
			normalizeLink(e) {
				return bt(e);
			}
			normalizeLinkText(e) {
				return xt(e);
			}
			helpers = { ...Kt };
			options = { ...rn };
			parse(e, t = {}) {
				if (typeof e != "string") throw TypeError("Input data should be a String");
				let n = new this.core.State(e, this, t);
				return this.core.process(n), n.tokens;
			}
			parseInline(e, t = {}) {
				let n = new this.core.State(e, this, t);
				return n.inlineMode = !0, this.core.process(n), n.tokens;
			}
		}, on = {
			options: {
				html: !0,
				xhtmlOut: !0,
				breaks: !1,
				langPrefix: "language-",
				linkify: !1,
				typographer: !1,
				quotes: "“”‘’",
				highlight: null,
				maxNesting: 20
			},
			components: {
				core: { rules: [
					"normalize",
					"block",
					"strip_references",
					"inline",
					"text_join"
				] },
				block: { rules: [
					"blockquote",
					"code",
					"fence",
					"heading",
					"hr",
					"html_block",
					"lheading",
					"list",
					"reference",
					"paragraph"
				] },
				inline: {
					rules: [
						"autolink",
						"backticks",
						"emphasis",
						"entity",
						"escape",
						"html_inline",
						"image",
						"link",
						"newline",
						"text"
					],
					rules2: [
						"balance_pairs",
						"emphasis",
						"fragments_join"
					]
				}
			}
		}, sn = {
			options: {
				...rn,
				xhtmlOut: !1,
				breaks: !1,
				langPrefix: "language-",
				highlight: null
			},
			components: {
				core: {},
				block: {},
				inline: {}
			}
		}, cn = {
			options: {
				html: !1,
				xhtmlOut: !1,
				breaks: !1,
				langPrefix: "language-",
				linkify: !1,
				typographer: !1,
				quotes: "“”‘’",
				highlight: null,
				maxNesting: 20
			},
			components: {
				core: { rules: [
					"normalize",
					"block",
					"strip_references",
					"inline",
					"text_join"
				] },
				block: { rules: ["paragraph"] },
				inline: {
					rules: ["text"],
					rules2: ["balance_pairs", "fragments_join"]
				}
			}
		}, $ = {}, $.code_inline = function(e, t, n, r, i) {
			let a = e[t];
			return `<code${i.renderAttrs(a)}>${E(a.content)}</code>`;
		}, $.code_block = function(e, t, n, r, i) {
			let a = e[t];
			return `<pre${i.renderAttrs(a)}><code>${E(e[t].content)}</code></pre>\n`;
		}, $.fence = function(e, t, n, r, i) {
			let a = e[t], o = a.info ? T(a.info).trim() : "", s = "", c = "";
			if (o) {
				let e = o.split(/(\s+)/g);
				s = e[0], c = e.slice(2).join("");
			}
			function l(e) {
				if (e.indexOf("<pre") === 0) return `${e}\n`;
				if (o) {
					let t = a.attrIndex("class"), r = a.attrs ? a.attrs.slice() : [];
					t < 0 ? r.push(["class", n.langPrefix + s]) : (r[t] = r[t].slice(), r[t][1] += ` ${n.langPrefix}${s}`);
					let o = { attrs: r };
					return `<pre><code${i.renderAttrs(o)}>${e}</code></pre>\n`;
				}
				return `<pre><code${i.renderAttrs(a)}>${e}</code></pre>\n`;
			}
			let u = (() => {
				if (!n.highlight) return E(a.content);
				let e = n.highlight(a.content, s, c, r);
				return N(e) ? e.then((e) => e || E(a.content)) : e || E(a.content);
			})();
			return N(u) ? u.then(l) : l(u);
		}, $.image = function(e, t, n, r, i) {
			let a = e[t];
			return a.attrs[a.attrIndex("alt")][1] = i.renderInlineAsText(a.children, n, r), i.renderToken(e, t, n);
		}, $.hardbreak = function(e, t, n) {
			return n.xhtmlOut ? "<br />\n" : "<br>\n";
		}, $.softbreak = function(e, t, n) {
			return n.breaks ? n.xhtmlOut ? "<br />\n" : "<br>\n" : "\n";
		}, $.text = function(e, t) {
			return E(e[t].content);
		}, $.html_block = function(e, t) {
			return e[t].content;
		}, $.html_inline = function(e, t) {
			return e[t].content;
		}, ln = class e {
			rules = Object.assign({}, $);
			constructor() {}
			renderAttrs(e) {
				let t = e.attrs;
				if (!t) return "";
				let n = t.length;
				if (n === 0) return "";
				let r = "";
				for (let e = 0; e < n; e++) r += ` ${E(t[e][0])}="${E(t[e][1])}"`;
				return r;
			}
			renderToken(e, t, n, r = {}) {
				let i = e[t], a = "";
				if (i.hidden) return "";
				let o = t - 1;
				for (; o >= 0 && e[o].hidden && e[o].nesting === 0;) o--;
				i.block && i.nesting !== -1 && o >= 0 && e[o].hidden && e[o].nesting === -1 && (a += "\n"), a += (i.nesting === -1 ? "</" : "<") + i.tag, a += this.renderAttrs(i), i.nesting === 0 && n.xhtmlOut && (a += " /");
				let s = !1;
				if (i.block && (s = !0, i.nesting === 1)) {
					let n = t + 1;
					for (; n < e.length && e[n].hidden && e[n].nesting === 0;) n++;
					if (n < e.length) {
						let t = e[n];
						(t.type === "inline" || t.hidden || t.nesting === -1 && t.tag === i.tag) && (s = !1);
					}
				}
				return a += s ? ">\n" : ">";
			}
			renderInline(e, t, n = {}) {
				let r = "", i = this.rules;
				for (let a = 0, o = e.length; a < o; a++) {
					let o = i[e[a].type];
					if (o) {
						let i = o(e, a, t, n, this);
						if (N(i)) throw Error("Renderer.renderInline: async rule detected, use renderInlineAsync()");
						r += i;
					} else r += this.renderToken(e, a, t, n);
				}
				return r;
			}
			renderInlineAsText(e, t, n = {}) {
				let r = "";
				for (let i = 0, a = e.length; i < a; i++) {
					let a = e[i];
					switch (a.type) {
						case "text":
						case "code_inline":
							r += a.content;
							break;
						case "image":
							r += this.renderInlineAsText(a.children, t, n);
							break;
						case "html_inline":
						case "html_block":
							r += a.content;
							break;
						case "softbreak":
						case "hardbreak": r += "\n";
					}
				}
				return r;
			}
			render(e, t, n = {}) {
				let r = "", i = this.rules;
				for (let a = 0, o = e.length; a < o; a++) {
					let o = e[a].type;
					if (o === "inline") r += this.renderInline(e[a].children, t, n);
					else {
						let s = i[o];
						if (s) {
							let i = s(e, a, t, n, this);
							if (N(i)) throw Error("Renderer.render: async rule detected, use renderAsync()");
							r += i;
						} else r += this.renderToken(e, a, t, n);
					}
				}
				return r;
			}
			async renderInlineAsync(t, n, r) {
				let i = this.renderInline;
				if (i !== e.prototype.renderInline && this.renderInlineAsync === e.prototype.renderInlineAsync) return i.call(this, t, n, r);
				let a = [], o = this.rules;
				for (let e = 0, i = t.length; e < i; e++) {
					let i = o[t[e].type];
					i ? a.push(Promise.resolve(i(t, e, n, r, this))) : a.push(Promise.resolve(this.renderToken(t, e, n, r)));
				}
				return (await Promise.all(a)).join("");
			}
			async renderAsync(t, n, r) {
				let i = this.render;
				if (i !== e.prototype.render && this.renderAsync === e.prototype.renderAsync) return i.call(this, t, n, r);
				let a = [], o = this.rules;
				for (let e = 0, i = t.length; e < i; e++) {
					let i = t[e], s = i.type;
					if (s === "inline") a.push(this.renderInlineAsync(i.children, n, r));
					else {
						let i = o[s];
						i ? a.push(Promise.resolve(i(t, e, n, r, this))) : a.push(Promise.resolve(this.renderToken(t, e, n, r)));
					}
				}
				return (await Promise.all(a)).join("");
			}
		}, un = {
			default: sn,
			zero: cn,
			commonmark: on
		}, dn = class extends an {
			renderer = new ln();
			utils = wt;
			options = { ...un.default.options };
			constructor(e, t) {
				super();
				let [n, r] = typeof e == "string" ? [e, t] : ["default", e];
				this.configure(n), r && this.set(r);
			}
			set(e) {
				return Object.assign(this.options, e), this;
			}
			configure(e) {
				if (typeof e == "string") {
					let t = e;
					if (e = un[t], !e) throw Error(`Wrong \`markdown-exit\` preset "${t}", check name`);
				}
				if (!e) throw Error("Wrong `markdown-exit` preset, can't be empty");
				if (e.options && (this.options = { ...e.options }), e.components) for (let t of Object.keys(e.components)) {
					let n = e.components[t];
					n.rules && this[t].ruler.enableOnly(n.rules), n.rules2 && this[t].ruler2?.enableOnly(n.rules2);
				}
				return this;
			}
			enable(e, t) {
				let n = [];
				Array.isArray(e) || (e = [e]);
				for (let t of [
					"core",
					"block",
					"inline"
				]) n = n.concat(this[t].ruler.enable(e, !0));
				n = n.concat(this.inline.ruler2.enable(e, !0));
				let r = e.filter((e) => !n.includes(e));
				if (r.length && !t) throw Error(`MarkdownExit. Failed to enable unknown rule(s): ${r}`);
				return this;
			}
			disable(e, t) {
				let n = [];
				Array.isArray(e) || (e = [e]);
				for (let t of [
					"core",
					"block",
					"inline"
				]) n = n.concat(this[t].ruler.disable(e, !0));
				n = n.concat(this.inline.ruler2.disable(e, !0));
				let r = e.filter((e) => !n.includes(e));
				if (r.length && !t) throw Error(`MarkdownExit. Failed to disable unknown rule(s): ${r}`);
				return this;
			}
			use(e, ...t) {
				return e.apply(e, [this, ...t]), this;
			}
			render(e, t = {}) {
				return this.renderer.render(this.parse(e, t), this.options, t);
			}
			renderAsync(e, t = {}) {
				return this.renderer.renderAsync(this.parse(e, t), this.options, t);
			}
			renderInline(e, t = {}) {
				return this.renderer.render(this.parseInline(e, t), this.options, t);
			}
			renderInlineAsync(e, t = {}) {
				return this.renderer.renderAsync(this.parseInline(e, t), this.options, t);
			}
			static Token = R;
			static Ruler = H;
			static Renderer = ln;
			static ParserCore = Gt;
			static StateCore = B;
			static ParserBlock = q;
			static StateBlock = z;
			static ParserInline = $t;
			static StateInline = V;
		}, ee(dn);
	})))();
}
// node_modules/.pnpm/markdown-exit@2.1.3/node_modules/markdown-exit/dist/index.js
function pn() {
	return (pn = e((() => {
		fn(), h(), b(() => new g());
	})))();
}
export { dn as n, fn as r, pn as t };
