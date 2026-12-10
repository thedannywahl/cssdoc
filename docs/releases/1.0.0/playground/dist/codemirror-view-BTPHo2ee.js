import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { C as t, S as n, T as r, _ as i, b as a, c as o, d as s, f as c, g as l, h as u, i as d, l as f, m as p, o as m, p as h, r as g, s as _, t as v, u as y, v as b, x, y as ee } from "./codemirror-state-BxyWgW5z.js";
import { n as te, t as ne } from "./style-mod-5P3FncmW.js";
import { i as re, n as ie, r as ae, t as oe } from "./w3c-keyname-BGi9zjk6.js";
import { n as se, t as ce } from "./crelt-DW0QSryH.js";
// node_modules/.pnpm/@codemirror+view@6.44.2/node_modules/@codemirror/view/dist/index.js
function le(e, t) {
	for (let n in e) n == "class" && t.class ? t.class += " " + e.class : n == "style" && t.style ? t.style += ";" + e.style : t[n] = e[n];
	return t;
}
function ue(e, t, n) {
	if (e == t) return !0;
	e ||= Mr, t ||= Mr;
	let r = Object.keys(e), i = Object.keys(t);
	if (+r.length != +i.length) return !1;
	for (let a of r) if (a != n && (i.indexOf(a) == -1 || e[a] !== t[a])) return !1;
	return !0;
}
function de(e, t) {
	for (let n = e.attributes.length - 1; n >= 0; n--) {
		let r = e.attributes[n].name;
		t[r] ?? e.removeAttribute(r);
	}
	for (let n in t) {
		let r = t[n];
		n == "style" ? e.style.cssText = r : e.getAttribute(n) != r && e.setAttribute(n, r);
	}
}
function fe(e, t, n) {
	let r = !1;
	if (t) for (let i in t) n && i in n || (r = !0, i == "style" ? e.style.cssText = "" : e.removeAttribute(i));
	if (n) for (let i in n) t && t[i] == n[i] || (r = !0, i == "style" ? e.style.cssText = n[i] : e.setAttribute(i, n[i]));
	return r;
}
function pe(e) {
	let t = Object.create(null);
	for (let n = 0; n < e.attributes.length; n++) {
		let r = e.attributes[n];
		t[r.name] = r.value;
	}
	return t;
}
function me(e, t = !1) {
	let { inclusiveStart: n, inclusiveEnd: r } = e;
	return n ??= e.inclusive, r ??= e.inclusive, {
		start: n ?? t,
		end: r ?? t
	};
}
function he(e, t) {
	return e == t || !!(e && t && e.compare(t));
}
function ge(e, t, n, r = 0) {
	let i = n.length - 1;
	i >= 0 && n[i] + r >= e ? n[i] = Math.max(n[i], t) : n.push(e, t);
}
function _e(e) {
	let t;
	return t = e.nodeType == 11 ? e.getSelection ? e : e.ownerDocument : e, t.getSelection();
}
function ve(e, t) {
	return t ? e == t || e.contains(t.nodeType == 1 ? t : t.parentNode) : !1;
}
function ye(e, t) {
	if (!t.anchorNode) return !1;
	try {
		return ve(e, t.anchorNode);
	} catch {
		return !1;
	}
}
function be(e) {
	return j(e) ? Ne(e, 0, e.nodeValue.length).getClientRects() : A(e) ? e.getClientRects() : [];
}
function xe(e, t, n, r) {
	return n ? Ce(e, t, n, r, -1) || Ce(e, t, n, r, 1) : !1;
}
function S(e) {
	for (var t = 0;; t++) if (e = e.previousSibling, !e) return t;
}
function Se(e) {
	return A(e) && /^(DIV|P|LI|UL|OL|BLOCKQUOTE|DD|DT|H\d|SECTION|PRE)$/.test(e.nodeName);
}
function Ce(e, t, n, r, i) {
	for (;;) {
		if (e == n && t == r) return !0;
		if (t == (i < 0 ? 0 : C(e))) {
			if (e.nodeName == "DIV") return !1;
			let n = e.parentNode;
			if (!n || !A(n)) return !1;
			t = S(e) + (i < 0 ? 0 : 1), e = n;
		} else if (A(e)) {
			if (e = e.childNodes[t + (i < 0 ? -1 : 0)], A(e) && (e.nodeName == "IMG" || e.nodeName == "BR" || e.contentEditable == "false")) return !1;
			t = i < 0 ? C(e) : 0;
		} else return !1;
	}
}
function C(e) {
	return j(e) ? e.nodeValue.length : e.childNodes.length;
}
function we(e, t) {
	let { left: n, right: r } = e;
	if (n == r) return e;
	let i = t ? n : r;
	return {
		left: i,
		right: i,
		top: e.top,
		bottom: e.bottom
	};
}
function Te(e, t) {
	let { left: n, right: r, top: i, bottom: a } = e;
	for (let e of t) e.left != null && (n = Math.max(n, e.left)), e.right != null && (r = Math.min(r, e.right)), e.top != null && (i = Math.max(i, e.top)), e.bottom != null && (a = Math.min(a, e.bottom));
	return {
		left: n,
		right: r,
		top: i,
		bottom: a
	};
}
function Ee(e) {
	let t = e.visualViewport;
	return t ? {
		left: 0,
		right: t.width,
		top: 0,
		bottom: t.height
	} : {
		left: 0,
		right: e.innerWidth,
		top: 0,
		bottom: e.innerHeight
	};
}
function De(e, t) {
	let n = t.width / e.offsetWidth, r = t.height / e.offsetHeight;
	return (n > .995 && n < 1.005 || !isFinite(n) || Math.abs(t.width - e.offsetWidth) < 1) && (n = 1), (r > .995 && r < 1.005 || !isFinite(r) || Math.abs(t.height - e.offsetHeight) < 1) && (r = 1), {
		scaleX: n,
		scaleY: r
	};
}
function Oe(e, t, n, r, i, a, o, s, c) {
	let l = e.ownerDocument, u = l.defaultView || window;
	for (let d = e, f = !1; d && !f;) if (A(d)) {
		let e, p = d == l.body, m = 1, h = 1, g = !0, _ = !0;
		if (p) e = Ee(u);
		else {
			let t = getComputedStyle(d);
			if (/^(fixed|sticky)$/.test(t.position) && (f = !0), (d.scrollHeight <= d.clientHeight || !/auto|scroll/.test(t.overflowY)) && (_ = !1), (d.scrollWidth <= d.clientWidth || !/auto|scroll/.test(t.overflowX)) && (g = !1), !g && !_) {
				d = d.assignedSlot || d.parentNode;
				continue;
			}
			let n = d.getBoundingClientRect();
			({scaleX: m, scaleY: h} = De(d, n)), e = {
				left: n.left,
				right: n.left + d.clientWidth * m,
				top: n.top,
				bottom: n.top + d.clientHeight * h
			};
		}
		let v = Te(e, n), y = 0, b = 0;
		if (_) {
			if (a == "nearest") t.top < v.top + s ? (b = t.top - (v.top + s), r > 0 && t.bottom > v.bottom + b && (b = t.bottom - v.bottom + s)) : t.bottom > v.bottom - s && (b = t.bottom - v.bottom + s, r < 0 && t.top - b < v.top && (b = t.top - (v.top + s)));
			else {
				let e = t.bottom - t.top, n = v.bottom - v.top;
				b = (a == "center" && e <= n ? t.top + e / 2 - n / 2 : a == "start" || a == "center" && r < 0 ? t.top - s : t.bottom - n + s) - v.top;
			}
		}
		if (g && (i == "nearest" ? t.left < v.left + o ? (y = t.left - (v.left + o), r > 0 && t.right > v.right + y && (y = t.right - v.right + o)) : t.right > v.right - o && (y = t.right - v.right + o, r < 0 && t.left < v.left + y && (y = t.left - (v.left + o))) : y = (i == "center" ? t.left + (t.right - t.left) / 2 - (v.right - v.left) / 2 : i == "start" == c ? t.left - o : t.right - (v.right - v.left) + o) - v.left), y || b) {
			if (p) u.scrollBy(y, b);
			else {
				let e = 0, n = 0;
				if (b) {
					let e = d.scrollTop;
					d.scrollTop += b / h, n = (d.scrollTop - e) * h;
				}
				if (y) {
					let t = d.scrollLeft;
					d.scrollLeft += y / m, e = (d.scrollLeft - t) * m;
				}
				t = {
					left: t.left - e,
					top: t.top - n,
					right: t.right - e,
					bottom: t.bottom - n
				}, e && Math.abs(e - y) < 1 && (i = "nearest"), n && Math.abs(n - b) < 1 && (a = "nearest");
			}
		}
		if (p) break;
		(t.top < e.top || t.bottom > e.bottom || t.left < e.left || t.right > e.right) && (t = {
			left: Math.max(t.left, e.left),
			right: Math.min(t.right, e.right),
			top: Math.max(t.top, e.top),
			bottom: Math.min(t.bottom, e.bottom)
		}), n = n.filter((e) => !d.contains(e.elt)), d = d.assignedSlot || d.parentNode;
	} else if (d.nodeType == 11) d = d.host;
	else break;
}
function ke(e, t = !0) {
	let n = e.ownerDocument, r = null, i = null;
	for (let a = e.parentNode; a && !(a == n.body || (!t || r) && i);) if (A(a)) !i && a.scrollHeight > a.clientHeight && /scroll|auto/.test(getComputedStyle(a).overflowY) && (i = a), t && !r && a.scrollWidth > a.clientWidth && /scroll|auto/.test(getComputedStyle(a).overflowX) && (r = a), a = a.assignedSlot || a.parentNode;
	else if (a.nodeType == 11) a = a.host;
	else break;
	return {
		x: r,
		y: i
	};
}
function Ae(e) {
	let t = [];
	for (let n = e; n; n = n.nodeType == 11 ? n.host : n.parentNode) A(n) && t.push({
		node: n,
		left: n.scrollLeft,
		top: n.scrollTop
	});
	return t;
}
function je(e, t = !0) {
	for (let { node: n, left: r, top: i } of e) t && n.scrollTop != i && (n.scrollTop = i), n.scrollLeft != r && (n.scrollLeft = r);
}
function Me(e) {
	if (e.setActive) return e.setActive();
	if (M) return e.focus(M);
	let t = Ae(e);
	e.focus(M == null ? { get preventScroll() {
		return M = { preventScroll: !0 }, !0;
	} } : void 0), M || (M = !1, je(t));
}
function Ne(e, t, n = t) {
	let r = Rr ||= document.createRange();
	return r.setEnd(e, n), r.setStart(e, t), r;
}
function Pe(e, t, n, r) {
	let i = {
		key: t,
		code: t,
		keyCode: n,
		which: n,
		cancelable: !0
	};
	r && ({altKey: i.altKey, ctrlKey: i.ctrlKey, shiftKey: i.shiftKey, metaKey: i.metaKey} = r);
	let a = new KeyboardEvent("keydown", i);
	a.synthetic = !0, e.dispatchEvent(a);
	let o = new KeyboardEvent("keyup", i);
	return o.synthetic = !0, e.dispatchEvent(o), a.defaultPrevented || o.defaultPrevented;
}
function Fe(e) {
	for (; e;) {
		if (e && (e.nodeType == 9 || e.nodeType == 11 && e.host)) return e;
		e = e.assignedSlot || e.parentNode;
	}
	return null;
}
function Ie(e, t) {
	let n = t.focusNode, r = t.focusOffset;
	if (!n || t.anchorNode != n || t.anchorOffset != r) return !1;
	for (r = Math.min(r, C(n));;) if (r) {
		if (!A(n)) return !1;
		let e = n.childNodes[r - 1];
		e.contentEditable == "false" ? r-- : (n = e, r = C(n));
	} else if (n == e) return !0;
	else r = S(n), n = n.parentNode;
}
function Le(e) {
	return e instanceof Window ? e.pageYOffset > Math.max(0, e.document.documentElement.scrollHeight - e.innerHeight - 4) : e.scrollTop > Math.max(1, e.scrollHeight - e.clientHeight - 4);
}
function Re(e, t) {
	for (let n = e, r = t;;) if (j(n) && r > 0) return {
		node: n,
		offset: r
	};
	else if (A(n) && r > 0) {
		if (n.contentEditable == "false") return null;
		n = n.childNodes[r - 1], r = C(n);
	} else if (n.parentNode && !Se(n)) r = S(n), n = n.parentNode;
	else return null;
}
function ze(e, t) {
	for (let n = e, r = t;;) if (j(n) && r < n.nodeValue.length) return {
		node: n,
		offset: r
	};
	else if (A(n) && r < n.childNodes.length) {
		if (n.contentEditable == "false") return null;
		n = n.childNodes[r], r = 0;
	} else if (n.parentNode && !Se(n)) r = S(n) + 1, n = n.parentNode;
	else return null;
}
function Be(e) {
	let t = [];
	for (let n = 0; n < e.length; n++) t.push(1 << e[n]);
	return t;
}
function Ve(e) {
	return e <= 247 ? Vr[e] : 1424 <= e && e <= 1524 ? 2 : 1536 <= e && e <= 1785 ? Hr[e - 1536] : 1774 <= e && e <= 2220 ? 4 : 8192 <= e && e <= 8204 ? 256 : 64336 <= e && e <= 65023 ? 4 : 1;
}
function He(e, t) {
	if (e.length != t.length) return !1;
	for (let n = 0; n < e.length; n++) {
		let r = e[n], i = t[n];
		if (r.from != i.from || r.to != i.to || r.direction != i.direction || !He(r.inner, i.inner)) return !1;
	}
	return !0;
}
function Ue(e, t, n, r, i) {
	for (let a = 0; a <= r.length; a++) {
		let o = a ? r[a - 1].to : t, s = a < r.length ? r[a].from : n, c = a ? 256 : i;
		for (let t = o, n = c, r = c; t < s; t++) {
			let i = Ve(e.charCodeAt(t));
			i == 512 ? i = n : i == 8 && r == 4 && (i = 16), L[t] = i == 4 ? 2 : i, i & 7 && (r = i), n = i;
		}
		for (let e = o, t = c, r = c; e < s; e++) {
			let i = L[e];
			if (i == 128) e < s - 1 && t == L[e + 1] && t & 24 ? i = L[e] = t : L[e] = 256;
			else if (i == 64) {
				let i = e + 1;
				for (; i < s && L[i] == 64;) i++;
				let a = e && t == 8 || i < n && L[i] == 8 ? r == 1 ? 1 : 8 : 256;
				for (let t = e; t < i; t++) L[t] = a;
				e = i - 1;
			} else i == 8 && r == 1 && (L[e] = 1);
			t = i, i & 7 && (r = i);
		}
	}
}
function We(e, t, n, r, i) {
	let a = i == 1 ? 2 : 1;
	for (let o = 0, s = 0, c = 0; o <= r.length; o++) {
		let l = o ? r[o - 1].to : t, u = o < r.length ? r[o].from : n;
		for (let t = l, n, r, o; t < u; t++) if (r = Ur[n = e.charCodeAt(t)]) {
			if (r < 0) {
				for (let e = s - 3; e >= 0; e -= 3) if (F[e + 1] == -r) {
					let n = F[e + 2], r = n & 2 ? i : n & 4 ? n & 1 ? a : i : 0;
					r && (L[t] = L[F[e]] = r), s = e;
					break;
				}
			} else if (F.length == 189) break;
			else F[s++] = t, F[s++] = n, F[s++] = c;
		} else if ((o = L[t]) == 2 || o == 1) {
			let e = o == i;
			c = +!e;
			for (let t = s - 3; t >= 0; t -= 3) {
				let n = F[t + 2];
				if (n & 2) break;
				if (e) F[t + 2] |= 2;
				else {
					if (n & 4) break;
					F[t + 2] |= 4;
				}
			}
		}
	}
}
function Ge(e, t, n, r) {
	for (let i = 0, a = r; i <= n.length; i++) {
		let o = i ? n[i - 1].to : e, s = i < n.length ? n[i].from : t;
		for (let c = o; c < s;) {
			let o = L[c];
			if (o == 256) {
				let o = c + 1;
				for (;;) if (o == s) {
					if (i == n.length) break;
					o = n[i++].to, s = i < n.length ? n[i].from : t;
				} else if (L[o] == 256) o++;
				else break;
				let l = a == 1, u = l == ((o < t ? L[o] : r) == 1) ? l ? 1 : 2 : r;
				for (let t = o, r = i, a = r ? n[r - 1].to : e; t > c;) t == a && (t = n[--r].from, a = r ? n[r - 1].to : e), L[--t] = u;
				c = o;
			} else a = o, c++;
		}
	}
}
function Ke(e, t, n, r, i, a, o) {
	let s = r % 2 ? 2 : 1;
	if (r % 2 == i % 2) for (let c = t, l = 0; c < n;) {
		let t = !0, u = !1;
		if (l == a.length || c < a[l].from) {
			let e = L[c];
			e != s && (t = !1, u = e == 16);
		}
		let d = !t && s == 1 ? [] : null, f = t ? r : r + 1, p = c;
		e: for (;;) if (l < a.length && p == a[l].from) {
			if (u) break;
			let m = a[l];
			if (!t) for (let e = m.to, t = l + 1;;) {
				if (e == n) break e;
				if (t < a.length && a[t].from == e) e = a[t++].to;
				else if (L[e] == s) break e;
				else break;
			}
			l++, d ? d.push(m) : (m.from > c && o.push(new I(c, m.from, f)), qe(e, m.direction == zr == !(f % 2) ? r : r + 1, i, m.inner, m.from, m.to, o), c = m.to), p = m.to;
		} else if (p == n || (t ? L[p] != s : L[p] == s)) break;
		else p++;
		d ? Ke(e, c, p, r + 1, i, d, o) : c < p && o.push(new I(c, p, f)), c = p;
	}
	else for (let c = n, l = a.length; c > t;) {
		let n = !0, u = !1;
		if (!l || c > a[l - 1].to) {
			let e = L[c - 1];
			e != s && (n = !1, u = e == 16);
		}
		let d = !n && s == 1 ? [] : null, f = n ? r : r + 1, p = c;
		e: for (;;) if (l && p == a[l - 1].to) {
			if (u) break;
			let m = a[--l];
			if (!n) for (let e = m.from, n = l;;) {
				if (e == t) break e;
				if (n && a[n - 1].to == e) e = a[--n].from;
				else if (L[e - 1] == s) break e;
				else break;
			}
			d ? d.push(m) : (m.to < c && o.push(new I(m.to, c, f)), qe(e, m.direction == zr == !(f % 2) ? r : r + 1, i, m.inner, m.from, m.to, o), c = m.from), p = m.from;
		} else if (p == t || (n ? L[p - 1] != s : L[p - 1] == s)) break;
		else p--;
		d ? Ke(e, p, c, r + 1, i, d, o) : p < c && o.push(new I(p, c, f)), c = p;
	}
}
function qe(e, t, n, r, i, a, o) {
	let s = t % 2 ? 2 : 1;
	Ue(e, i, a, r, s), We(e, i, a, r, s), Ge(i, a, r, s), Ke(e, i, a, t, n, r, o);
}
function Je(e, t, n) {
	if (!e) return [new I(0, 0, +(t == Br))];
	if (t == zr && !n.length && !Wr.test(e)) return Ye(e.length);
	if (n.length) for (; e.length > L.length;) L[L.length] = 256;
	let r = [], i = t == zr ? 0 : 1;
	return qe(e, i, i, n, 0, e.length, r), r;
}
function Ye(e) {
	return [new I(0, e, 0)];
}
function Xe(e, t, r, i, a) {
	if (!e.length) return null;
	let o = i.head - e.from, s;
	if (i.head == e.from && i.assoc < 0) {
		if (!a) return null;
		o = t[s = 0].side(!1, r);
	} else if (i.head == e.to && i.assoc > 0) {
		if (a) return null;
		o = t[s = t.length - 1].side(!0, r);
	} else s = I.find(t, o, i.bidiLevel ?? -1, i.assoc);
	let c = t[s], l = c.side(a, r);
	if (o == l) {
		let e = s += a ? 1 : -1;
		if (e < 0 || e >= t.length) return null;
		c = t[s = e], o = c.side(!a, r), l = c.side(a, r);
	}
	let u = n(e.text, o, c.forward(a, r));
	(u < c.from || u > c.to) && (u = l), Gr = e.text.slice(Math.min(o, u), Math.max(o, u));
	let d = s == (a ? t.length - 1 : 0) ? null : t[s + (a ? 1 : -1)];
	if (u == l) {
		if (!d) return a ? m.cursor(e.to, 1) : m.cursor(e.from, -1);
		if (d.level + +!a < c.level) return m.cursor(d.side(!a, r) + e.from, d.forward(a, r) ? 1 : -1, d.level);
	}
	return m.cursor(u + e.from, c.forward(a, r) ? -1 : 1, c.level);
}
function Ze(e, t, n) {
	for (let r = t; r < n; r++) {
		let t = Ve(e.charCodeAt(r));
		if (t == 1) return zr;
		if (t == 2 || t == 4) return Br;
	}
}
function w(e, t, n) {
	let r = e.facet(Yr);
	r.length ? r[0](t) : window.onerror && window.onerror(String(t), n, void 0, void 0, t) || (n ? console.error(n + ":", t) : console.error(t));
}
function Qe(e, t) {
	let n = e.state.facet(gi);
	if (!n.length) return n;
	let r = n.map((t) => t instanceof Function ? t(e) : t), i = [];
	return s.spans(r, t.from, t.to, {
		point() {},
		span(e, n, r, a) {
			let o = e - t.from, s = n - t.from, c = i;
			for (let e = r.length - 1; e >= 0; e--, a--) {
				let t = r[e].spec.bidiIsolate, n;
				if (a > 0 && c.length && (n = c[c.length - 1]).to == o && n.direction == t) n.to = s, c = n.inner;
				else {
					let e = {
						from: o,
						to: s,
						direction: t,
						inner: []
					};
					c.push(e), c = e.inner;
				}
			}
		}
	}), $e(t.text, i);
}
function $e(e, t) {
	for (let n of t) {
		if (n.direction == null) {
			for (let t = n.from, r = 0; t < n.to; r++) {
				let i = r < n.inner.length ? n.inner[r] : null, a = Ze(e, t, i ? i.from : n.to);
				if (a != null) {
					n.direction = a;
					break;
				}
				if (!i) break;
				t = i.to;
			}
			n.direction ??= P.LTR;
		}
		$e(e, n.inner);
	}
	return t;
}
function et(e) {
	let t = [];
	for (let n of e.state.facet(vi)) {
		let r = n(e);
		r && t.push(r);
	}
	for (let n of e.state.facet(_i)) {
		let r = n(e);
		if (r) {
			let { win: n } = e, i = 0, a = n.innerWidth, o = 0, s = n.innerHeight;
			if (e.viewState.scrollParent) {
				let t = e.viewState.scrollParent.getBoundingClientRect();
				i = Math.max(t.left, i), a = Math.min(t.right, a), o = Math.max(t.top, o), s = Math.min(t.bottom, s);
			}
			let c = { elt: e.dom };
			r.left != null && (c.left = i + r.left), r.right != null && (c.right = a - r.right), r.top != null && (c.top = o + r.top), r.bottom != null && (c.bottom = s - r.bottom), t.push(c);
		}
	}
	return t;
}
function tt(e) {
	let t = e.nextSibling;
	return e.parentNode.removeChild(e), t;
}
function nt(e) {
	let t = e.dom.lastChild;
	if (!t) return e.dom.getBoundingClientRect();
	let n = be(t);
	return n[n.length - 1] || null;
}
function rt(e, t) {
	let n = e.coordsIn(0, 1), r = t.coordsIn(0, 1);
	return n && r && r.top < n.bottom;
}
function it(e, t) {
	let n = (e) => {
		for (let r of e.children) if ((t ? r.isText() : r.length) || n(r)) return !0;
		return !1;
	};
	return n(e);
}
function at(e) {
	let t = e.isReplace ? (e.startSide < 0 ? 64 : 0) | (e.endSide > 0 ? 128 : 0) : e.startSide > 0 ? 32 : 16;
	return e.block && (t |= 256), t;
}
function ot(e, t) {
	let n = t.spec.attributes, r = t.spec.class;
	return !n && !r || (e ||= { class: "cm-line" }, n && le(n, e), r && (e.class += " " + r)), e;
}
function st(e) {
	let t = [];
	for (let n = e.parents.length; n > 1; n--) {
		let r = n == e.parents.length ? e.tile : e.parents[n].tile;
		r instanceof U && t.push(r.mark);
	}
	return t;
}
function ct(e) {
	let t = V.get(e);
	return t && t.setDOM(e.cloneNode()), e;
}
function lt(e, t) {
	let n = t?.get(e);
	if (n != 1) {
		n ?? e.destroy();
		for (let n of e.children) lt(n, t);
	}
}
function ut(e) {
	return A(e.node) && e.node.firstChild && (e.offset == 0 || e.node.childNodes[e.offset - 1].contentEditable == "false") && (e.offset == e.node.childNodes.length || e.node.childNodes[e.offset].contentEditable == "false");
}
function dt(e, t) {
	let n = e.observer.selectionRange;
	if (!n.focusNode) return null;
	let r = Re(n.focusNode, n.focusOffset), i = ze(n.focusNode, n.focusOffset), a = r || i;
	if (i && r && i.node != r.node) {
		let t = V.get(i.node);
		if (!t || t.isText() && t.text != i.node.nodeValue) a = i;
		else if (e.docView.lastCompositionAfterCursor) {
			let e = V.get(r.node);
			!e || e.isText() && e.text != r.node.nodeValue || (a = i);
		}
	}
	if (e.docView.lastCompositionAfterCursor = a != r, !a) return null;
	let o = t - a.offset;
	return {
		from: o,
		to: o + a.node.nodeValue.length,
		node: a.node
	};
}
function ft(e, t, n) {
	let r = dt(e, n);
	if (!r) return null;
	let { node: i, from: a, to: o } = r, s = i.nodeValue;
	if (/[\n\r]/.test(s) || e.state.doc.sliceString(r.from, r.to) != s) return null;
	let c = t.invertedDesc;
	return {
		range: new B(c.mapPos(a), c.mapPos(o), a, o),
		text: i
	};
}
function pt(e, t) {
	return A(e) ? (t && e.childNodes[t - 1].contentEditable == "false" ? 1 : 0) | (t < e.childNodes.length && e.childNodes[t].contentEditable == "false" ? 2 : 0) : 0;
}
function mt(e, t, n) {
	let r = new zi();
	return s.compare(e, t, n, r), r.changes;
}
function ht(e, t, n) {
	let r = new Bi();
	return s.compare(e, t, n, r), r.changes;
}
function gt(e, t) {
	for (let n = e; n && n != t; n = n.assignedSlot || n.parentNode) if (A(n) && n.contentEditable == "false") return !0;
	return !1;
}
function _t(e, t) {
	let n = !1;
	return t && e.iterChangedRanges((e, r) => {
		e < t.to && r > t.from && (n = !0);
	}), n;
}
function vt(e, t, r = 1) {
	let i = e.charCategorizer(t), a = e.doc.lineAt(t), o = t - a.from;
	if (a.length == 0) return m.cursor(t);
	o == 0 ? r = 1 : o == a.length && (r = -1);
	let s = o, c = o;
	r < 0 ? s = n(a.text, o, !1) : c = n(a.text, o);
	let l = i(a.text.slice(s, c));
	for (; s > 0;) {
		let e = n(a.text, s, !1);
		if (i(a.text.slice(e, s)) != l) break;
		s = e;
	}
	for (; c < a.length;) {
		let e = n(a.text, c);
		if (i(a.text.slice(c, e)) != l) break;
		c = e;
	}
	return m.undirectionalRange(s + a.from, c + a.from);
}
function yt(e, n, r, i, a) {
	let o = Math.round((i - n.left) * e.defaultCharacterWidth);
	if (e.lineWrapping && r.height > e.defaultLineHeight * 1.5) {
		let t = e.viewState.heightOracle.textHeight, n = Math.floor((a - r.top - (e.defaultLineHeight - t) * .5) / t);
		o += n * e.viewState.heightOracle.lineLength;
	}
	let s = e.state.sliceDoc(r.from, r.to);
	return r.from + t(s, o, e.state.tabSize);
}
function bt(e, t, n) {
	let r = e.lineBlockAt(t);
	if (Array.isArray(r.type)) {
		let e;
		for (let i of r.type) {
			if (i.from > t) break;
			if (!(i.to < t)) {
				if (i.from < t && i.to > t) return i;
				(!e || i.type == O.Text && (e.type != i.type || (n < 0 ? i.from < t : i.to > t))) && (e = i);
			}
		}
		return e || r;
	}
	return r;
}
function xt(e, t, n, r) {
	let i = bt(e, t.head, t.assoc || -1), a = !r || i.type != O.Text || !(e.lineWrapping || i.widgetLineBreaks) ? null : e.coordsAtPos(t.assoc < 0 && t.head > i.from ? t.head - 1 : t.head);
	if (a) {
		let t = e.dom.getBoundingClientRect(), r = e.textDirectionAt(i.from), o = e.posAndSideAtCoords({
			x: n == (r == P.LTR) ? t.right - 1 : t.left + 1,
			y: (a.top + a.bottom) / 2
		});
		if (o) return m.cursor(o.pos, o.assoc);
	}
	return m.cursor(n ? i.to : i.from, n ? 1 : -1);
}
function St(e, t, n, r) {
	let i = e.state.doc.lineAt(t.head), a = e.bidiSpans(i), o = e.textDirectionAt(i.from);
	for (let s = t, c = null;;) {
		let t = Xe(i, a, o, s, n), l = Gr;
		if (!t) {
			if (i.number == (n ? e.state.doc.lines : 1)) return s;
			l = "\n", i = e.state.doc.line(i.number + (n ? 1 : -1)), a = e.bidiSpans(i), t = n ? m.cursor(i.from, -1) : m.cursor(i.to, 1);
		}
		if (!c) {
			if (!r) return t;
			c = r(l);
		} else if (!c(l)) return s;
		s = t;
	}
}
function Ct(e, t, n) {
	let r = e.state.charCategorizer(t), i = r(n);
	return (e) => {
		let t = r(e);
		return i == d.Space && (i = t), i == t;
	};
}
function wt(e, t, n, r) {
	let i = t.head, a = n ? 1 : -1;
	if (i == (n ? e.state.doc.length : 0)) return m.cursor(i, t.assoc);
	let o = t.goalColumn, s, c = e.contentDOM.getBoundingClientRect(), l = e.coordsAtPos(i, t.assoc || ((t.empty ? n : t.head == t.from) ? 1 : -1)), u = e.documentTop;
	if (l) o ??= l.left - c.left, s = a < 0 ? l.top : l.bottom;
	else {
		let t = e.viewState.lineBlockAt(i);
		o ??= Math.min(c.right - c.left, e.defaultCharacterWidth * (i - t.from)), s = (a < 0 ? t.top : t.bottom) + u;
	}
	let d = c.left + o, f = e.viewState.heightOracle.textHeight >> 1, p = r ?? f;
	for (let t = 0;; t += f) {
		let r = s + (p + t) * a, i = Ot(e, {
			x: d,
			y: r
		}, !1, a);
		if (n ? r > c.bottom : r < c.top) return m.cursor(i.pos, i.assoc);
		let l = e.coordsAtPos(i.pos, i.assoc), u = l ? (l.top + l.bottom) / 2 : 0;
		if (!l || (n ? u > s : u < s)) return m.cursor(i.pos, i.assoc, void 0, o);
	}
}
function Tt(e, t, n) {
	for (;;) {
		let r = 0;
		for (let i of e) i.between(t - 1, t + 1, (e, i, a) => {
			if (t > e && t < i) {
				let a = r || n || (t - e < i - t ? -1 : 1);
				t = a < 0 ? e : i, r = a;
			}
		});
		if (!r) return t;
	}
}
function Et(e, t) {
	let n = null;
	for (let r = 0; r < t.ranges.length; r++) {
		let i = t.ranges[r], a = null;
		if (i.empty) {
			let t = Tt(e, i.from, 0);
			t != i.from && (a = m.cursor(t, -1));
		} else {
			let t = Tt(e, i.from, -1), n = Tt(e, i.to, 1);
			(t != i.from || n != i.to) && (a = i.undirectional ? m.undirectionalRange(i.from, i.to) : m.range(i.from == i.anchor ? t : n, i.from == i.head ? t : n));
		}
		a && (n ||= t.ranges.slice(), n[r] = a);
	}
	return n ? m.create(n, t.mainIndex) : t;
}
function Dt(e, t, n) {
	let r = Tt(e.state.facet(hi).map((t) => t(e)), n.from, t.head > n.from ? -1 : 1);
	return r == n.from ? n : m.cursor(r, r < n.from ? 1 : -1);
}
function Ot(e, t, n, r) {
	let i = e.contentDOM.getBoundingClientRect(), a = i.top + e.viewState.paddingTop, { x: o, y: s } = t, c = s - a, l;
	for (;;) {
		if (c < 0) return new W(0, 1);
		if (c > e.viewState.docHeight) return new W(e.state.doc.length, -1);
		if (l = e.elementAtHeight(c), r == null) break;
		if (l.type == O.Text) {
			if (r < 0 ? l.to < e.viewport.from : l.from > e.viewport.to) break;
			let t = e.docView.coordsAt(r < 0 ? l.from : l.to, r > 0 ? -1 : 1);
			if (t && (r < 0 ? t.top <= c + a : t.bottom >= c + a)) break;
		}
		let t = e.viewState.heightOracle.textHeight / 2;
		c = r > 0 ? l.bottom + t : l.top - t;
	}
	if (e.viewport.from >= l.to || e.viewport.to <= l.from) {
		if (n) return null;
		if (l.type == O.Text) {
			let t = yt(e, i, l, o, s);
			return new W(t, t == l.from ? 1 : -1);
		}
	}
	if (l.type != O.Text) return c < (l.top + l.bottom) / 2 ? new W(l.from, 1) : new W(l.to, -1);
	let u = e.docView.lineAt(l.from, 2);
	return u && u.length == l.length || (u = e.docView.lineAt(l.from, -2)), new Hi(e, o, s, e.textDirectionAt(l.from)).scanTile(u, l.from);
}
function kt(e, t, n) {
	for (;;) {
		if (!t || n < C(t)) return !1;
		if (t == e) return !0;
		n = S(t) + 1, t = t.parentNode;
	}
}
function At(e, t) {
	let n;
	for (let r = e.nextSibling; r && e != t; r = r.nextSibling) {
		let t = V.get(e);
		if (!t?.isWidget()) return !1;
		t && (n ||= []).push(t);
	}
	if (n) {
		for (let e of n) if (e.overrideDOMText?.length) return !1;
	}
	return !0;
}
function jt(e, t, n) {
	let r = null, i = null, a = (e, o) => {
		for (let s = 0; s < e.children.length && !i; s++) {
			let c = e.children[s], l = o + c.length;
			c.dom.parentNode == e.dom && (l < t ? r = c : o > n ? i = c : (o < t || l > n) && a(c, o)), o = l + c.breakAfter;
		}
	};
	return a(e, 0), {
		from: r ? r.posAtEnd + r.breakAfter : 0,
		to: i ? i.posAtStart : e.length,
		startDOM: r ? r.dom : null,
		endDOM: i ? i.dom : null
	};
}
function Mt(e, t) {
	let n, { newSel: r } = t, { state: i } = e, a = i.selection.main, o = e.inputState.lastKeyTime > Date.now() - 100 ? e.inputState.lastKeyCode : -1;
	if (t.bounds) {
		let { from: e, to: r } = t.bounds, s = a.from, c = null;
		(o === 8 || E.android && t.text.length < r - e) && (s = a.to, c = "end");
		let u = i.doc.sliceString(e, r, Ui), d, f;
		!a.empty && a.from >= e && a.to <= r && (t.typeOver || u != t.text) && u.slice(0, a.from - e) == t.text.slice(0, a.from - e) && u.slice(a.to - e) == t.text.slice(d = t.text.length - (u.length - (a.to - e))) ? n = {
			from: a.from,
			to: a.to,
			insert: l.of(t.text.slice(a.from - e, d).split(Ui))
		} : (f = Ft(u, t.text, s - e, c)) && (E.chrome && o == 13 && f.toB == f.from + 2 && t.text.slice(f.from, f.toB) == "￿￿" && f.toB--, n = {
			from: e + f.from,
			to: e + f.toA,
			insert: l.of(t.text.slice(f.from, f.toB).split(Ui))
		});
	} else r && (!e.hasFocus && i.facet(R) || Rt(r, a)) && (r = null);
	if (!n && !r) return !1;
	if ((E.mac || E.android) && n && n.from == n.to && n.from == a.head - 1 && /^\. ?$/.test(n.insert.toString()) && e.contentDOM.getAttribute("autocorrect") == "off" ? (r && n.insert.length == 2 && (r = m.single(r.main.anchor - 1, r.main.head - 1)), n = {
		from: n.from,
		to: n.to,
		insert: l.of([n.insert.toString().replace(".", " ")])
	}) : i.doc.lineAt(a.from).to < a.to && e.docView.lineHasWidget(a.to) && e.inputState.insertingTextAt > Date.now() - 50 ? n = {
		from: a.from,
		to: a.to,
		insert: i.toText(e.inputState.insertingText)
	} : E.chrome && n && n.from == n.to && n.from == a.head && n.insert.toString() == "\n " && e.lineWrapping && (r &&= m.single(r.main.anchor - 1, r.main.head - 1), n = {
		from: a.from,
		to: a.to,
		insert: l.of([" "])
	}), n) return Nt(e, n, r, o);
	if (r && !Rt(r, a)) {
		let t = !1, n = "select";
		return e.inputState.lastSelectionTime > Date.now() - 50 && (e.inputState.lastSelectionOrigin == "select" && (t = !0), n = e.inputState.lastSelectionOrigin, n == "select.pointer" && (r = Et(i.facet(hi).map((t) => t(e)), r))), e.dispatch({
			selection: r,
			scrollIntoView: t,
			userEvent: n
		}), !0;
	}
	return !1;
}
function Nt(e, t, n, r = -1) {
	if (E.ios && e.inputState.flushIOSKey(t)) return !0;
	let i = e.state.selection.main;
	if (E.android && (t.to == i.to && (t.from == i.from || t.from == i.from - 1 && e.state.sliceDoc(t.from, i.from) == " ") && t.insert.length == 1 && t.insert.lines == 2 && Pe(e.contentDOM, "Enter", 13) || (t.from == i.from - 1 && t.to == i.to && t.insert.length == 0 || r == 8 && t.insert.length < t.to - t.from && t.to > i.head) && Pe(e.contentDOM, "Backspace", 8) || t.from == i.from && t.to == i.to + 1 && t.insert.length == 0 && Pe(e.contentDOM, "Delete", 46))) return !0;
	let a = t.insert.toString();
	e.inputState.composing >= 0 && e.inputState.composing++;
	let o, s = () => o ||= Pt(e, t, n);
	return e.state.facet(Zr).some((n) => n(e, t.from, t.to, a, s)) || e.dispatch(s()), !0;
}
function Pt(e, t, n) {
	let r, i = e.state, a = i.selection.main, o = -1;
	if (t.from == t.to && t.from < a.from || t.from > a.to) {
		let n = t.from < a.from ? -1 : 1, r = n < 0 ? a.from : a.to, s = Tt(i.facet(hi).map((t) => t(e)), r, n);
		t.from == s && (o = s);
	}
	if (o > -1) r = {
		changes: t,
		selection: m.cursor(t.from + t.insert.length, -1)
	};
	else if (t.from >= a.from && t.to <= a.to && t.to - t.from >= (a.to - a.from) / 3 && (!n || n.main.empty && n.main.from == t.from + t.insert.length) && e.inputState.composing < 0) {
		let n = a.from < t.from ? i.sliceDoc(a.from, t.from) : "", o = a.to > t.to ? i.sliceDoc(t.to, a.to) : "";
		r = i.replaceSelection(e.state.toText(n + t.insert.sliceString(0, void 0, e.state.lineBreak) + o));
	} else {
		let o = i.changes(t), s = n && n.main.to <= o.newLength ? n.main : void 0;
		if (i.selection.ranges.length > 1 && (e.inputState.composing >= 0 || e.inputState.compositionPendingChange) && t.to <= a.to + 10 && t.to >= a.to - 10) {
			let c = e.state.sliceDoc(t.from, t.to), l, u = n && dt(e, n.main.head);
			if (u) {
				let e = t.insert.length - (t.to - t.from);
				l = {
					from: u.from,
					to: u.to - e
				};
			} else l = e.state.doc.lineAt(a.head);
			let d = a.to - t.to;
			r = i.changeByRange((n) => {
				if (n.from == a.from && n.to == a.to) return {
					changes: o,
					range: s || n.map(o)
				};
				let r = n.to - d, u = r - c.length;
				if (e.state.sliceDoc(u, r) != c || r >= l.from && u <= l.to) return { range: n };
				let f = i.changes({
					from: u,
					to: r,
					insert: t.insert
				}), p = n.to - a.to;
				return {
					changes: f,
					range: s ? m.range(Math.max(0, s.anchor + p), Math.max(0, s.head + p)) : n.map(f)
				};
			});
		} else r = {
			changes: o,
			selection: s && i.selection.replaceRange(s)
		};
	}
	let s = "input.type";
	return (e.composing || e.inputState.compositionPendingChange && e.inputState.compositionEndedAt > Date.now() - 50) && (e.inputState.compositionPendingChange = !1, s += ".compose", e.inputState.compositionFirstChange && (s += ".start", e.inputState.compositionFirstChange = !1)), i.update(r, {
		userEvent: s,
		scrollIntoView: !0
	});
}
function Ft(e, t, n, r) {
	let i = Math.min(e.length, t.length), a = 0;
	for (; a < i && e.charCodeAt(a) == t.charCodeAt(a);) a++;
	if (a == i && e.length == t.length) return null;
	let o = e.length, s = t.length;
	for (; o > 0 && s > 0 && e.charCodeAt(o - 1) == t.charCodeAt(s - 1);) o--, s--;
	if (r == "end") {
		let e = Math.max(0, a - Math.min(o, s));
		n -= o + e - a;
	}
	if (o < a && e.length < t.length) {
		let e = n <= a && n >= o ? a - n : 0;
		a -= e, s = a + (s - o), o = a;
	} else if (s < a) {
		let e = n <= a && n >= s ? a - n : 0;
		a -= e, o = a + (o - s), s = a;
	}
	return {
		from: a,
		toA: o,
		toB: s
	};
}
function It(e) {
	let t = [];
	if (e.root.activeElement != e.contentDOM) return t;
	let { anchorNode: n, anchorOffset: r, focusNode: i, focusOffset: a } = e.observer.selectionRange;
	return n && (t.push(new Gi(n, r)), (i != n || a != r) && t.push(new Gi(i, a))), t;
}
function Lt(e, t) {
	if (e.length == 0) return null;
	let n = e[0].pos, r = e.length == 2 ? e[1].pos : n;
	return n < 0 || r < 0 ? null : n == r ? m.create([m.cursor(r + t, -1)]) : m.single(n + t, r + t);
}
function Rt(e, t) {
	return t.head == e.main.head && t.anchor == e.main.anchor;
}
function zt(e) {
	return e.visualViewport ? e.visualViewport.height * e.visualViewport.scale / e.document.documentElement.clientHeight < .85 : !1;
}
function Bt(e, t) {
	return (n, r) => {
		try {
			return t.call(e, r, n);
		} catch (e) {
			w(n.state, e);
		}
	};
}
function Vt(e) {
	let t = Object.create(null);
	function n(e) {
		return t[e] || (t[e] = {
			observers: [],
			handlers: []
		});
	}
	for (let t of e) {
		let e = t.spec, r = e && e.plugin.domEventHandlers, i = e && e.plugin.domEventObservers;
		if (r) for (let e in r) {
			let i = r[e];
			i && n(e).handlers.push(Bt(t.value, i));
		}
		if (i) for (let e in i) {
			let r = i[e];
			r && n(e).observers.push(Bt(t.value, r));
		}
	}
	for (let e in G) n(e).handlers.push(G[e]);
	for (let e in K) n(e).observers.push(K[e]);
	return t;
}
function Ht(e) {
	return Math.max(0, e) * .7 + 8;
}
function Ut(e, t) {
	return Math.max(Math.abs(e.clientX - t.clientX), Math.abs(e.clientY - t.clientY));
}
function Wt(e, t) {
	let n = e.state.facet(Kr);
	return n.length ? n[0](t) : E.mac ? t.metaKey : t.ctrlKey;
}
function Gt(e, t) {
	let n = e.state.facet(qr);
	return n.length ? n[0](t) : E.mac ? !t.altKey : !t.ctrlKey;
}
function Kt(e, t) {
	let { main: n } = e.state.selection;
	if (n.empty) return !1;
	let r = _e(e.root);
	if (!r || r.rangeCount == 0) return !0;
	let i = r.getRangeAt(0).getClientRects();
	for (let e = 0; e < i.length; e++) {
		let n = i[e];
		if (n.left <= t.clientX && n.right >= t.clientX && n.top <= t.clientY && n.bottom >= t.clientY) return !0;
	}
	return !1;
}
function qt(e, t) {
	if (!t.bubbles) return !0;
	if (t.defaultPrevented) return !1;
	for (let n = t.target, r; n != e.contentDOM; n = n.parentNode) if (!n || n.nodeType == 11 || (r = V.get(n)) && r.isWidget() && !r.isHidden && r.widget.ignoreEvent(t)) return !1;
	return !0;
}
function Jt(e) {
	let t = e.dom.parentNode;
	if (!t) return;
	let n = t.appendChild(document.createElement("textarea"));
	n.style.cssText = "position: fixed; left: -10000px; top: 10px", n.focus(), setTimeout(() => {
		e.focus(), n.remove(), Xt(e, n.value);
	}, 50);
}
function Yt(e, t, n) {
	for (let r of e.facet(t)) n = r(n, e);
	return n;
}
function Xt(e, t) {
	t = Yt(e.state, $r, t);
	let { state: n } = e, r, i = 1, a = n.toText(t), o = a.lines == n.selection.ranges.length;
	if (ia != null && n.selection.ranges.every((e) => e.empty) && ia == a.toString()) {
		let e = -1;
		r = n.changeByRange((r) => {
			let s = n.doc.lineAt(r.from);
			if (s.from == e) return { range: r };
			e = s.from;
			let c = n.toText((o ? a.line(i++).text : t) + n.lineBreak);
			return {
				changes: {
					from: s.from,
					insert: c
				},
				range: m.cursor(r.from + c.length, -1)
			};
		});
	} else r = o ? n.changeByRange((e) => {
		let t = a.line(i++);
		return {
			changes: {
				from: e.from,
				to: e.to,
				insert: t.text
			},
			range: m.cursor(e.from + t.length, -1)
		};
	}) : n.replaceSelection(a);
	e.dispatch(r, {
		userEvent: "input.paste",
		scrollIntoView: !0
	});
}
function Zt(e, t, n, r) {
	if (r == 1) return m.cursor(t, n);
	if (r == 2) return vt(e.state, t, n);
	{
		let r = e.docView.lineAt(t, n), i = e.state.doc.lineAt(r ? r.posAtEnd : t), a = r ? r.posAtStart : i.from, o = r ? r.posAtEnd : i.to;
		return o < e.state.doc.length && o == i.to && o++, m.undirectionalRange(a, o);
	}
}
function Qt(e) {
	if (!ea) return e.detail;
	let t = ta, n = ra;
	return ta = e, ra = Date.now(), na = !t || n > Date.now() - 400 && Math.abs(t.clientX - e.clientX) < 2 && Math.abs(t.clientY - e.clientY) < 2 ? (na + 1) % 3 : 1;
}
function $t(e, t) {
	let n = e.posAndSideAtCoords({
		x: t.clientX,
		y: t.clientY
	}, !1), r = Qt(t), i = e.state.selection;
	return {
		update(e) {
			e.docChanged && (n.pos = e.changes.mapPos(n.pos), i = i.map(e.changes));
		},
		get(t, a, o) {
			let s = e.posAndSideAtCoords({
				x: t.clientX,
				y: t.clientY
			}, !1), c, l = Zt(e, s.pos, s.assoc, r);
			if (n.pos != s.pos && !a) {
				let t = Zt(e, n.pos, n.assoc, r), i = Math.min(t.from, l.from), a = Math.max(t.to, l.to);
				l = i < l.from ? m.range(i, a, l.assoc) : m.range(a, i, l.assoc);
			}
			return a ? i.replaceRange(i.main.extend(l.from, l.to, l.assoc)) : o && r == 1 && i.ranges.length > 1 && (c = en(i, s.pos)) ? c : o ? i.addRange(l) : m.create([l]);
		}
	};
}
function en(e, t) {
	for (let n = 0; n < e.ranges.length; n++) {
		let { from: r, to: i } = e.ranges[n];
		if (r <= t && i >= t) return m.create(e.ranges.slice(0, n).concat(e.ranges.slice(n + 1)), e.mainIndex == n ? 0 : e.mainIndex - +(e.mainIndex > n));
	}
	return null;
}
function tn(e, t, n, r) {
	if (n = Yt(e.state, $r, n), !n) return;
	let i = e.posAtCoords({
		x: t.clientX,
		y: t.clientY
	}, !1), { draggedContent: a } = e.inputState, o = r && a && Gt(e, t) ? {
		from: a.from,
		to: a.to
	} : null, s = {
		from: i,
		insert: n
	}, c = e.state.changes(o ? [o, s] : s);
	e.focus(), e.dispatch({
		changes: c,
		selection: {
			anchor: c.mapPos(i, -1),
			head: c.mapPos(i, 1)
		},
		userEvent: o ? "move.drop" : "input.drop"
	}), e.inputState.draggedContent = null;
}
function nn(e, t) {
	let n = e.dom.parentNode;
	if (!n) return;
	let r = n.appendChild(document.createElement("textarea"));
	r.style.cssText = "position: fixed; left: -10000px; top: 10px", r.value = t, r.focus(), r.selectionEnd = t.length, r.selectionStart = 0, setTimeout(() => {
		r.remove(), e.focus();
	}, 50);
}
function rn(e) {
	let t = [], n = [], r = !1;
	for (let r of e.selection.ranges) r.empty || (t.push(e.sliceDoc(r.from, r.to)), n.push(r));
	if (!t.length) {
		let i = -1;
		for (let { from: r } of e.selection.ranges) {
			let a = e.doc.lineAt(r);
			a.number > i && (t.push(a.text), n.push({
				from: a.from,
				to: Math.min(e.doc.length, a.to + 1)
			})), i = a.number;
		}
		r = !0;
	}
	return {
		text: Yt(e, ei, t.join(e.lineBreak)),
		ranges: n,
		linewise: r
	};
}
function an(e, t) {
	let n = [];
	for (let r of e.facet(Qr)) {
		let i = r(e, t);
		i && n.push(i);
	}
	return n.length ? e.update({
		effects: n,
		annotations: aa.of(!0)
	}) : null;
}
function on(e) {
	setTimeout(() => {
		let t = e.hasFocus;
		if (t != e.inputState.notifiedFocused) {
			let n = an(e.state, t);
			n ? e.dispatch(n) : e.update([]);
		}
	}, 10);
}
function sn(e) {
	sa.has(e) || (sa.add(e), e.addEventListener("copy", () => {}), e.addEventListener("cut", () => {}));
}
function cn() {
	la = !1;
}
function ln(e, t) {
	return e == t ? e : (e.constructor != t.constructor && (la = !0), t);
}
function un(e, t) {
	let n, r;
	e[t] == null && (n = e[t - 1]) instanceof ha && (r = e[t + 1]) instanceof ha && e.splice(t - 1, 3, new ha(n.length + 1 + r.length));
}
function dn(e, t, n) {
	let r = new ya();
	return s.compare(e, t, n, r, 0), r.changes;
}
function fn(e, t) {
	let n = e.getBoundingClientRect(), r = e.ownerDocument, i = r.defaultView || window, a = Math.max(0, n.left), o = Math.min(i.innerWidth, n.right), s = Math.max(0, n.top), c = Math.min(i.innerHeight, n.bottom);
	for (let t = e.parentNode; t && t != r.body;) if (A(t)) {
		let n = window.getComputedStyle(t);
		if ((t.scrollHeight > t.clientHeight || t.scrollWidth > t.clientWidth) && n.overflow != "visible") {
			let n = t.getBoundingClientRect();
			a = Math.max(a, n.left), o = Math.min(o, n.right), s = Math.max(s, n.top), c = Math.min(t == e.parentNode ? i.innerHeight : c, n.bottom);
		}
		t = n.position == "absolute" || n.position == "fixed" ? t.offsetParent : t.parentNode;
	} else if (t.nodeType == 11) t = t.host;
	else break;
	return {
		left: a - n.left,
		right: Math.max(a, o) - n.left,
		top: s - (n.top + t),
		bottom: Math.max(s, c) - (n.top + t)
	};
}
function pn(e) {
	let t = e.getBoundingClientRect(), n = e.ownerDocument.defaultView || window;
	return t.left < n.innerWidth && t.right > 0 && t.top < n.innerHeight && t.bottom > 0;
}
function mn(e, t) {
	let n = e.getBoundingClientRect();
	return {
		left: 0,
		right: n.right - n.left,
		top: t,
		bottom: n.bottom - (n.top + t)
	};
}
function hn(e, t, n) {
	let r = [], i = e, a = 0;
	return s.spans(n, e, t, {
		span() {},
		point(e, t) {
			e > i && (r.push({
				from: i,
				to: e
			}), a += e - i), i = t;
		}
	}, 20), i < t && (r.push({
		from: i,
		to: t
	}), a += t - i), {
		total: a,
		ranges: r
	};
}
function gn({ total: e, ranges: t }, n) {
	if (n <= 0) return t[0].from;
	if (n >= 1) return t[t.length - 1].to;
	let r = Math.floor(e * n);
	for (let e = 0;; e++) {
		let { from: n, to: i } = t[e], a = i - n;
		if (r <= a) return n + r;
		r -= a;
	}
}
function _n(e, t) {
	let n = 0;
	for (let { from: r, to: i } of e.ranges) {
		if (t <= i) {
			n += t - r;
			break;
		}
		n += i - r;
	}
	return n / e.total;
}
function vn(e, t) {
	for (let n of e) if (t(n)) return n;
}
function yn(e) {
	let t = e.facet(fi).filter((e) => typeof e != "function"), n = e.facet(mi).filter((e) => typeof e != "function");
	return n.length && t.push(s.join(n)), t;
}
function bn(e, t) {
	if (t.scale == 1) return e;
	let n = t.toDOM(e.top), r = t.toDOM(e.bottom);
	return new q(e.from, e.length, n, r - n, Array.isArray(e._content) ? e._content.map((e) => bn(e, t)) : e._content);
}
function xn(e, t, n) {
	return new ne(t, { finish(t) {
		return /&/.test(t) ? t.replace(/&\w*/, (t) => {
			if (t == "&") return e;
			if (!n || !n[t]) throw RangeError(`Unsupported selector: ${t}`);
			return n[t];
		}) : e + " " + t;
	} });
}
function Sn(e, t, n) {
	for (; t;) {
		let r = V.get(t);
		if (r && r.parent == e) return r;
		let i = t.parentNode;
		t = i == e.dom ? n > 0 ? t.nextSibling : t.previousSibling : i;
	}
	return null;
}
function Cn(e, t) {
	let n = t.startContainer, r = t.startOffset, i = t.endContainer, a = t.endOffset, o = e.docView.domAtPos(e.state.selection.main.anchor, 1);
	return xe(o.node, o.offset, i, a) && ([n, r, i, a] = [
		i,
		a,
		n,
		r
	]), {
		anchorNode: n,
		anchorOffset: r,
		focusNode: i,
		focusOffset: a
	};
}
function wn(e, t) {
	if (t.getComposedRanges) {
		let n = t.getComposedRanges(e.root)[0];
		if (n) return Cn(e, n);
	}
	let n = null;
	function r(e) {
		e.preventDefault(), e.stopImmediatePropagation(), n = e.getTargetRanges()[0];
	}
	return e.contentDOM.addEventListener("beforeinput", r, !0), e.dom.ownerDocument.execCommand("indent"), e.contentDOM.removeEventListener("beforeinput", r, !0), n ? Cn(e, n) : null;
}
function Tn(e, t, n) {
	for (let r = e.state.facet(t), i = r.length - 1; i >= 0; i--) {
		let t = r[i], a = typeof t == "function" ? t(e) : t;
		a && le(a, n);
	}
	return n;
}
function En(e, t) {
	let n = e.split(/-(?!$)/), r = n[n.length - 1];
	r == "Space" && (r = " ");
	let i, a, o, s;
	for (let e = 0; e < n.length - 1; ++e) {
		let r = n[e];
		if (/^(cmd|meta|m)$/i.test(r)) s = !0;
		else if (/^a(lt)?$/i.test(r)) i = !0;
		else if (/^(c|ctrl|control)$/i.test(r)) a = !0;
		else if (/^s(hift)?$/i.test(r)) o = !0;
		else if (/^mod$/i.test(r)) t == "mac" ? s = !0 : a = !0;
		else throw Error("Unrecognized modifier name: " + r);
	}
	return i && (r = "Alt-" + r), a && (r = "Ctrl-" + r), s && (r = "Meta-" + r), o && (r = "Shift-" + r), r;
}
function Dn(e, t, n) {
	return t.altKey && (e = "Alt-" + e), t.ctrlKey && (e = "Ctrl-" + e), t.metaKey && (e = "Meta-" + e), n !== !1 && t.shiftKey && (e = "Shift-" + e), e;
}
function On(e) {
	let t = e.facet(Ha), n = Ua.get(t);
	return n || Ua.set(t, n = An(t.reduce((e, t) => e.concat(t), []))), n;
}
function kn(e, t, n) {
	return jn(On(e.state), t, e, n);
}
function An(e, t = Ba) {
	let n = Object.create(null), r = Object.create(null), i = (e, t) => {
		let n = r[e];
		if (n == null) r[e] = t;
		else if (n != t) throw Error("Key binding " + e + " is used both as a regular binding and as a multi-stroke prefix");
	}, a = (e, r, a, o, s) => {
		let c = n[e] || (n[e] = Object.create(null)), l = r.split(/ (?!$)/).map((e) => En(e, t));
		for (let t = 1; t < l.length; t++) {
			let n = l.slice(0, t).join(" ");
			i(n, !0), c[n] || (c[n] = {
				preventDefault: !0,
				stopPropagation: !1,
				run: [(t) => {
					let r = Q = {
						view: t,
						prefix: n,
						scope: e
					};
					return setTimeout(() => {
						Q == r && (Q = null);
					}, Wa), !0;
				}]
			});
		}
		let u = l.join(" ");
		i(u, !1);
		let d = c[u] || (c[u] = {
			preventDefault: !1,
			stopPropagation: !1,
			run: (c._any?.run)?.slice() || []
		});
		a && d.run.push(a), o && (d.preventDefault = !0), s && (d.stopPropagation = !0);
	};
	for (let r of e) {
		let e = r.scope ? r.scope.split(" ") : ["editor"];
		if (r.any) for (let t of e) {
			let e = n[t] || (n[t] = Object.create(null));
			e._any ||= {
				preventDefault: !1,
				stopPropagation: !1,
				run: []
			};
			let { any: i } = r;
			for (let t in e) e[t].run.push((e) => i(e, Ga));
		}
		let i = r[t] || r.key;
		if (i) for (let t of e) a(t, i, r.run, r.preventDefault, r.stopPropagation), r.shift && a(t, "Shift-" + i, r.shift, r.preventDefault, r.stopPropagation);
	}
	return n;
}
function jn(e, t, n, r) {
	Ga = t;
	let i = ae(t), a = b(i, 0), o = ee(a) == i.length && i != " ", s = "", c = !1, l = !1, u = !1;
	Q && Q.view == n && Q.scope == r && (s = Q.prefix + " ", Xi.indexOf(t.keyCode) < 0 && (l = !0, Q = null));
	let d = /* @__PURE__ */ new Set(), f = (e) => {
		if (e) {
			for (let t of e.run) if (!d.has(t) && (d.add(t), t(n))) return e.stopPropagation && (u = !0), !0;
			e.preventDefault && (e.stopPropagation && (u = !0), l = !0);
		}
		return !1;
	}, p = e[r], m, h;
	return p && (f(p[s + Dn(i, t, !o)]) ? c = !0 : o && (t.altKey || t.metaKey || t.ctrlKey) && !(E.windows && t.ctrlKey && t.altKey) && !(E.mac && t.altKey && !(t.ctrlKey || t.metaKey)) && (m = oe[t.keyCode]) && m != i ? (f(p[s + Dn(m, t, !0)]) || t.shiftKey && (h = re[t.keyCode]) != i && h != m && f(p[s + Dn(h, t, !1)])) && (c = !0) : o && t.shiftKey && f(p[s + Dn(i, t, !0)]) && (c = !0), !c && f(p._any) && (c = !0)), l && (c = !0), c && u && t.stopPropagation(), Ga = null, c;
}
function Mn(e) {
	let t = e.scrollDOM.getBoundingClientRect();
	return {
		left: (e.textDirection == P.LTR ? t.left : t.right - e.scrollDOM.clientWidth * e.scaleX) - e.scrollDOM.scrollLeft * e.scaleX,
		top: t.top - e.scrollDOM.scrollTop * e.scaleY
	};
}
function Nn(e, t, n, r) {
	let i = e.coordsAtPos(t, n * 2);
	if (!i) return r;
	let a = e.dom.getBoundingClientRect(), o = (i.top + i.bottom) / 2, s = e.posAtCoords({
		x: a.left + 1,
		y: o
	}), c = e.posAtCoords({
		x: a.right - 1,
		y: o
	});
	return s == null || c == null ? r : {
		from: Math.max(r.from, Math.min(s, c)),
		to: Math.min(r.to, Math.max(s, c))
	};
}
function Pn(e, t, n) {
	if (n.to <= e.viewport.from || n.from >= e.viewport.to) return [];
	let r = Math.max(n.from, e.viewport.from), i = Math.min(n.to, e.viewport.to), a = e.textDirection == P.LTR, o = e.contentDOM, s = o.getBoundingClientRect(), c = Mn(e), l = o.querySelector(".cm-line"), u = l && window.getComputedStyle(l), d = s.left + (u ? parseInt(u.paddingLeft) + Math.min(0, parseInt(u.textIndent)) : 0), f = s.right - (u ? parseInt(u.paddingRight) : 0), p = bt(e, r, 1), m = bt(e, i, -1), h = p.type == O.Text ? p : null, g = m.type == O.Text ? m : null;
	if (h && (e.lineWrapping || p.widgetLineBreaks) && (h = Nn(e, r, 1, h)), g && (e.lineWrapping || m.widgetLineBreaks) && (g = Nn(e, i, -1, g)), h && g && h.from == g.from && h.to == g.to) return v(y(n.from, n.to, h));
	{
		let t = h ? y(n.from, null, h) : b(p, !1), r = g ? y(null, n.to, g) : b(m, !0), i = [];
		return (h || p).to < (g || m).from - (h && g ? 1 : 0) || p.widgetLineBreaks > 1 && t.bottom + e.defaultLineHeight / 2 < r.top ? i.push(_(d, t.bottom, f, r.top)) : t.bottom < r.top && e.elementAtHeight((t.bottom + r.top) / 2).type == O.Text && (t.bottom = r.top = (t.bottom + r.top) / 2), v(t).concat(i).concat(v(r));
	}
	function _(e, n, r, i) {
		return new Ka(t, e - c.left, n - c.top, Math.max(0, r - e), i - n);
	}
	function v({ top: e, bottom: t, horizontal: n }) {
		let r = [];
		for (let i = 0; i < n.length; i += 2) r.push(_(n[i], e, n[i + 1], t));
		return r;
	}
	function y(t, n, r) {
		let i = 1e9, o = -1e9, s = [];
		function c(t, n, c, l, u) {
			let p = e.coordsAtPos(t, t == r.to ? -2 : 2), m = e.coordsAtPos(c, c == r.from ? 2 : -2);
			p && m && (i = Math.min(p.top, m.top, i), o = Math.max(p.bottom, m.bottom, o), u == P.LTR ? s.push(a && n ? d : p.left, a && l ? f : m.right) : s.push(!a && l ? d : m.left, !a && n ? f : p.right));
		}
		let l = t ?? r.from, u = n ?? r.to;
		for (let r of e.visibleRanges) if (r.to > l && r.from < u) for (let i = Math.max(r.from, l), a = Math.min(r.to, u);;) {
			let r = e.state.doc.lineAt(i);
			for (let o of e.bidiSpans(r)) {
				let e = o.from + r.from, s = o.to + r.from;
				if (e >= a) break;
				s > i && c(Math.max(e, i), t == null && e <= l, Math.min(s, a), n == null && s >= u, o.dir);
			}
			if (i = r.to + 1, i >= a) break;
		}
		return s.length == 0 && c(l, t == null, u, n == null, e.textDirection), {
			top: i,
			bottom: o,
			horizontal: s
		};
	}
	function b(e, t) {
		let n = s.top + (t ? e.top : e.bottom);
		return {
			top: n,
			bottom: n,
			horizontal: []
		};
	}
}
function Fn(e, t) {
	return e.constructor == t.constructor && e.eq(t);
}
function In(e) {
	return [z.define((t) => new qa(t, e)), Ja.of(e)];
}
function Ln(e = {}) {
	return [
		Xa.of(e),
		Za,
		Qa,
		eo,
		ni.of(!0)
	];
}
function Rn(e) {
	return e.startState.facet(Xa) != e.state.facet(Xa);
}
function zn(e, t) {
	t.style.animationDuration = e.facet(Xa).cursorBlinkRate + "ms";
}
function Bn() {
	return [no, ro];
}
function Vn(e, t, n, r, i) {
	t.lastIndex = 0;
	for (let a = e.iterRange(n, r), o = n, s; !a.next().done; o += a.value.length) if (!a.lineBreak) for (; s = t.exec(a.value);) i(o + s.index, s);
}
function Hn(e, t) {
	let n = e.visibleRanges;
	if (n.length == 1 && n[0].from == e.viewport.from && n[0].to == e.viewport.to) return n;
	let r = [];
	for (let { from: i, to: a } of n) i = Math.max(e.state.doc.lineAt(i).from, i - t), a = Math.min(e.state.doc.lineAt(a).to, a + t), r.length && r[r.length - 1].to >= i ? r[r.length - 1].to = a : r.push({
		from: i,
		to: a
	});
	return r;
}
function Un() {
	if (co == null && typeof document < "u" && document.body) {
		let e = document.body.style;
		co = (e.tabSize ?? e.MozTabSize) != null;
	}
	return co || !1;
}
function Wn(e = {}) {
	return [lo.of(e), Gn()];
}
function Gn() {
	return uo ||= z.fromClass(class {
		constructor(e) {
			this.view = e, this.decorations = k.none, this.decorationCache = Object.create(null), this.decorator = this.makeDecorator(e.state.facet(lo)), this.decorations = this.decorator.createDeco(e);
		}
		makeDecorator(e) {
			return new io({
				regexp: e.specialChars,
				decoration: (t, n, r) => {
					let { doc: i } = n.state, a = b(t[0], 0);
					if (a == 9) {
						let e = i.lineAt(r), t = n.state.tabSize, a = x(e.text, t, r - e.from);
						return k.replace({ widget: new mo((t - a % t) * this.view.defaultCharacterWidth / this.view.scaleX) });
					}
					return this.decorationCache[a] || (this.decorationCache[a] = k.replace({ widget: new po(e, a) }));
				},
				boundary: e.replaceTabs ? void 0 : /[^]/
			});
		}
		update(e) {
			let t = e.state.facet(lo);
			e.startState.facet(lo) == t ? this.decorations = this.decorator.updateDeco(e, this.decorations) : (this.decorator = this.makeDecorator(t), this.decorations = this.decorator.createDeco(e.view));
		}
	}, { decorations: (e) => e.decorations });
}
function Kn(e) {
	return e >= 32 ? fo : e == 10 ? "␤" : String.fromCharCode(9216 + e);
}
function qn() {
	return go;
}
function Jn(e, n, r) {
	let i = Math.min(n.line, r.line), a = Math.max(n.line, r.line), o = [];
	if (n.off > _o || r.off > _o || n.col < 0 || r.col < 0) {
		let t = Math.min(n.off, r.off), s = Math.max(n.off, r.off);
		for (let n = i; n <= a; n++) {
			let r = e.doc.line(n);
			r.length <= s && o.push(m.range(r.from + t, r.to + s));
		}
	} else {
		let s = Math.min(n.col, r.col), c = Math.max(n.col, r.col);
		for (let n = i; n <= a; n++) {
			let r = e.doc.line(n), i = t(r.text, s, e.tabSize, !0);
			if (i < 0) o.push(m.cursor(r.to));
			else {
				let n = t(r.text, c, e.tabSize);
				o.push(m.range(r.from + i, r.from + n));
			}
		}
	}
	return o;
}
function Yn(e, t) {
	let n = e.coordsAtPos(e.viewport.from);
	return n ? Math.round(Math.abs((n.left - t) / e.defaultCharacterWidth)) : -1;
}
function Xn(e, t) {
	let n = e.posAtCoords({
		x: t.clientX,
		y: t.clientY
	}, !1), r = e.state.doc.lineAt(n), i = n - r.from, a = i > _o ? -1 : i == r.length ? Yn(e, t.clientX) : x(r.text, e.state.tabSize, n - r.from);
	return {
		line: r.number,
		col: a,
		off: i
	};
}
function Zn(e, t) {
	let n = Xn(e, t), r = e.state.selection;
	return n ? {
		update(e) {
			if (e.docChanged) {
				let t = e.changes.mapPos(e.startState.doc.line(n.line).from), i = e.state.doc.lineAt(t);
				n = {
					line: i.number,
					col: n.col,
					off: Math.min(n.off, i.length)
				}, r = r.map(e.changes);
			}
		},
		get(t, i, a) {
			let o = Xn(e, t);
			if (!o) return r;
			let s = Jn(e.state, n, o);
			return s.length ? a ? m.create(s.concat(r.ranges)) : m.create(s) : r;
		}
	} : null;
}
function Qn(e) {
	let t = e?.eventFilter || ((e) => e.altKey && e.button == 0);
	return Z.mouseSelectionStyle.of((e, n) => t(n) ? Zn(e, n) : null);
}
function $n(e = {}) {
	let [t, n] = vo[e.key || "Alt"], r = z.fromClass(class {
		constructor(e) {
			this.view = e, this.isDown = !1;
		}
		set(e) {
			this.isDown != e && (this.isDown = e, this.view.update([]));
		}
	}, { eventObservers: {
		keydown(e) {
			this.set(e.keyCode == t || n(e));
		},
		keyup(e) {
			e.keyCode != t && n(e) || this.set(!1);
		},
		mousemove(e) {
			this.set(n(e));
		}
	} });
	return [r, Z.contentAttributes.of((e) => e.plugin(r)?.isDown ? yo : null)];
}
function er(e) {
	let t = e.dom.ownerDocument.documentElement, n = t.clientWidth, r = getComputedStyle(t);
	if (!/stable/.test(r.scrollbarGutter || "")) return {
		left: 0,
		right: n
	};
	let i = t.getBoundingClientRect(), a = e.win.scrollX;
	return {
		left: Math.max(0, i.left + a - parseFloat(r.marginLeft)),
		right: Math.min(n, i.right + a + parseFloat(r.marginRight))
	};
}
function tr(e) {
	let { left: t, right: n } = er(e);
	return {
		top: 0,
		left: t,
		right: n,
		bottom: e.dom.ownerDocument.documentElement.clientHeight
	};
}
function nr(e, t) {
	let n = parseInt(e.style.left, 10);
	(isNaN(n) || Math.abs(t - n) > 1) && (e.style.left = t + "px");
}
function rr(e, t) {
	let { left: n, right: r, top: i, bottom: a } = e.getBoundingClientRect(), o;
	if (o = e.querySelector(".cm-tooltip-arrow")) {
		let e = o.getBoundingClientRect();
		i = Math.min(e.top, i), a = Math.max(e.bottom, a);
	}
	return t.clientX >= n - No && t.clientX <= r + No && t.clientY >= i - No && t.clientY <= a + No;
}
function ir(e, t, n, r, i, a) {
	let o = e.scrollDOM.getBoundingClientRect(), s = e.documentTop + e.documentPadding.top + e.contentHeight;
	if (o.left > r || o.right < r || o.top > i || Math.min(o.bottom, s) < i) return !1;
	let c = e.posAtCoords({
		x: r,
		y: i
	}, !1);
	return c >= t && c <= n;
}
function ar(e, t = {}) {
	let n = p.define(), r = /* @__PURE__ */ new WeakMap(), i = u.define({
		create() {
			return [];
		},
		update(e, a) {
			let o = r.get(e);
			if (e.length && (t.hideOnChange && (a.docChanged || a.selection) || o && o(a) ? e = [] : t.hideOn && (e = e.filter((e) => !t.hideOn(a, e)))), a.docChanged && e.length) {
				let t = [];
				for (let n of e) {
					let e = a.changes.mapPos(n.pos, -1, f.TrackDel);
					if (e != null) {
						let r = Object.assign(Object.create(null), n);
						r.pos = e, r.end != null && (r.end = a.changes.mapPos(r.end)), t.push(r);
					}
				}
				e = t;
			}
			for (let t of a.effects) t.is(n) && (e = t.value, o = void 0), (t.is(Po) && !t.value || t.value == i) && (e = []);
			return e.length && o && r.set(e, o), e;
		},
		provide: (e) => Oo.from(e)
	}), a = z.define((a) => new Mo(a, e, i, r, n, t.hoverTime || 300));
	return {
		active: i,
		extension: [
			i,
			a,
			jo.of(a),
			Ao
		]
	};
}
function or(e, t, n, r = {}) {
	let i = e.state.facet(jo).map((t) => e.plugin(t)).filter((e) => !!e);
	if (r.tooltip && r.tooltip.active) {
		let e = i.find((e) => e.field == r.tooltip.active);
		e && (i = [e]);
	}
	for (let a of i) a.activateHover(e, t, n, r.until ?? (() => !1));
}
function sr(e, t) {
	let n = e.plugin(wo);
	if (!n) return null;
	let r = n.manager.tooltips.indexOf(t);
	return r < 0 ? null : n.manager.tooltipViews[r];
}
function cr(e, t) {
	let n = e.plugin(Io), r = n ? n.specs.indexOf(t) : -1;
	return r > -1 ? n.panels[r] : null;
}
function lr(e) {
	let t = e.nextSibling;
	return e.remove(), t;
}
function ur(e, t) {
	let n, r = new Promise((e) => n = e), i = (e) => fr(e, t, n);
	e.state.field(zo, !1) ? e.dispatch({ effects: Bo.of(i) }) : e.dispatch({ effects: p.appendConfig.of(zo.init(() => [i])) });
	let a = Vo.of(i);
	return {
		close: a,
		result: r.then((t) => ((e.win.queueMicrotask || ((t) => e.win.setTimeout(t, 10)))(() => {
			e.state.field(zo).indexOf(i) > -1 && e.dispatch({ effects: a });
		}), t))
	};
}
function dr(e, t) {
	let n = e.state.field(zo, !1) || [];
	for (let r of n) {
		let n = cr(e, r);
		if (n && n.dom.classList.contains(t)) return n;
	}
	return null;
}
function fr(e, t, n) {
	let r = t.content ? t.content(e, () => s(null)) : null;
	if (!r) {
		if (r = ce("form"), t.input) {
			let e = ce("input", t.input);
			/^(text|password|number|email|tel|url)$/.test(e.type) && e.classList.add("cm-textfield"), e.name ||= "input", r.appendChild(ce("label", (t.label || "") + ": ", e));
		} else r.appendChild(document.createTextNode(t.label || ""));
		r.appendChild(document.createTextNode(" ")), r.appendChild(ce("button", {
			class: "cm-button",
			type: "submit"
		}, t.submitLabel || "OK"));
	}
	let i = r.nodeName == "FORM" ? [r] : r.querySelectorAll("form");
	for (let e = 0; e < i.length; e++) {
		let t = i[e];
		t.addEventListener("keydown", (e) => {
			e.keyCode == 27 ? (e.preventDefault(), s(null)) : e.keyCode == 13 && (e.preventDefault(), s(t));
		}), t.addEventListener("submit", (e) => {
			e.preventDefault(), s(t);
		});
	}
	let a = ce("div", r, ce("button", {
		onclick: () => s(null),
		"aria-label": e.state.phrase("close"),
		class: "cm-dialog-close",
		type: "button"
	}, ["×"]));
	t.class && (a.className = t.class), a.classList.add("cm-dialog");
	let o = typeof t.focus == "string" ? r.querySelector(t.focus) : t.focus ? r.querySelector("input") || r.querySelector("button") : null;
	function s(t) {
		a.contains(a.ownerDocument.activeElement) && e.focus(), n(t);
	}
	return {
		dom: a,
		top: t.top,
		mount: () => {
			o && ("select" in o ? o.select() : "focus" in o && o.focus());
		},
		destroy: () => n(null)
	};
}
function pr(e) {
	return [mr(), Go.of({
		...Wo,
		...e
	})];
}
function mr(e) {
	let t = [qo];
	return e && e.fixed === !1 && t.push(Ko.of(!0)), t;
}
function hr(e) {
	return Array.isArray(e) ? e : [e];
}
function gr(e, t, n) {
	for (; e.value && e.from <= n;) e.from == n && t.push(e.value), e.next();
}
function _r(e, t) {
	if (e.length != t.length) return !1;
	for (let n = 0; n < e.length; n++) if (!e[n].compare(t[n])) return !1;
	return !0;
}
function vr(e, t) {
	return e.state.facet($o).formatNumber(t, e.state);
}
function yr(e = {}) {
	return [
		$o.of(e),
		mr(),
		ts
	];
}
function br(e) {
	let t = 9;
	for (; t < e;) t = t * 10 + 9;
	return t;
}
function xr() {
	return rs;
}
var T, Sr, Cr, wr, Tr, Er, Dr, Or, kr, Ar, jr, E, Mr, D, O, k, Nr, Pr, Fr, Ir, A, j, Lr, M, Rr, N, P, zr, Br, Vr, Hr, Ur, F, Wr, I, L, Gr, Kr, qr, Jr, Yr, Xr, Zr, Qr, $r, ei, ti, ni, ri, ii, ai, oi, R, si, ci, z, li, ui, di, fi, pi, mi, hi, gi, _i, vi, yi, B, bi, xi, V, Si, Ci, H, wi, U, Ti, Ei, Di, Oi, ki, Ai, ji, Mi, Ni, Pi, Fi, Ii, Li, Ri, zi, Bi, Vi, W, Hi, Ui, Wi, Gi, Ki, qi, Ji, Yi, Xi, Zi, Qi, G, K, $i, ea, ta, na, ra, ia, aa, oa, sa, ca, la, ua, da, q, J, fa, Y, pa, ma, X, ha, ga, _a, va, ya, ba, xa, Sa, Ca, wa, Ta, Ea, Da, Oa, ka, Aa, ja, Ma, Na, Pa, Fa, Ia, Z, La, Ra, za, Ba, Va, Ha, Ua, Q, Wa, Ga, Ka, qa, Ja, Ya, Xa, Za, Qa, $a, eo, to, no, ro, io, ao, oo, so, co, lo, uo, fo, po, mo, ho, go, _o, vo, yo, bo, xo, So, Co, wo, To, Eo, Do, Oo, ko, Ao, jo, Mo, No, Po, Fo, Io, Lo, Ro, zo, Bo, Vo, $, Ho, Uo, Wo, Go, Ko, qo, Jo, Yo, Xo, Zo, Qo, $o, es, ts, ns, rs;
function is() {
	return (is = e((() => {
		r(), te(), ie(), se(), T = typeof navigator < "u" ? navigator : {
			userAgent: "",
			vendor: "",
			platform: ""
		}, Sr = typeof document < "u" ? document : { documentElement: { style: {} } }, Cr = /*@__PURE__*/ /Edge\/(\d+)/.exec(T.userAgent), wr = /*@__PURE__*/ /MSIE \d/.test(T.userAgent), Tr = /*@__PURE__*/ /Trident\/(?:[7-9]|\d{2,})\..*rv:(\d+)/.exec(T.userAgent), Er = !!(wr || Tr || Cr), Dr = !Er && /*@__PURE__*/ /gecko\/(\d+)/i.test(T.userAgent), Or = !Er && /*@__PURE__*/ /Chrome\/(\d+)/.exec(T.userAgent), kr = "webkitFontSmoothing" in Sr.documentElement.style, Ar = !Er && /*@__PURE__*/ /Apple Computer/.test(T.vendor), jr = Ar && (/*@__PURE__*/ /Mobile\/\w+/.test(T.userAgent) || T.maxTouchPoints > 2), E = {
			mac: jr || /*@__PURE__*/ /Mac/.test(T.platform),
			windows: /*@__PURE__*/ /Win/.test(T.platform),
			linux: /*@__PURE__*/ /Linux|X11/.test(T.platform),
			ie: Er,
			ie_version: wr ? Sr.documentMode || 6 : Tr ? +Tr[1] : Cr ? +Cr[1] : 0,
			gecko: Dr,
			gecko_version: Dr ? +(/*@__PURE__*/ /Firefox\/(\d+)/.exec(T.userAgent) || [0, 0])[1] : 0,
			chrome: !!Or,
			chrome_version: Or ? +Or[1] : 0,
			ios: jr,
			android: /*@__PURE__*/ /Android\b/.test(T.userAgent),
			webkit: kr,
			webkit_version: kr ? +(/*@__PURE__*/ /\bAppleWebKit\/(\d+)/.exec(T.userAgent) || [0, 0])[1] : 0,
			safari: Ar,
			safari_version: Ar ? +(/*@__PURE__*/ /\bVersion\/(\d+(\.\d+)?)/.exec(T.userAgent) || [0, 0])[1] : 0,
			tabSize: Sr.documentElement.style.tabSize == null ? "-moz-tab-size" : "tab-size"
		}, Mr = /*@__PURE__*/ Object.create(null), D = class {
			eq(e) {
				return !1;
			}
			updateDOM(e, t, n) {
				return !1;
			}
			compare(e) {
				return this == e || this.constructor == e.constructor && this.eq(e);
			}
			get estimatedHeight() {
				return -1;
			}
			get lineBreaks() {
				return 0;
			}
			ignoreEvent(e) {
				return !0;
			}
			coordsAt(e, t, n) {
				return null;
			}
			get isHidden() {
				return !1;
			}
			get editable() {
				return !1;
			}
			destroy(e) {}
		}, O = /*@__PURE__*/ (function(e) {
			return e[e.Text = 0] = "Text", e[e.WidgetBefore = 1] = "WidgetBefore", e[e.WidgetAfter = 2] = "WidgetAfter", e[e.WidgetRange = 3] = "WidgetRange", e;
		})(O ||= {}), k = class extends h {
			constructor(e, t, n, r) {
				super(), this.startSide = e, this.endSide = t, this.widget = n, this.spec = r;
			}
			get heightRelevant() {
				return !1;
			}
			static mark(e) {
				return new Nr(e);
			}
			static widget(e) {
				let t = Math.max(-1e4, Math.min(1e4, e.side || 0)), n = !!e.block;
				return t += n && !e.inlineOrder ? t > 0 ? 3e8 : -4e8 : t > 0 ? 1e8 : -1e8, new Fr(e, t, t, n, e.widget || null, !1);
			}
			static replace(e) {
				let t = !!e.block, n, r;
				if (e.isBlockGap) n = -5e8, r = 4e8;
				else {
					let { start: i, end: a } = me(e, t);
					n = (i ? t ? -3e8 : -1 : 5e8) - 1, r = (a ? t ? 2e8 : 1 : -6e8) + 1;
				}
				return new Fr(e, n, r, t, e.widget || null, !0);
			}
			static line(e) {
				return new Pr(e);
			}
			static set(e, t = !1) {
				return s.of(e, t);
			}
			hasHeight() {
				return this.widget ? this.widget.estimatedHeight > -1 : !1;
			}
		}, k.none = s.empty, Nr = class e extends k {
			constructor(e) {
				let { start: t, end: n } = me(e);
				super(t ? -1 : 5e8, n ? 1 : -6e8, null, e), this.tagName = e.tagName || "span", this.attrs = e.class && e.attributes ? le(e.attributes, { class: e.class }) : e.class ? { class: e.class } : e.attributes || Mr;
			}
			eq(t) {
				return this == t || t instanceof e && this.tagName == t.tagName && ue(this.attrs, t.attrs);
			}
			range(e, t = e) {
				if (e >= t) throw RangeError("Mark decorations may not be empty");
				return super.range(e, t);
			}
		}, Nr.prototype.point = !1, Pr = class e extends k {
			constructor(e) {
				super(-2e8, -2e8, null, e);
			}
			eq(t) {
				return t instanceof e && this.spec.class == t.spec.class && ue(this.spec.attributes, t.spec.attributes);
			}
			range(e, t = e) {
				if (t != e) throw RangeError("Line decoration ranges must be zero-length");
				return super.range(e, t);
			}
		}, Pr.prototype.mapMode = f.TrackBefore, Pr.prototype.point = !0, Fr = class e extends k {
			constructor(e, t, n, r, i, a) {
				super(t, n, i, e), this.block = r, this.isReplace = a, this.mapMode = r ? t <= 0 ? f.TrackBefore : f.TrackAfter : f.TrackDel;
			}
			get type() {
				return this.startSide == this.endSide ? this.startSide <= 0 ? O.WidgetBefore : O.WidgetAfter : O.WidgetRange;
			}
			get heightRelevant() {
				return this.block || !!this.widget && (this.widget.estimatedHeight >= 5 || this.widget.lineBreaks > 0);
			}
			eq(t) {
				return t instanceof e && he(this.widget, t.widget) && this.block == t.block && this.startSide == t.startSide && this.endSide == t.endSide;
			}
			range(e, t = e) {
				if (this.isReplace && (e > t || e == t && this.startSide > 0 && this.endSide <= 0)) throw RangeError("Invalid range for replacement decoration");
				if (!this.isReplace && t != e) throw RangeError("Widget decorations can only have zero-length ranges");
				return super.range(e, t);
			}
		}, Fr.prototype.point = !0, Ir = class e extends h {
			constructor(e, t, n) {
				super(), this.tagName = e, this.attributes = t, this.rank = n;
			}
			eq(t) {
				return t == this || t instanceof e && this.tagName == t.tagName && ue(this.attributes, t.attributes);
			}
			static create(t) {
				return new e(t.tagName, t.attributes || Mr, t.rank == null ? 50 : Math.max(0, Math.min(t.rank, 100)));
			}
			static set(e, t = !1) {
				return s.of(e, t);
			}
		}, Ir.prototype.startSide = Ir.prototype.endSide = -1, A = (e) => e.nodeType == 1, j = (e) => e.nodeType == 3, Lr = class {
			constructor() {
				this.anchorNode = null, this.anchorOffset = 0, this.focusNode = null, this.focusOffset = 0;
			}
			eq(e) {
				return this.anchorNode == e.anchorNode && this.anchorOffset == e.anchorOffset && this.focusNode == e.focusNode && this.focusOffset == e.focusOffset;
			}
			setRange(e) {
				let { anchorNode: t, focusNode: n } = e;
				this.set(t, Math.min(e.anchorOffset, t ? C(t) : 0), n, Math.min(e.focusOffset, n ? C(n) : 0));
			}
			set(e, t, n, r) {
				this.anchorNode = e, this.anchorOffset = t, this.focusNode = n, this.focusOffset = r;
			}
		}, M = null, E.safari && E.safari_version >= 26 && (M = !1), N = class e {
			constructor(e, t, n = !0) {
				this.node = e, this.offset = t, this.precise = n;
			}
			static before(t, n) {
				return new e(t.parentNode, S(t), n);
			}
			static after(t, n) {
				return new e(t.parentNode, S(t) + 1, n);
			}
		}, P = /*@__PURE__*/ (function(e) {
			return e[e.LTR = 0] = "LTR", e[e.RTL = 1] = "RTL", e;
		})(P ||= {}), zr = P.LTR, Br = P.RTL, Vr = /*@__PURE__*/ Be("88888888888888888888888888888888888666888888787833333333337888888000000000000000000000000008888880000000000000000000000000088888888888888888888888888888888888887866668888088888663380888308888800000000000000000000000800000000000000000000000000000008"), Hr = /*@__PURE__*/ Be("4444448826627288999999999992222222222222222222222222222222222222222222222229999999999999999999994444444444644222822222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222999999949999999229989999223333333333"), Ur = /*@__PURE__*/ Object.create(null), F = [];
		for (let e of [
			"()",
			"[]",
			"{}"
		]) {
			let t = /*@__PURE__*/ e.charCodeAt(0), n = /*@__PURE__*/ e.charCodeAt(1);
			Ur[t] = n, Ur[n] = -t;
		}
		Wr = /[\u0590-\u05f4\u0600-\u06ff\u0700-\u08ac\ufb50-\ufdff]/, I = class {
			get dir() {
				return this.level % 2 ? Br : zr;
			}
			constructor(e, t, n) {
				this.from = e, this.to = t, this.level = n;
			}
			side(e, t) {
				return this.dir == t == e ? this.to : this.from;
			}
			forward(e, t) {
				return e == (this.dir == t);
			}
			static find(e, t, n, r) {
				let i = -1;
				for (let a = 0; a < e.length; a++) {
					let o = e[a];
					if (o.from <= t && o.to >= t) {
						if (o.level == n) return a;
						(i < 0 || (r == 0 ? e[i].level > o.level : r < 0 ? o.from < t : o.to > t)) && (i = a);
					}
				}
				if (i < 0) throw RangeError("Index out of range");
				return i;
			}
		}, L = [], Gr = "", Kr = /*@__PURE__*/ o.define(), qr = /*@__PURE__*/ o.define(), Jr = /*@__PURE__*/ o.define(), Yr = /*@__PURE__*/ o.define(), Xr = /*@__PURE__*/ o.define(), Zr = /*@__PURE__*/ o.define(), Qr = /*@__PURE__*/ o.define(), $r = /*@__PURE__*/ o.define(), ei = /*@__PURE__*/ o.define(), ti = /*@__PURE__*/ o.define({ combine: (e) => e.some((e) => e) }), ni = /*@__PURE__*/ o.define({ combine: (e) => e.some((e) => e) }), ri = /*@__PURE__*/ o.define(), ii = class e {
			constructor(e, t, n, r, i, a = !1) {
				this.range = e, this.y = t, this.x = n, this.yMargin = r, this.xMargin = i, this.isSnapshot = a;
			}
			map(t) {
				return t.empty ? this : new e(this.range.map(t), this.y, this.x, this.yMargin, this.xMargin, this.isSnapshot);
			}
			clip(t) {
				return this.range.to <= t.doc.length ? this : new e(m.cursor(t.doc.length), this.y, this.x, this.yMargin, this.xMargin, this.isSnapshot);
			}
		}, ai = /*@__PURE__*/ p.define({ map: (e, t) => e.map(t) }), oi = /*@__PURE__*/ p.define(), R = /*@__PURE__*/ o.define({ combine: (e) => !e.length || e[0] }), si = 0, ci = /*@__PURE__*/ o.define({ combine(e) {
			return e.filter((t, n) => {
				for (let r = 0; r < n; r++) if (e[r].plugin == t.plugin) return !1;
				return !0;
			});
		} }), z = class e {
			constructor(e, t, n, r, i) {
				this.id = e, this.create = t, this.domEventHandlers = n, this.domEventObservers = r, this.baseExtensions = i(this), this.extension = this.baseExtensions.concat(ci.of({
					plugin: this,
					arg: void 0
				}));
			}
			of(e) {
				return this.baseExtensions.concat(ci.of({
					plugin: this,
					arg: e
				}));
			}
			static define(t, n) {
				let { eventHandlers: r, eventObservers: i, provide: a, decorations: o } = n || {};
				return new e(si++, t, r, i, (e) => {
					let t = [];
					return o && t.push(fi.of((t) => {
						let n = t.plugin(e);
						return n ? o(n) : k.none;
					})), a && t.push(a(e)), t;
				});
			}
			static fromClass(t, n) {
				return e.define((e, n) => new t(e, n), n);
			}
		}, li = class {
			constructor(e) {
				this.spec = e, this.mustUpdate = null, this.value = null;
			}
			get plugin() {
				return this.spec && this.spec.plugin;
			}
			update(e) {
				if (!this.value) {
					if (this.spec) try {
						this.value = this.spec.plugin.create(e, this.spec.arg);
					} catch (t) {
						w(e.state, t, "CodeMirror plugin crashed"), this.deactivate();
					}
				} else if (this.mustUpdate) {
					let e = this.mustUpdate;
					if (this.mustUpdate = null, this.value.update) try {
						this.value.update(e);
					} catch (t) {
						if (w(e.state, t, "CodeMirror plugin crashed"), this.value.destroy) try {
							this.value.destroy();
						} catch {}
						this.deactivate();
					}
				}
				return this;
			}
			destroy(e) {
				if (this.value?.destroy) try {
					this.value.destroy();
				} catch (t) {
					w(e.state, t, "CodeMirror plugin crashed");
				}
			}
			deactivate() {
				this.spec = this.value = null;
			}
		}, ui = /*@__PURE__*/ o.define(), di = /*@__PURE__*/ o.define(), fi = /*@__PURE__*/ o.define(), pi = /*@__PURE__*/ o.define(), mi = /*@__PURE__*/ o.define(), hi = /*@__PURE__*/ o.define(), gi = /*@__PURE__*/ o.define(), _i = /*@__PURE__*/ o.define(), vi = /*@__PURE__*/ o.define(), yi = /*@__PURE__*/ o.define(), B = class e {
			constructor(e, t, n, r) {
				this.fromA = e, this.toA = t, this.fromB = n, this.toB = r;
			}
			join(t) {
				return new e(Math.min(this.fromA, t.fromA), Math.max(this.toA, t.toA), Math.min(this.fromB, t.fromB), Math.max(this.toB, t.toB));
			}
			addToSet(e) {
				let t = e.length, n = this;
				for (; t > 0; t--) {
					let r = e[t - 1];
					if (!(r.fromA > n.toA)) {
						if (r.toA < n.fromA) break;
						n = n.join(r), e.splice(t - 1, 1);
					}
				}
				return e.splice(t, 0, n), e;
			}
			static extendWithRanges(t, n) {
				if (n.length == 0) return t;
				let r = [];
				for (let i = 0, a = 0, o = 0;;) {
					let s = i < t.length ? t[i].fromB : 1e9, c = a < n.length ? n[a] : 1e9, l = Math.min(s, c);
					if (l == 1e9) break;
					let u = l + o, d = l, f = u;
					for (;;) if (a < n.length && n[a] <= d) {
						let e = n[a + 1];
						a += 2, d = Math.max(d, e);
						for (let e = i; e < t.length && t[e].fromB <= d; e++) o = t[e].toA - t[e].toB;
						f = Math.max(f, e + o);
					} else if (i < t.length && t[i].fromB <= d) {
						let e = t[i++];
						d = Math.max(d, e.toB), f = Math.max(f, e.toA), o = e.toA - e.toB;
					} else break;
					r.push(new e(u, f, l, d));
				}
				return r;
			}
		}, bi = class e {
			constructor(e, t, n) {
				this.view = e, this.state = t, this.transactions = n, this.flags = 0, this.startState = e.state, this.changes = g.empty(this.startState.doc.length);
				for (let e of n) this.changes = this.changes.compose(e.changes);
				let r = [];
				this.changes.iterChangedRanges((e, t, n, i) => r.push(new B(e, t, n, i))), this.changedRanges = r;
			}
			static create(t, n, r) {
				return new e(t, n, r);
			}
			get viewportChanged() {
				return (this.flags & 4) > 0;
			}
			get viewportMoved() {
				return (this.flags & 8) > 0;
			}
			get heightChanged() {
				return (this.flags & 2) > 0;
			}
			get geometryChanged() {
				return this.docChanged || (this.flags & 18) > 0;
			}
			get focusChanged() {
				return (this.flags & 1) > 0;
			}
			get docChanged() {
				return !this.changes.empty;
			}
			get selectionSet() {
				return this.transactions.some((e) => e.selection);
			}
			get empty() {
				return this.flags == 0 && this.transactions.length == 0;
			}
		}, xi = [], V = class {
			constructor(e, t, n = 0) {
				this.dom = e, this.length = t, this.flags = n, this.parent = null, e.cmTile = this;
			}
			get breakAfter() {
				return this.flags & 1;
			}
			get children() {
				return xi;
			}
			isWidget() {
				return !1;
			}
			get isHidden() {
				return !1;
			}
			isComposite() {
				return !1;
			}
			isLine() {
				return !1;
			}
			isText() {
				return !1;
			}
			isBlock() {
				return !1;
			}
			get domAttrs() {
				return null;
			}
			sync(e) {
				if (this.flags |= 2, this.flags & 4) {
					this.flags &= -5;
					let e = this.domAttrs;
					e && de(this.dom, e);
				}
			}
			toString() {
				return this.constructor.name + (this.children.length ? `(${this.children})` : "") + (this.breakAfter ? "#" : "");
			}
			destroy() {
				this.parent = null;
			}
			setDOM(e) {
				this.dom = e, e.cmTile = this;
			}
			get posAtStart() {
				return this.parent ? this.parent.posBefore(this) : 0;
			}
			get posAtEnd() {
				return this.posAtStart + this.length;
			}
			posBefore(e, t = this.posAtStart) {
				let n = t;
				for (let t of this.children) {
					if (t == e) return n;
					n += t.length + t.breakAfter;
				}
				throw RangeError("Invalid child in posBefore");
			}
			posAfter(e) {
				return this.posBefore(e) + e.length;
			}
			covers(e) {
				return !0;
			}
			coordsIn(e, t, n) {
				return null;
			}
			domPosFor(e, t) {
				let n = S(this.dom), r = this.length ? e > 0 : t > 0;
				return new N(this.parent.dom, n + +!!r, e == 0 || e == this.length);
			}
			markDirty(e) {
				this.flags &= -3, e && (this.flags |= 4), this.parent && this.parent.flags & 2 && this.parent.markDirty(!1);
			}
			get overrideDOMText() {
				return null;
			}
			get root() {
				for (let e = this; e; e = e.parent) if (e instanceof Ci) return e;
				return null;
			}
			static get(e) {
				return e.cmTile;
			}
		}, Si = class extends V {
			constructor(e) {
				super(e, 0), this._children = [];
			}
			isComposite() {
				return !0;
			}
			get children() {
				return this._children;
			}
			get lastChild() {
				return this.children.length ? this.children[this.children.length - 1] : null;
			}
			append(e) {
				this.children.push(e), e.parent = this;
			}
			sync(e) {
				if (this.flags & 2) return;
				super.sync(e);
				let t = this.dom, n = null, r, i = e?.node == t ? e : null, a = 0;
				for (let o of this.children) {
					if (o.sync(e), a += o.length + o.breakAfter, r = n ? n.nextSibling : t.firstChild, i && r != o.dom && (i.written = !0), o.dom.parentNode == t) for (; r && r != o.dom;) r = tt(r);
					else t.insertBefore(o.dom, r);
					n = o.dom;
				}
				for (r = n ? n.nextSibling : t.firstChild, i && r && (i.written = !0); r;) r = tt(r);
				this.length = a;
			}
		}, Ci = class extends Si {
			constructor(e, t) {
				super(t), this.view = e;
			}
			owns(e) {
				for (; e; e = e.parent) if (e == this) return !0;
				return !1;
			}
			isBlock() {
				return !0;
			}
			nearest(e) {
				for (;;) {
					if (!e) return null;
					let t = V.get(e);
					if (t && this.owns(t)) return t;
					e = e.parentNode;
				}
			}
			blockTiles(e) {
				for (let t = [], n = this, r = 0, i = 0;;) if (r == n.children.length) {
					if (!t.length) return;
					n = n.parent, n.breakAfter && i++, r = t.pop();
				} else {
					let a = n.children[r++];
					if (a instanceof H) t.push(r), n = a, r = 0;
					else {
						let t = i + a.length, n = e(a, i);
						if (n !== void 0) return n;
						i = t + a.breakAfter;
					}
				}
			}
			resolveBlock(e, t) {
				let n, r = -1, i, a = -1;
				if (this.blockTiles((o, s) => {
					let c = s + o.length;
					if (e >= s && e <= c) {
						if (o.isWidget() && t >= -1 && t <= 1) {
							if (o.flags & 32) return !0;
							o.flags & 16 && (n = void 0);
						}
						(s < e || e == c && (t < -1 ? o.length : o.covers(1))) && (!n || !o.isWidget() && n.isWidget()) && (n = o, r = e - s), (c > e || e == s && (t > 1 ? o.length : o.covers(-1))) && (!i || !o.isWidget() && i.isWidget()) && (i = o, a = e - s);
					}
				}), !n && !i) throw Error("No tile at position " + e);
				return n && t < 0 || !i ? {
					tile: n,
					offset: r
				} : {
					tile: i,
					offset: a
				};
			}
		}, H = class e extends Si {
			constructor(e, t) {
				super(e), this.wrapper = t;
			}
			isBlock() {
				return !0;
			}
			covers(e) {
				return this.children.length ? e < 0 ? this.children[0].covers(-1) : this.lastChild.covers(1) : !1;
			}
			get domAttrs() {
				return this.wrapper.attributes;
			}
			static of(t, n) {
				let r = new e(n || document.createElement(t.tagName), t);
				return n || (r.flags |= 4), r;
			}
		}, wi = class e extends Si {
			constructor(e, t) {
				super(e), this.attrs = t;
			}
			isLine() {
				return !0;
			}
			static start(t, n, r) {
				let i = new e(n || document.createElement("div"), t);
				return n && r || (i.flags |= 4), i;
			}
			get domAttrs() {
				return this.attrs;
			}
			resolveInline(e, t, n = !1) {
				let r = null, i = -1, a = null, o = -1;
				function s(e, c) {
					for (let l = 0, u = 0; l < e.children.length && u <= c; l++) {
						let d = e.children[l], f = u + d.length;
						f >= c && (d.isComposite() ? s(d, c - u) : (!a || n && a.isHidden && (t > 0 && !(a.flags & 32) || n && rt(a, d))) && (f > c || d.flags & 32 && t <= 1) ? (a = d, o = c - u) : (u < c || d.flags & 16 && !(n && d.isHidden) && t >= -1) && (r = d, i = c - u)), u = f;
					}
				}
				s(this, e);
				let c = (t < 0 ? r : a) || r || a;
				return c ? {
					tile: c,
					offset: c == r ? i : o
				} : null;
			}
			coordsIn(e, t, n) {
				let r = this.resolveInline(e, t, !0);
				return r ? r.tile.coordsIn(Math.max(0, r.offset), t, n) : nt(this);
			}
			domIn(e, t) {
				let n = this.resolveInline(e, t);
				if (n) {
					let { tile: e, offset: r } = n;
					if (this.dom.contains(e.dom)) return e.isText() ? new N(e.dom, Math.min(e.dom.nodeValue.length, r)) : e.domPosFor(r, e.flags & 16 ? 1 : e.flags & 32 ? -1 : t);
					let i = n.tile.parent, a = !1;
					for (let e of i.children) {
						if (a) return new N(e.dom, 0);
						e == n.tile && (a = !0);
					}
				}
				return new N(this.dom, 0);
			}
		}, U = class e extends Si {
			constructor(e, t) {
				super(e), this.mark = t;
			}
			get domAttrs() {
				return this.mark.attrs;
			}
			static of(t, n) {
				let r = new e(n || document.createElement(t.tagName), t);
				return n || (r.flags |= 4), r;
			}
		}, Ti = class e extends V {
			constructor(e, t) {
				super(e, t.length), this.text = t;
			}
			sync(e) {
				this.flags & 2 || (super.sync(e), this.dom.nodeValue != this.text && (e && e.node == this.dom && (e.written = !0), this.dom.nodeValue = this.text));
			}
			isText() {
				return !0;
			}
			toString() {
				return JSON.stringify(this.text);
			}
			coordsIn(e, t, n) {
				let r = this.dom.nodeValue.length;
				e > r && (e = r);
				let i = e, a = e, o = 0;
				e == 0 && t < 0 || e == r && t >= 0 ? E.chrome || E.gecko || (e ? (i--, o = 1) : a < r && (a++, o = -1)) : t < 0 ? i-- : a < r && a++;
				let s = Ne(this.dom, i, a).getClientRects();
				if (!s.length) return null;
				let c = s[(o ? o < 0 : t >= 0) ? 0 : s.length - 1];
				return E.safari && !o && c.width == 0 && (c = Array.prototype.find.call(s, (e) => e.width) || c), n == null ? c : we(c, (o ? o > 0 : t < 0) == n);
			}
			static of(t, n) {
				let r = new e(n || document.createTextNode(t), t);
				return n || (r.flags |= 2), r;
			}
		}, Ei = class e extends V {
			constructor(e, t, n, r) {
				super(e, t, r), this.widget = n;
			}
			isWidget() {
				return !0;
			}
			get isHidden() {
				return this.widget.isHidden;
			}
			covers(e) {
				return this.flags & 48 ? !1 : (this.flags & (e < 0 ? 64 : 128)) > 0;
			}
			coordsIn(e, t) {
				return this.coordsInWidget(e, t, !1);
			}
			coordsInWidget(e, t, n) {
				let r = this.widget.coordsAt(this.dom, e, t);
				if (r) return r;
				if (n) return we(this.dom.getBoundingClientRect(), this.length ? e == 0 : t <= 0);
				{
					let t = this.dom.getClientRects(), n = null;
					if (!t.length) return null;
					let r = this.flags & 16 ? !0 : this.flags & 32 ? !1 : e > 0;
					for (let i = r ? t.length - 1 : 0; n = t[i], !(e > 0 ? i == 0 : i == t.length - 1 || n.top < n.bottom); i += r ? -1 : 1);
					return we(n, !r);
				}
			}
			get overrideDOMText() {
				if (!this.length) return l.empty;
				let { root: e } = this;
				if (!e) return l.empty;
				let t = this.posAtStart;
				return e.view.state.doc.slice(t, t + this.length);
			}
			destroy() {
				super.destroy(), this.widget.destroy(this.dom);
			}
			static of(t, n, r, i, a) {
				return a || (a = t.toDOM(n), t.editable || (a.contentEditable = "false")), new e(a, r, t, i);
			}
		}, Di = class extends V {
			constructor(e) {
				let t = document.createElement("img");
				t.className = "cm-widgetBuffer", t.setAttribute("aria-hidden", "true"), super(t, 0, e);
			}
			get isHidden() {
				return !0;
			}
			get overrideDOMText() {
				return l.empty;
			}
			coordsIn(e, t, n) {
				let r = this.dom.getBoundingClientRect();
				return n == null ? r : we(r, t > 0 == n);
			}
		}, Oi = class {
			constructor(e) {
				this.index = 0, this.beforeBreak = !1, this.parents = [], this.tile = e;
			}
			advance(e, t, n) {
				let { tile: r, index: i, beforeBreak: a, parents: o } = this;
				for (; e || t > 0;) if (!r.isComposite()) {
					let t = r.length;
					if (i < t && e) {
						let a = Math.min(e, t - i);
						n && n.skip(r, i, i + a), e -= a, i += a;
					}
					if (i == t) a = !!r.breakAfter, {tile: r, index: i} = o.pop(), i++;
					else if (!e) break;
				} else if (a) {
					if (!e) break;
					n && n.break(), e--, a = !1;
				} else if (i == r.children.length) {
					if (!e && !o.length) break;
					n && n.leave(r), a = !!r.breakAfter, {tile: r, index: i} = o.pop(), i++;
				} else {
					let s = r.children[i], c = s.breakAfter;
					(t > 0 ? s.length <= e : s.length < e) && (!n || n.skip(s, 0, s.length) !== !1 || !s.isComposite) ? (a = !!c, i++, e -= s.length) : (o.push({
						tile: r,
						index: i
					}), r = s, i = 0, n && s.isComposite() && n.enter(s));
				}
				return this.tile = r, this.index = i, this.beforeBreak = a, this;
			}
			get root() {
				return this.parents.length ? this.parents[0].tile : this.tile;
			}
		}, ki = class {
			constructor(e, t, n, r) {
				this.from = e, this.to = t, this.wrapper = n, this.rank = r;
			}
		}, Ai = class {
			constructor(e, t, n) {
				this.cache = e, this.root = t, this.blockWrappers = n, this.curLine = null, this.lastBlock = null, this.afterWidget = null, this.pos = 0, this.wrappers = [], this.wrapperPos = 0;
			}
			addText(e, t, n, r) {
				this.flushBuffer();
				let i = this.ensureMarks(t, n), a = i.lastChild;
				if (a && a.isText() && !(a.flags & 8) && a.length + e.length < 512) {
					this.cache.reused.set(a, 2);
					let t = i.children[i.children.length - 1] = new Ti(a.dom, a.text + e);
					t.parent = i;
				} else i.append(r || Ti.of(e, this.cache.find(Ti)?.dom));
				this.pos += e.length, this.afterWidget = null;
			}
			addComposition(e, t) {
				let n = this.curLine;
				n.dom != t.line.dom && (n.setDOM(this.cache.reused.has(t.line) ? ct(t.line.dom) : t.line.dom), this.cache.reused.set(t.line, 2));
				let r = n;
				for (let e = t.marks.length - 1; e >= 0; e--) {
					let n = t.marks[e], i = r.lastChild;
					if (i instanceof U && i.mark.eq(n.mark)) i.dom != n.dom && i.setDOM(ct(n.dom)), r = i;
					else {
						let { dom: e } = n;
						this.cache.reused.get(n) && V.get(n.dom) && (e = ct(n.dom));
						let t = U.of(n.mark, e);
						r.append(t), r = t;
					}
					this.cache.reused.set(n, 2);
				}
				let i = V.get(e.text);
				i && this.cache.reused.set(i, 2);
				let a = new Ti(e.text, e.text.nodeValue);
				a.flags |= 8, this.pos = e.range.toB, r.append(a);
			}
			addInlineWidget(e, t, n) {
				let r = this.afterWidget && e.flags & 48 && (this.afterWidget.flags & 48) == (e.flags & 48);
				r || this.flushBuffer();
				let i = this.ensureMarks(t, n);
				!r && !(e.flags & 16) && i.append(this.getBuffer(1)), i.append(e), this.pos += e.length, this.afterWidget = e;
			}
			addMark(e, t, n) {
				this.flushBuffer(), this.ensureMarks(t, n).append(e), this.pos += e.length, this.afterWidget = null;
			}
			addBlockWidget(e) {
				this.getBlockPos().append(e), this.pos += e.length, this.lastBlock = e, this.endLine();
			}
			continueWidget(e) {
				let t = this.afterWidget || this.lastBlock;
				t.length += e, this.pos += e;
			}
			addLineStart(e, t) {
				e ||= Fi;
				let n = wi.start(e, t || this.cache.find(wi)?.dom, !!t);
				this.getBlockPos().append(this.lastBlock = this.curLine = n);
			}
			addLine(e) {
				this.getBlockPos().append(e), this.pos += e.length, this.lastBlock = e, this.endLine();
			}
			addBreak() {
				this.lastBlock.flags |= 1, this.endLine(), this.pos++;
			}
			addLineStartIfNotCovered(e) {
				this.blockPosCovered() || this.addLineStart(e);
			}
			ensureLine(e) {
				this.curLine || this.addLineStart(e);
			}
			ensureMarks(e, t) {
				let n = this.curLine;
				for (let r = e.length - 1; r >= 0; r--) {
					let i = e[r], a;
					if (t > 0 && (a = n.lastChild) && a instanceof U && a.mark.eq(i)) n = a, t--;
					else {
						let e = U.of(i, this.cache.find(U, (e) => e.mark.eq(i))?.dom);
						n.append(e), n = e, t = 0;
					}
				}
				return n;
			}
			endLine() {
				if (this.curLine) {
					this.flushBuffer();
					let e = this.curLine.lastChild;
					(!e || !it(this.curLine, !1) || e.dom.nodeName != "BR" && e.isWidget() && !(E.ios && it(this.curLine, !0))) && this.curLine.append(this.cache.findWidget(Li, 0, 32) || new Ei(Li.toDOM(), 0, Li, 32)), this.curLine = this.afterWidget = null;
				}
			}
			updateBlockWrappers() {
				this.wrapperPos > this.pos + 1e4 && (this.blockWrappers.goto(this.pos), this.wrappers.length = 0);
				for (let e = this.wrappers.length - 1; e >= 0; e--) this.wrappers[e].to < this.pos && this.wrappers.splice(e, 1);
				for (let e = this.blockWrappers; e.value && e.from <= this.pos; e.next()) if (e.to >= this.pos) {
					let t = e.rank * 102 + e.value.rank, n = new ki(e.from, e.to, e.value, t), r = this.wrappers.length;
					for (; r > 0 && (this.wrappers[r - 1].rank - n.rank || this.wrappers[r - 1].to - n.to) < 0;) r--;
					this.wrappers.splice(r, 0, n);
				}
				this.wrapperPos = this.pos;
			}
			getBlockPos() {
				this.updateBlockWrappers();
				let e = this.root;
				for (let t of this.wrappers) {
					let n = e.lastChild;
					if (t.from < this.pos && n instanceof H && n.wrapper.eq(t.wrapper)) e = n;
					else {
						let n = H.of(t.wrapper, this.cache.find(H, (e) => e.wrapper.eq(t.wrapper))?.dom);
						e.append(n), e = n;
					}
				}
				return e;
			}
			blockPosCovered() {
				let e = this.lastBlock;
				return e != null && !e.breakAfter && (!e.isWidget() || (e.flags & 160) > 0);
			}
			getBuffer(e) {
				let t = 2 | (e < 0 ? 16 : 32), n = this.cache.find(Di, void 0, 1);
				return n && (n.flags = t), n || new Di(t);
			}
			flushBuffer() {
				this.afterWidget && !(this.afterWidget.flags & 32) && (this.afterWidget.parent.append(this.getBuffer(-1)), this.afterWidget = null);
			}
		}, ji = class {
			constructor(e) {
				this.skipCount = 0, this.text = "", this.textOff = 0, this.cursor = e.iter();
			}
			skip(e) {
				this.textOff + e <= this.text.length ? this.textOff += e : (this.skipCount += e - (this.text.length - this.textOff), this.text = "", this.textOff = 0);
			}
			next(e) {
				if (this.textOff == this.text.length) {
					let { value: t, lineBreak: n, done: r } = this.cursor.next(this.skipCount);
					if (this.skipCount = 0, r) throw Error("Ran out of text content when drawing inline views");
					this.text = t;
					let i = this.textOff = Math.min(e, t.length);
					return n ? null : t.slice(0, i);
				}
				let t = Math.min(this.text.length, this.textOff + e), n = this.text.slice(this.textOff, t);
				return this.textOff = t, n;
			}
		}, Mi = [
			Ei,
			wi,
			Ti,
			U,
			Di,
			H,
			Ci
		];
		for (let e = 0; e < Mi.length; e++) Mi[e].bucket = e;
		Ni = class {
			constructor(e) {
				this.view = e, this.buckets = Mi.map(() => []), this.index = Mi.map(() => 0), this.reused = /* @__PURE__ */ new Map(), this.dir = 1;
			}
			add(e) {
				let t = e.constructor.bucket, n = this.buckets[t];
				n.length < 6 ? n.push(e) : n[this.index[t] = (this.index[t] + 1) % 6] = e;
			}
			find(e, t, n = 2) {
				let r = e.bucket, i = this.buckets[r], a = this.index[r], [o, s, c] = this.dir > 0 ? [
					0,
					i.length,
					1
				] : [
					i.length - 1,
					-1,
					-1
				];
				for (let e = o; e != s; e += c) {
					let o = (e + a) % i.length, s = i[o];
					if ((!t || t(s)) && !this.reused.has(s)) return i.splice(o, 1), o < a && this.index[r]--, this.reused.set(s, n), s;
				}
				return null;
			}
			findWidget(e, t, n) {
				let r = this.buckets[0];
				if (r.length) for (let i = 0, a = 0;; i++) {
					if (i == r.length) {
						if (a) return null;
						a = 1, i = 0;
					}
					let o = r[i];
					if (!this.reused.has(o) && (a == 0 ? o.widget.compare(e) : o.widget.constructor == e.constructor && e.updateDOM(o.dom, this.view, o.widget))) return r.splice(i, 1), i < this.index[0] && this.index[0]--, o.widget == e && o.length == t && (o.flags & 497) == n ? (this.reused.set(o, 1), o) : (this.reused.set(o, 2), new Ei(o.dom, t, e, o.flags & -498 | n));
				}
			}
			reuse(e) {
				return this.reused.set(e, 1), e;
			}
			maybeReuse(e, t = 2) {
				if (!this.reused.has(e)) return this.reused.set(e, t), e.dom;
			}
			clear() {
				for (let e = 0; e < this.buckets.length; e++) this.buckets[e].length = this.index[e] = 0;
			}
		}, Pi = class {
			constructor(e, t, n, r, i) {
				this.view = e, this.decorations = r, this.disallowBlockEffectsFor = i, this.openWidget = !1, this.openMarks = 0, this.cache = new Ni(e), this.text = new ji(e.state.doc), this.builder = new Ai(this.cache, new Ci(e, e.contentDOM), s.iter(n)), this.cache.reused.set(t, 2), this.old = new Oi(t), this.reuseWalker = {
					skip: (e, t, n) => {
						if (this.cache.add(e), e.isComposite()) return !1;
					},
					enter: (e) => this.cache.add(e),
					leave: () => {},
					break: () => {}
				};
			}
			run(e, t) {
				let n = t && this.getCompositionContext(t.text);
				for (let r = 0, i = 0, a = 0;;) {
					let o = a < e.length ? e[a++] : null, s = o ? o.fromA : this.old.root.length;
					if (s > r) {
						let e = s - r;
						this.cache.dir = -1, this.preserve(e, !a, !o), this.cache.dir = 1, r = s, i += e;
					}
					if (!o) break;
					t && o.fromA <= t.range.fromA && o.toA >= t.range.toA ? (this.forward(o.fromA, t.range.fromA, t.range.fromA < t.range.toA ? 1 : -1), this.emit(i, t.range.fromB), this.builder.flushBuffer(), this.cache.clear(), this.builder.addComposition(t, n), this.text.skip(t.range.toB - t.range.fromB), this.forward(t.range.fromA, o.toA), this.emit(t.range.toB, o.toB)) : (this.forward(o.fromA, o.toA), this.emit(i, o.toB)), i = o.toB, r = o.toA;
				}
				return this.builder.curLine && this.builder.endLine(), this.builder.root;
			}
			preserve(e, t, n) {
				let r = st(this.old), i = this.openMarks;
				this.old.advance(e, n ? 1 : -1, {
					skip: (e, t, n) => {
						if (e.isWidget()) {
							if (this.openWidget) this.builder.continueWidget(n - t);
							else {
								let a = n > 0 || t < e.length ? Ei.of(e.widget, this.view, n - t, e.flags & 496, this.cache.maybeReuse(e)) : this.cache.reuse(e);
								a.flags & 256 ? (a.flags &= -2, this.builder.addBlockWidget(a)) : (this.builder.ensureLine(null), this.builder.addInlineWidget(a, r, i), i = r.length);
							}
						} else if (e.isText()) this.builder.ensureLine(null), !t && n == e.length && !this.cache.reused.has(e) ? this.builder.addText(e.text, r, i, this.cache.reuse(e)) : (this.cache.add(e), this.builder.addText(e.text.slice(t, n), r, i)), i = r.length;
						else if (e.isLine()) e.flags &= -2, this.cache.reused.set(e, 1), this.builder.addLine(e);
						else if (e instanceof Di) this.cache.add(e);
						else if (e instanceof U) this.builder.ensureLine(null), this.builder.addMark(e, r, i), this.cache.reused.set(e, 1), i = r.length;
						else return !1;
						this.openWidget = !1;
					},
					enter: (e) => {
						e.isLine() ? this.builder.addLineStart(e.attrs, this.cache.maybeReuse(e)) : (this.cache.add(e), e instanceof U && r.unshift(e.mark)), this.openWidget = !1;
					},
					leave: (e) => {
						e.isLine() ? r.length &&= i = 0 : e instanceof U && (r.shift(), i = Math.min(i, r.length));
					},
					break: () => {
						this.builder.addBreak(), this.openWidget = !1;
					}
				}), this.text.skip(e);
			}
			emit(e, t) {
				let n = null, r = this.builder, i = -1, a = s.spans(this.decorations, e, t, {
					point: (e, t, a, o, s, c) => {
						if (a instanceof Fr) {
							if (this.disallowBlockEffectsFor[c]) {
								if (a.block) throw RangeError("Block decorations may not be specified via plugins");
								if (t > this.view.state.doc.lineAt(e).to) throw RangeError("Decorations that replace line breaks may not be specified via plugins");
							}
							if (i = o.length, s > o.length) r.continueWidget(t - e);
							else {
								let i = a.widget || (a.block ? Ii.block : Ii.inline), c = at(a), l = this.cache.findWidget(i, t - e, c) || Ei.of(i, this.view, t - e, c);
								a.block ? (a.startSide > 0 && r.addLineStartIfNotCovered(n), r.addBlockWidget(l)) : (r.ensureLine(n), r.addInlineWidget(l, o, s));
							}
							n = null;
						} else n = ot(n, a);
						t > e && this.text.skip(t - e);
					},
					span: (e, t, a, o) => {
						for (let i = e; i < t;) {
							let s = this.text.next(Math.min(512, t - i));
							s == null ? (r.addLineStartIfNotCovered(n), r.addBreak(), i++) : (r.ensureLine(n), r.addText(s, a, i == e ? o : a.length), i += s.length), n = null;
						}
						i = a.length;
					}
				});
				i > -1 && (this.openWidget = a > i), this.openWidget || r.addLineStartIfNotCovered(n), this.openMarks = a;
			}
			forward(e, t, n = 1) {
				t - e <= 10 ? this.old.advance(t - e, n, this.reuseWalker) : (this.old.advance(5, -1, this.reuseWalker), this.old.advance(t - e - 10, -1), this.old.advance(5, n, this.reuseWalker));
			}
			getCompositionContext(e) {
				let t = [], n = null;
				for (let r = e.parentNode;; r = r.parentNode) {
					let e = V.get(r);
					if (r == this.view.contentDOM) break;
					e instanceof U ? t.push(e) : e?.isLine() ? n = e : e instanceof H || (r.nodeName == "DIV" && !n ? n = new wi(r, Fi) : n || t.push(U.of(new Nr({
						tagName: r.nodeName.toLowerCase(),
						attributes: pe(r)
					}), r)));
				}
				return n ? {
					line: n,
					marks: t
				} : null;
			}
		}, Fi = { class: "cm-line" }, Ii = class extends D {
			constructor(e) {
				super(), this.tag = e;
			}
			eq(e) {
				return e.tag == this.tag;
			}
			toDOM() {
				return document.createElement(this.tag);
			}
			updateDOM(e) {
				return e.nodeName.toLowerCase() == this.tag;
			}
			get isHidden() {
				return !0;
			}
		}, Ii.inline = /*@__PURE__*/ new Ii("span"), Ii.block = /*@__PURE__*/ new Ii("div"), Li = /*@__PURE__*/ new class extends D {
			toDOM() {
				return document.createElement("br");
			}
			get isHidden() {
				return !0;
			}
			get editable() {
				return !0;
			}
		}(), Ri = class {
			constructor(e) {
				this.view = e, this.decorations = [], this.blockWrappers = [], this.dynamicDecorationMap = [!1], this.domChanged = null, this.hasComposition = null, this.editContextFormatting = k.none, this.lastCompositionAfterCursor = !1, this.minWidth = 0, this.minWidthFrom = 0, this.minWidthTo = 0, this.impreciseAnchor = null, this.impreciseHead = null, this.forceSelection = !1, this.lastUpdate = Date.now(), this.updateDeco(), this.tile = new Ci(e, e.contentDOM), this.updateInner([new B(0, 0, 0, e.state.doc.length)], null);
			}
			update(e) {
				let t = e.changedRanges;
				this.minWidth > 0 && t.length && (t.every(({ fromA: e, toA: t }) => t < this.minWidthFrom || e > this.minWidthTo) ? (this.minWidthFrom = e.changes.mapPos(this.minWidthFrom, 1), this.minWidthTo = e.changes.mapPos(this.minWidthTo, 1)) : this.minWidth = this.minWidthFrom = this.minWidthTo = 0), this.updateEditContextFormatting(e);
				let n = -1;
				this.view.inputState.composing >= 0 && !this.view.observer.editContext && (this.domChanged?.newSel ? n = this.domChanged.newSel.head : !_t(e.changes, this.hasComposition) && !e.selectionSet && (n = e.state.selection.main.head));
				let r = n > -1 ? ft(this.view, e.changes, n) : null;
				if (this.domChanged = null, this.hasComposition) {
					let { from: n, to: r } = this.hasComposition;
					t = new B(n, r, e.changes.mapPos(n, -1), e.changes.mapPos(r, 1)).addToSet(t.slice());
				}
				this.hasComposition = r ? {
					from: r.range.fromB,
					to: r.range.toB
				} : null, (E.ie || E.chrome) && !r && e && e.state.doc.lines != e.startState.doc.lines && (this.forceSelection = !0);
				let i = this.decorations, a = this.blockWrappers;
				this.updateDeco();
				let o = mt(i, this.decorations, e.changes);
				o.length && (t = B.extendWithRanges(t, o));
				let s = ht(a, this.blockWrappers, e.changes);
				return s.length && (t = B.extendWithRanges(t, s)), r && !t.some((e) => e.fromA <= r.range.fromA && e.toA >= r.range.toA) && (t = r.range.addToSet(t.slice())), this.tile.flags & 2 && t.length == 0 ? !1 : (this.updateInner(t, r), e.transactions.length && (this.lastUpdate = Date.now()), !0);
			}
			updateInner(e, t) {
				this.view.viewState.setMustMeasure();
				let { observer: n } = this.view;
				n.ignore(() => {
					if (t || e.length) {
						let n = this.tile, r = new Pi(this.view, n, this.blockWrappers, this.decorations, this.dynamicDecorationMap);
						t && V.get(t.text) && r.cache.reused.set(V.get(t.text), 2), this.tile = r.run(e, t), lt(n, r.cache.reused);
					}
					this.tile.dom.style.height = this.view.viewState.contentHeight / this.view.scaleY + "px", this.tile.dom.style.flexBasis = this.minWidth ? this.minWidth + "px" : "";
					let r = E.chrome || E.ios ? {
						node: n.selectionRange.focusNode,
						written: !1
					} : void 0;
					this.tile.sync(r), r && (r.written || n.selectionRange.focusNode != r.node || !this.tile.dom.contains(r.node)) && (this.forceSelection = !0), this.tile.dom.style.height = "";
				});
				let r = [];
				if (this.view.viewport.from || this.view.viewport.to < this.view.state.doc.length) for (let e of this.tile.children) e.isWidget() && e.widget instanceof Vi && r.push(e.dom);
				n.updateGaps(r);
			}
			updateEditContextFormatting(e) {
				this.editContextFormatting = this.editContextFormatting.map(e.changes);
				for (let t of e.transactions) for (let e of t.effects) e.is(oi) && (this.editContextFormatting = e.value);
			}
			updateSelection(e = !1, t = !1) {
				let { view: n } = this;
				(e || !n.observer.selectionRange.focusNode) && n.observer.readSelectionRange();
				let { dom: r } = this.tile, i = n.root.activeElement, a = i == r, o = !a && !(n.state.facet(R) || r.tabIndex > -1) && ye(r, n.observer.selectionRange) && !(i && r.contains(i));
				if (!(a || t || o)) return;
				if (n.inputState.androidSelection > -1) {
					n.inputState.androidSelectionNeedsFlush = !0;
					return;
				}
				let s = this.forceSelection;
				this.forceSelection = !1;
				let c = n.state.selection.main, l, u;
				if (c.empty ? u = l = this.inlineDOMNearPos(c.anchor, c.assoc || 1) : (u = this.inlineDOMNearPos(c.head, c.head == c.from ? 1 : -1), l = this.inlineDOMNearPos(c.anchor, c.anchor == c.from ? 1 : -1)), E.gecko && c.empty && !this.hasComposition && ut(l)) {
					let e = document.createTextNode("");
					n.observer.ignore(() => l.node.insertBefore(e, l.node.childNodes[l.offset] || null)), l = u = new N(e, 0), s = !0;
				}
				let d = n.observer.selectionRange;
				!s && d.focusNode && (xe(l.node, l.offset, d.anchorNode, d.anchorOffset) && xe(u.node, u.offset, d.focusNode, d.focusOffset) || this.suppressWidgetCursorChange(d, c)) || (n.observer.ignore(() => {
					E.android && E.chrome && r.contains(d.focusNode) && gt(d.focusNode, r) && (r.blur(), r.focus({ preventScroll: !0 }));
					let e = _e(n.root);
					if (e) {
						if (c.empty) {
							if (E.gecko) {
								let e = pt(l.node, l.offset);
								if (e && e != 3) {
									let t = (e == 1 ? Re : ze)(l.node, l.offset);
									t && (l = new N(t.node, t.offset));
								}
							}
							e.collapse(l.node, l.offset), c.bidiLevel != null && e.caretBidiLevel !== void 0 && (e.caretBidiLevel = c.bidiLevel);
						} else if (e.extend) {
							e.collapse(l.node, l.offset);
							try {
								e.extend(u.node, u.offset);
							} catch {}
						} else {
							let t = document.createRange();
							c.anchor > c.head && ([l, u] = [u, l]), t.setEnd(u.node, u.offset), t.setStart(l.node, l.offset), e.removeAllRanges(), e.addRange(t);
						}
					}
					o && n.root.activeElement == r && (r.blur(), i && i.focus());
				}), n.observer.setSelectionRange(l, u)), this.impreciseAnchor = l.precise ? null : new N(d.anchorNode, d.anchorOffset), this.impreciseHead = u.precise ? null : new N(d.focusNode, d.focusOffset);
			}
			suppressWidgetCursorChange(e, t) {
				return this.hasComposition && t.empty && xe(e.focusNode, e.focusOffset, e.anchorNode, e.anchorOffset) && this.posFromDOM(e.focusNode, e.focusOffset) == t.head;
			}
			enforceCursorAssoc() {
				if (this.hasComposition) return;
				let { view: e } = this, t = e.state.selection.main, n = _e(e.root), { anchorNode: r, anchorOffset: i } = e.observer.selectionRange;
				if (!n || !t.empty || !t.assoc || !n.modify) return;
				let a = this.lineAt(t.head, t.assoc);
				if (!a) return;
				let o = a.posAtStart;
				if (t.head == o || t.head == o + a.length) return;
				let s = this.coordsAt(t.head, -1), c = this.coordsAt(t.head, 1);
				if (!s || !c || s.bottom > c.top) return;
				let l = this.domAtPos(t.head + t.assoc, t.assoc);
				n.collapse(l.node, l.offset), n.modify("move", t.assoc < 0 ? "forward" : "backward", "lineboundary"), e.observer.readSelectionRange();
				let u = e.observer.selectionRange;
				e.docView.posFromDOM(u.anchorNode, u.anchorOffset) != t.from && n.collapse(r, i);
			}
			posFromDOM(e, t) {
				let n = this.tile.nearest(e);
				if (!n) return this.tile.dom.compareDocumentPosition(e) & 2 ? 0 : this.view.state.doc.length;
				let r = n.posAtStart;
				if (n.isComposite()) {
					let i;
					if (e == n.dom) i = n.dom.childNodes[t];
					else {
						let r = C(e) == 0 ? 0 : t == 0 ? -1 : 1;
						for (;;) {
							let t = e.parentNode;
							if (t == n.dom) break;
							r == 0 && t.firstChild != t.lastChild && (r = e == t.firstChild ? -1 : 1), e = t;
						}
						i = r < 0 ? e : e.nextSibling;
					}
					if (i == n.dom.firstChild) return r;
					for (; i && !V.get(i);) i = i.nextSibling;
					if (!i) return r + n.length;
					for (let e = 0, t = r;; e++) {
						let r = n.children[e];
						if (r.dom == i) return t;
						t += r.length + r.breakAfter;
					}
				} else if (n.isText()) return e == n.dom ? r + t : r + (t ? n.length : 0);
				else return r;
			}
			domAtPos(e, t) {
				let { tile: n, offset: r } = this.tile.resolveBlock(e, t);
				return n.isWidget() ? n.domPosFor(r, t) : n.domIn(r, t);
			}
			inlineDOMNearPos(e, t) {
				let n, r = -1, i = !1, a, o = -1, s = !1;
				return this.tile.blockTiles((t, c) => {
					if (t.isWidget()) {
						if (t.flags & 32 && c >= e) return !0;
						t.flags & 16 && (i = !0);
					} else {
						let l = c + t.length;
						if (c <= e && (n = t, r = e - c, i = l < e), l >= e && !a && (a = t, o = e - c, s = c > e), c > e && a) return !0;
					}
				}), !n && !a ? this.domAtPos(e, t) : (i && a ? n = null : s && n && (a = null), n && t < 0 || !a ? n.domIn(r, t) : a.domIn(o, t));
			}
			coordsAt(e, t, n) {
				let { tile: r, offset: i } = this.tile.resolveBlock(e, t);
				return r.isWidget() ? r.widget instanceof Vi ? null : r.coordsInWidget(i, t, !0) : r.coordsIn(i, t, n);
			}
			lineAt(e, t) {
				let { tile: n } = this.tile.resolveBlock(e, t);
				return n.isLine() ? n : null;
			}
			coordsForChar(e) {
				let { tile: t, offset: r } = this.tile.resolveBlock(e, 1);
				if (!t.isLine()) return null;
				function i(e, t) {
					if (e.isComposite()) for (let n of e.children) {
						if (n.length >= t) {
							let e = i(n, t);
							if (e) return e;
						}
						if (t -= n.length, t < 0) break;
					}
					else if (e.isText() && t < e.length) {
						let r = n(e.text, t);
						if (r == t) return null;
						let i = Ne(e.dom, t, r).getClientRects();
						for (let e = 0; e < i.length; e++) {
							let t = i[e];
							if (e == i.length - 1 || t.top < t.bottom && t.left < t.right) return t;
						}
					}
					return null;
				}
				return i(t, r);
			}
			measureVisibleLineHeights(e) {
				let t = [], { from: n, to: r } = e, i = this.view.contentDOM.clientWidth, a = i > Math.max(this.view.scrollDOM.clientWidth, this.minWidth) + 1, o = -1, s = this.view.textDirection == P.LTR, c = 0, l = (e, u, d) => {
					for (let f = 0; f < e.children.length && !(u > r); f++) {
						let r = e.children[f], p = u + r.length, m = r.dom.getBoundingClientRect(), { height: h } = m;
						if (d && !f && (c += m.top - d.top), r instanceof H) p > n && l(r, u, m);
						else if (u >= n && (c > 0 && t.push(-c), t.push(h + c), c = 0, a)) {
							let e = r.dom.lastChild, t = e ? be(e) : [];
							if (t.length) {
								let e = t[t.length - 1], n = s ? e.right - m.left : m.right - e.left;
								n > o && (o = n, this.minWidth = i, this.minWidthFrom = u, this.minWidthTo = p);
							}
						}
						d && f == e.children.length - 1 && (c += d.bottom - m.bottom), u = p + r.breakAfter;
					}
				};
				return l(this.tile, 0, null), t;
			}
			textDirectionAt(e) {
				let { tile: t } = this.tile.resolveBlock(e, 1);
				return getComputedStyle(t.dom).direction == "rtl" ? P.RTL : P.LTR;
			}
			measureTextSize() {
				let e = this.tile.blockTiles((e) => {
					if (e.isLine() && e.children.length && e.length <= 20) {
						let t = 0, n;
						for (let r of e.children) {
							if (!r.isText() || /[^ -~]/.test(r.text)) return;
							let e = be(r.dom);
							if (e.length != 1) return;
							t += e[0].width, n = e[0].height;
						}
						if (t) return {
							lineHeight: e.dom.getBoundingClientRect().height,
							charWidth: t / e.length,
							textHeight: n
						};
					}
				});
				if (e) return e;
				let t = document.createElement("div"), n, r, i;
				return t.className = "cm-line", t.style.width = "99999px", t.style.position = "absolute", t.textContent = "abc def ghi jkl mno pqr stu", this.view.observer.ignore(() => {
					this.tile.dom.appendChild(t);
					let e = be(t.firstChild)[0];
					n = t.getBoundingClientRect().height, r = e && e.width ? e.width / 27 : 7, i = e && e.height ? e.height : n, t.remove();
				}), {
					lineHeight: n,
					charWidth: r,
					textHeight: i
				};
			}
			computeBlockGapDeco() {
				let e = [], t = this.view.viewState;
				for (let n = 0, r = 0;; r++) {
					let i = r == t.viewports.length ? null : t.viewports[r], a = i ? i.from - 1 : this.view.state.doc.length;
					if (a > n) {
						let r = (t.lineBlockAt(a).bottom - t.lineBlockAt(n).top) / this.view.scaleY;
						e.push(k.replace({
							widget: new Vi(r),
							block: !0,
							inclusive: !0,
							isBlockGap: !0
						}).range(n, a));
					}
					if (!i) break;
					n = i.to + 1;
				}
				return k.set(e);
			}
			updateDeco() {
				let e = 1, t = this.view.state.facet(fi).map((t) => (this.dynamicDecorationMap[e++] = typeof t == "function") ? t(this.view) : t), n = !1, r = this.view.state.facet(mi).map((e, t) => {
					let r = typeof e == "function";
					return r && (n = !0), r ? e(this.view) : e;
				});
				for (r.length && (this.dynamicDecorationMap[e++] = n, t.push(s.join(r))), this.decorations = [
					this.editContextFormatting,
					...t,
					this.computeBlockGapDeco(),
					this.view.viewState.lineGapDeco
				]; e < this.decorations.length;) this.dynamicDecorationMap[e++] = !1;
				this.blockWrappers = this.view.state.facet(pi).map((e) => typeof e == "function" ? e(this.view) : e);
			}
			scrollIntoView(e) {
				if (e.isSnapshot) {
					let t = this.view.viewState.lineBlockAt(e.range.head);
					this.view.scrollDOM.scrollTop = t.top - e.yMargin, this.view.scrollDOM.scrollLeft = e.xMargin;
					return;
				}
				for (let t of this.view.state.facet(ri)) try {
					if (t(this.view, e.range, e)) return !0;
				} catch (e) {
					w(this.view.state, e, "scroll handler");
				}
				let { range: t } = e, n = this.coordsAt(t.head, t.assoc || (t.head > t.anchor ? -1 : 1)), r;
				if (!n) return;
				!t.empty && (r = this.coordsAt(t.anchor, t.anchor > t.head ? -1 : 1)) && (n = {
					left: Math.min(n.left, r.left),
					top: Math.min(n.top, r.top),
					right: Math.max(n.right, r.right),
					bottom: Math.max(n.bottom, r.bottom)
				});
				let { offsetWidth: i, offsetHeight: a } = this.view.scrollDOM;
				if (Oe(this.view.scrollDOM, n, et(this.view), t.head < t.anchor ? -1 : 1, e.x, e.y, Math.max(Math.min(e.xMargin, i), -i), Math.max(Math.min(e.yMargin, a), -a), this.view.textDirection == P.LTR), window.visualViewport && window.innerHeight - window.visualViewport.height > 1 && (n.top > window.visualViewport.offsetTop + window.visualViewport.height || n.bottom < window.visualViewport.offsetTop)) {
					let e = this.view.docView.lineAt(t.head, 1);
					if (e) {
						let t = Ae(e.dom);
						e.dom.scrollIntoView({ block: "nearest" }), je(t, !1);
					}
				}
			}
			lineHasWidget(e) {
				let t = (e) => e.isWidget() || e.children.some(t);
				return t(this.tile.resolveBlock(e, 1).tile);
			}
			destroy() {
				lt(this.tile);
			}
		}, zi = class {
			constructor() {
				this.changes = [];
			}
			compareRange(e, t) {
				ge(e, t, this.changes);
			}
			comparePoint(e, t) {
				ge(e, t, this.changes);
			}
			boundChange(e) {
				ge(e, e, this.changes);
			}
		}, Bi = class {
			constructor() {
				this.changes = [];
			}
			compareRange(e, t) {
				ge(e, t, this.changes);
			}
			comparePoint() {}
			boundChange(e) {
				ge(e, e, this.changes);
			}
		}, Vi = class extends D {
			constructor(e) {
				super(), this.height = e;
			}
			toDOM() {
				let e = document.createElement("div");
				return e.className = "cm-gap", this.updateDOM(e), e;
			}
			eq(e) {
				return e.height == this.height;
			}
			updateDOM(e) {
				return e.style.height = this.height + "px", !0;
			}
			get editable() {
				return !0;
			}
			get estimatedHeight() {
				return this.height;
			}
			ignoreEvent() {
				return !1;
			}
		}, W = class {
			constructor(e, t) {
				this.pos = e, this.assoc = t;
			}
		}, Hi = class {
			constructor(e, t, n, r) {
				this.view = e, this.x = t, this.y = n, this.baseDir = r, this.line = null, this.spans = null;
			}
			bidiSpansAt(e) {
				return (!this.line || this.line.from > e || this.line.to < e) && (this.line = this.view.state.doc.lineAt(e), this.spans = this.view.bidiSpans(this.line)), this;
			}
			baseDirAt(e, t) {
				let { line: n, spans: r } = this.bidiSpansAt(e);
				return r[I.find(r, e - n.from, -1, t)].level == this.baseDir;
			}
			dirAt(e, t) {
				let { line: n, spans: r } = this.bidiSpansAt(e);
				return r[I.find(r, e - n.from, -1, t)].dir;
			}
			bidiIn(e, t) {
				let { spans: n, line: r } = this.bidiSpansAt(e);
				return n.length > 1 || n.length && (n[0].level != this.baseDir || n[0].to + r.from < t);
			}
			scan(e, t, n = !1) {
				let r = 0, i = e.length - 1, a = /* @__PURE__ */ new Set(), o = this.bidiIn(e[0], e[i]), s, c, l = -1, u = 1e9, d;
				for (; r < i;) {
					let n = i - r, f = r + i >> 1;
					e: if (a.has(f)) {
						for (let e = 1; e < n; e++) {
							let t = f + e;
							if (t >= i && (t -= n), !a.has(t)) {
								f = t;
								break e;
							}
						}
						break;
					}
					a.add(f);
					let p = t(f), m = 0;
					if (p) for (let e = 0; e < p.length; e++) {
						let t = p[e];
						if (!(t.width == 0 && p.length > 1)) {
							if (t.bottom < this.y) (!s || s.bottom < t.bottom) && (s = t), m = 1;
							else if (t.top > this.y) (!c || c.top > t.top) && (c = t), m = -1;
							else {
								let e = t.left > this.x ? this.x - t.left : t.right < this.x ? this.x - t.right : 0, n = Math.abs(e);
								n < u && (l = f, u = n, d = t), e && (m = e < 0 == (this.baseDir == P.LTR) ? -1 : 1);
							}
						}
					}
					m == -1 && (!o || this.baseDirAt(e[f], 1)) ? i = f : m == 1 && (!o || this.baseDirAt(e[f + 1], -1)) && (r = f + 1);
				}
				if (!d) {
					if (!c && !s) return {
						i: 0,
						after: !1
					};
					let n = s && (!c || this.y - s.bottom < c.top - this.y) ? s : c;
					return this.y = (n.top + n.bottom) / 2, this.scan(e, t, !0);
				}
				if (u && !n) {
					let { top: n, bottom: r } = d;
					if (s && s.bottom > (n + n + r) / 3) return this.y = s.bottom - 1, this.scan(e, t, !0);
					if (c && c.top < (n + r + r) / 3) return this.y = c.top + 1, this.scan(e, t, !0);
				}
				let f = (o ? this.dirAt(e[l], 1) : this.baseDir) == P.LTR;
				return {
					i: l,
					after: this.x > (d.left + d.right) / 2 == f
				};
			}
			scanText(e, t) {
				let r = [];
				for (let i = 0; i < e.length; i = n(e.text, i)) r.push(t + i);
				r.push(t + e.length);
				let i = this.scan(r, (n) => {
					let i = r[n] - t, a = r[n + 1] - t;
					return Ne(e.dom, i, a).getClientRects();
				});
				return i.after ? new W(r[i.i + 1], -1) : new W(r[i.i], 1);
			}
			scanTile(e, t) {
				if (!e.length) return new W(t, 1);
				if (e.children.length == 1) {
					let n = e.children[0];
					if (n.isText()) return this.scanText(n, t);
					if (n.isComposite()) return this.scanTile(n, t);
				}
				let n = [t];
				for (let r = 0, i = t; r < e.children.length; r++) n.push(i += e.children[r].length);
				let r = this.scan(n, (t) => {
					let n = e.children[t];
					return n.flags & 48 ? null : (A(n.dom) ? n.dom : Ne(n.dom, 0, n.length)).getClientRects();
				}), i = e.children[r.i], a = n[r.i];
				return i.isText() ? this.scanText(i, a) : i.isComposite() ? this.scanTile(i, a) : r.after ? new W(n[r.i + 1], -1) : new W(a, 1);
			}
		}, Ui = "￿", Wi = class {
			constructor(e, t) {
				this.points = e, this.text = "", this.afterBreak = !0, this.lineSeparator = t.state.facet(_.lineSeparator);
			}
			append(e) {
				this.text += e, e.length && (this.afterBreak = !1);
			}
			lineBreak() {
				this.text += Ui, this.afterBreak = !0;
			}
			readRange(e, t, n) {
				for (let r = e; r;) if (t) {
					let e = r.nextSibling;
					if (!e) {
						r = r.parentNode;
						let e = V.get(r);
						if (e && !e.parent) break;
						this.findPointAtEnd(r), (e ? e.breakAfter : Se(r) && !At(r, n)) && this.lineBreak();
					} else if (e == n) break;
					else r = e, t = !1;
				} else {
					this.findPointBefore(r);
					let e = V.get(r), i = e && e.overrideDOMText;
					if (i != null) {
						this.findPointInside(r, i.length);
						for (let e = i.iter(); !e.next().done;) e.lineBreak ? this.lineBreak() : this.append(e.value);
					} else if (j(r)) this.readTextNode(r);
					else if (r.nodeName == "BR") r.nextSibling && this.lineBreak();
					else if (A(r)) {
						(e ? e.isBlock() : Se(r)) && !this.afterBreak && this.lineBreak();
						let t = r.firstChild;
						if (t) {
							if (t == n) break;
							r = t;
							continue;
						}
						(e ? e.breakAfter : Se(r) && !At(r, n)) && this.lineBreak();
					}
					t = !0;
				}
				return this;
			}
			readTextNode(e) {
				let t = e.nodeValue;
				for (let n of this.points) n.node == e && (n.pos = this.text.length + Math.min(n.offset, t.length));
				for (let n = 0, r = this.lineSeparator ? null : /\r\n?|\n/g;;) {
					let i = -1, a = 1, o;
					if (this.lineSeparator ? (i = t.indexOf(this.lineSeparator, n), a = this.lineSeparator.length) : (o = r.exec(t)) && (i = o.index, a = o[0].length), this.append(t.slice(n, i < 0 ? t.length : i)), i < 0) break;
					if (this.lineBreak(), a > 1) for (let t of this.points) t.node == e && t.pos > this.text.length && (t.pos -= a - 1);
					n = i + a;
				}
			}
			findPointBefore(e) {
				let t = e.parentNode;
				for (let n of this.points) n.node == t && t.childNodes[n.offset] == e && (n.pos = this.text.length);
			}
			findPointAtEnd(e) {
				for (let t of this.points) t.node == e && t.offset == e.childNodes.length && (t.pos = this.text.length);
			}
			findPointInside(e, t) {
				for (let n of this.points) (j(e) ? n.node == e : e.contains(n.node)) && (n.pos = this.text.length + (kt(e, n.node, n.offset) ? t : 0));
			}
		}, Gi = class {
			constructor(e, t) {
				this.node = e, this.offset = t, this.pos = -1;
			}
		}, Ki = class {
			constructor(e, t, n, r) {
				this.typeOver = r, this.bounds = null, this.text = "", this.domChanged = t > -1;
				let { impreciseHead: i, impreciseAnchor: a } = e.docView, o = e.state.selection;
				if (e.state.readOnly && t > -1) this.newSel = null;
				else if (t > -1 && (this.bounds = jt(e.docView.tile, t, n))) {
					let t = i || a ? [] : It(e), n = new Wi(t, e);
					this.bounds.startDOM ? n.readRange(this.bounds.startDOM, !0, this.bounds.endDOM) : e.contentDOM.firstChild && n.readRange(e.contentDOM.firstChild, !1, this.bounds.endDOM), this.text = n.text, this.newSel = Lt(t, this.bounds.from);
				} else {
					let t = e.observer.selectionRange, n = i && i.node == t.focusNode && i.offset == t.focusOffset || !ve(e.contentDOM, t.focusNode) ? o.main.head : e.docView.posFromDOM(t.focusNode, t.focusOffset), r = a && a.node == t.anchorNode && a.offset == t.anchorOffset || !ve(e.contentDOM, t.anchorNode) ? o.main.anchor : e.docView.posFromDOM(t.anchorNode, t.anchorOffset), s = e.viewport;
					if ((E.ios || E.chrome) && n != r && Math.min(n, r) <= o.main.from && Math.max(n, r) >= o.main.to && (s.from > 0 || s.to < e.state.doc.length)) {
						let t = Math.min(n, r), i = Math.max(n, r), a = s.from - t, o = s.to - i;
						a != 0 && a != 1 && t != 0 || o != 0 && o != -1 && i != e.state.doc.length || (n = 0, r = e.state.doc.length);
					}
					if (e.inputState.composing > -1 && o.ranges.length > 1) this.newSel = o.replaceRange(m.range(r, n));
					else if (e.lineWrapping && r == n && !(o.main.empty && o.main.head == n) && e.inputState.lastTouchTime > Date.now() - 100) {
						let t = e.coordsAtPos(n, -1), r = 0;
						t && (r = e.inputState.lastTouchY <= t.bottom ? -1 : 1), this.newSel = m.create([m.cursor(n, r)]);
					} else this.newSel = m.single(r, n);
				}
			}
		}, qi = class {
			setSelectionOrigin(e) {
				this.lastSelectionOrigin = e, this.lastSelectionTime = Date.now();
			}
			constructor(e) {
				this.view = e, this.lastKeyCode = 0, this.lastKeyTime = 0, this.touchActive = !1, this.lastTouchTime = 0, this.lastTouchX = 0, this.lastTouchY = 0, this.lastFocusTime = 0, this.lastScrollTop = 0, this.lastScrollLeft = 0, this.lastWheelEvent = 0, this.pendingIOSKey = void 0, this.lastIOSMomentumScroll = 0, this.tabFocusMode = -1, this.lastSelectionOrigin = null, this.lastSelectionTime = 0, this.lastContextMenu = 0, this.scrollHandlers = [], this.handlers = Object.create(null), this.composing = -1, this.compositionFirstChange = null, this.compositionEndedAt = 0, this.compositionPendingKey = !1, this.compositionPendingChange = !1, this.insertingText = "", this.insertingTextAt = 0, this.mouseSelection = null, this.draggedContent = null, this.androidSelection = -1, this.androidSelectionNeedsFlush = !1, this.handleEvent = this.handleEvent.bind(this), this.notifiedFocused = e.hasFocus, E.safari && e.contentDOM.addEventListener("input", () => null), E.gecko && sn(e.contentDOM.ownerDocument);
			}
			handleEvent(e) {
				qt(this.view, e) && !this.ignoreDuringComposition(e) && (e.type == "keydown" && this.keydown(e) || (this.view.updateState == 0 ? this.runHandlers(e.type, e) : Promise.resolve().then(() => this.runHandlers(e.type, e))));
			}
			runHandlers(e, t) {
				let n = this.handlers[e];
				if (n) {
					for (let e of n.observers) e(this.view, t);
					for (let e of n.handlers) {
						if (t.defaultPrevented) break;
						if (e(this.view, t)) {
							t.preventDefault();
							break;
						}
					}
				}
			}
			ensureHandlers(e) {
				let t = Vt(e), n = this.handlers, r = this.view.contentDOM;
				for (let e in t) if (e != "scroll") {
					let i = !t[e].handlers.length, a = n[e];
					a && i != !a.handlers.length && (r.removeEventListener(e, this.handleEvent), a = null), a || r.addEventListener(e, this.handleEvent, { passive: i });
				}
				for (let e in n) e != "scroll" && !t[e] && r.removeEventListener(e, this.handleEvent);
				this.handlers = t;
			}
			keydown(e) {
				if (this.lastKeyCode = e.keyCode, this.lastKeyTime = Date.now(), this.composing >= 0 && e.isComposing === !1 && oa(this.view), e.keyCode == 9 && this.tabFocusMode > -1 && (!this.tabFocusMode || Date.now() <= this.tabFocusMode)) return !0;
				if (this.tabFocusMode > 0 && e.keyCode != 27 && Xi.indexOf(e.keyCode) < 0 && (this.tabFocusMode = -1), E.android && E.chrome && !e.synthetic && (e.keyCode == 13 || e.keyCode == 8)) return this.view.observer.delayAndroidKey(e.key, e.keyCode), !0;
				if (E.ios && !e.synthetic && !e.altKey && !e.metaKey && (Ji.some((t) => t.keyCode == e.keyCode) && !e.ctrlKey || Yi.indexOf(e.key) > -1 && e.ctrlKey)) {
					let t = {
						ctrlKey: e.ctrlKey,
						altKey: e.altKey,
						metaKey: e.metaKey,
						shiftKey: e.shiftKey
					};
					t.shiftKey && E.ios && !/^(off|none)$/.test(this.view.contentDOM.autocapitalize) && zt(this.view.win) && (t.shiftKey = !1);
					let n = this.pendingIOSKey = {
						key: e.key,
						keyCode: e.keyCode,
						mods: t
					};
					return setTimeout(() => {
						this.pendingIOSKey == n && this.flushIOSKey();
					}, 50), !0;
				}
				return e.keyCode != 229 && this.view.observer.forceFlush(), !1;
			}
			flushIOSKey(e) {
				let t = this.pendingIOSKey;
				return !t || this.view.observer.pendingRecords().length || t.key == "Enter" && e && e.from < e.to && /^\S+$/.test(e.insert.toString()) ? !1 : (this.pendingIOSKey = void 0, Pe(this.view.contentDOM, t.key, t.keyCode, t.mods));
			}
			ignoreDuringComposition(e) {
				return !/^key/.test(e.type) || e.synthetic ? !1 : this.composing > 0 ? !0 : E.safari && !E.ios && this.compositionPendingKey && Date.now() - this.compositionEndedAt < 100 ? (this.compositionPendingKey = !1, !0) : !1;
			}
			startMouseSelection(e) {
				this.mouseSelection && this.mouseSelection.destroy(), this.mouseSelection = e;
			}
			update(e) {
				this.view.observer.update(e), this.mouseSelection && this.mouseSelection.update(e), this.draggedContent && e.docChanged && (this.draggedContent = this.draggedContent.map(e.changes)), e.transactions.length && (this.lastKeyCode = this.lastSelectionTime = 0);
			}
			destroy() {
				this.mouseSelection && this.mouseSelection.destroy();
			}
			selectionchange() {
				this.androidSelection > -1 && this.scheduleAndroidSelectionEnd();
			}
			startAndroidSelection() {
				this.scheduleAndroidSelectionEnd();
			}
			scheduleAndroidSelectionEnd() {
				this.view.win.clearTimeout(this.androidSelection), this.androidSelection = this.view.win.setTimeout(() => this.endAndroidSelection(), 1e3);
			}
			endAndroidSelection() {
				this.androidSelection > -1 && (this.view.win.clearTimeout(this.androidSelection), this.androidSelection = -1, this.androidSelectionNeedsFlush && (this.androidSelectionNeedsFlush = !1, this.view.docView.updateSelection(!0)));
			}
		}, Ji = [
			{
				key: "Backspace",
				keyCode: 8,
				inputType: "deleteContentBackward"
			},
			{
				key: "Enter",
				keyCode: 13,
				inputType: "insertParagraph"
			},
			{
				key: "Enter",
				keyCode: 13,
				inputType: "insertLineBreak"
			},
			{
				key: "Delete",
				keyCode: 46,
				inputType: "deleteContentForward"
			}
		], Yi = "dthko", Xi = [
			16,
			17,
			18,
			20,
			91,
			92,
			224,
			225
		], Zi = 6, Qi = class {
			constructor(e, t, n, r) {
				this.view = e, this.startEvent = t, this.style = n, this.mustSelect = r, this.scrollSpeed = {
					x: 0,
					y: 0
				}, this.scrolling = -1, this.lastEvent = t, this.scrollParents = ke(e.contentDOM), this.atoms = e.state.facet(hi).map((t) => t(e));
				let i = e.contentDOM.ownerDocument;
				i.addEventListener("mousemove", this.move = this.move.bind(this)), i.addEventListener("mouseup", this.up = this.up.bind(this)), this.extend = t.shiftKey, this.multiple = e.state.facet(_.allowMultipleSelections) && Wt(e, t), this.dragging = Kt(e, t) && Qt(t) == 1 ? null : !1;
			}
			start(e) {
				this.dragging === !1 && this.select(e);
			}
			move(e) {
				if (e.buttons == 0) return this.destroy();
				if (this.dragging || this.dragging == null && Ut(this.startEvent, e) < 10) return;
				this.select(this.lastEvent = e);
				let t = 0, n = 0, r = 0, i = 0, a = this.view.win.innerWidth, o = this.view.win.innerHeight;
				this.scrollParents.x && ({left: r, right: a} = this.scrollParents.x.getBoundingClientRect()), this.scrollParents.y && ({top: i, bottom: o} = this.scrollParents.y.getBoundingClientRect());
				let s = Te({
					left: r,
					right: a,
					top: i,
					bottom: o
				}, et(this.view));
				e.clientX <= s.left + Zi ? t = -Ht(s.left - e.clientX) : e.clientX >= s.right - Zi && (t = Ht(e.clientX - s.right)), e.clientY <= s.top + Zi ? n = -Ht(s.top - e.clientY) : e.clientY >= s.bottom - Zi && (n = Ht(e.clientY - s.bottom)), this.setScrollSpeed(t, n);
			}
			up(e) {
				this.dragging ?? this.select(this.lastEvent), this.dragging || e.preventDefault(), this.destroy();
			}
			destroy() {
				this.setScrollSpeed(0, 0);
				let e = this.view.contentDOM.ownerDocument;
				e.removeEventListener("mousemove", this.move), e.removeEventListener("mouseup", this.up), this.view.inputState.mouseSelection = this.view.inputState.draggedContent = null;
			}
			setScrollSpeed(e, t) {
				this.scrollSpeed = {
					x: e,
					y: t
				}, e || t ? this.scrolling < 0 && (this.scrolling = setInterval(() => this.scroll(), 50)) : this.scrolling > -1 && (clearInterval(this.scrolling), this.scrolling = -1);
			}
			scroll() {
				let { x: e, y: t } = this.scrollSpeed;
				e && this.scrollParents.x && (this.scrollParents.x.scrollLeft += e, e = 0), t && this.scrollParents.y && (this.scrollParents.y.scrollTop += t, t = 0), (e || t) && this.view.win.scrollBy(e, t), this.dragging === !1 && this.select(this.lastEvent);
			}
			select(e) {
				let { view: t } = this, n = Et(this.atoms, this.style.get(e, this.extend, this.multiple));
				(this.mustSelect || !n.eq(t.state.selection, this.dragging === !1)) && this.view.dispatch({
					selection: n,
					userEvent: "select.pointer"
				}), this.mustSelect = !1;
			}
			update(e) {
				e.transactions.some((e) => e.isUserEvent("input.type")) ? this.destroy() : this.style.update(e) && setTimeout(() => this.select(this.lastEvent), 20);
			}
		}, G = /*@__PURE__*/ Object.create(null), K = /*@__PURE__*/ Object.create(null), $i = E.ie && E.ie_version < 15 || E.ios && E.webkit_version < 604, K.scroll = (e) => {
			let t = e.inputState;
			t.lastScrollTop = e.scrollDOM.scrollTop, t.lastScrollLeft = e.scrollDOM.scrollLeft, E.ios && !t.touchActive && (t.lastIOSMomentumScroll = Date.now());
		}, K.wheel = K.mousewheel = (e) => {
			e.inputState.lastWheelEvent = Date.now();
		}, G.keydown = (e, t) => (e.inputState.setSelectionOrigin("select"), t.keyCode == 27 && e.inputState.tabFocusMode != 0 && (e.inputState.tabFocusMode = Date.now() + 2e3), !1), K.touchstart = (e, t) => {
			let n = e.inputState, r = t.targetTouches[0];
			n.touchActive = !0, n.lastTouchTime = Date.now(), r && (n.lastTouchX = r.clientX, n.lastTouchY = r.clientY), n.setSelectionOrigin("select.pointer");
		}, K.touchmove = (e) => {
			e.inputState.setSelectionOrigin("select.pointer");
		}, K.touchend = K.touchcancel = (e, t) => {
			e.inputState.touchActive = !1, E.chrome && E.android && t.type == "touchcancel" && e.inputState.startAndroidSelection();
		}, G.mousedown = (e, t) => {
			if (e.observer.flush(), e.inputState.lastTouchTime > Date.now() - 2e3) return !1;
			let n = null;
			for (let r of e.state.facet(Jr)) if (n = r(e, t)) break;
			if (!n && t.button == 0 && (n = $t(e, t)), n) {
				let r = !e.hasFocus;
				e.inputState.startMouseSelection(new Qi(e, t, n, r)), r && e.observer.ignore(() => {
					Me(e.contentDOM);
					let t = e.root.activeElement;
					t && !t.contains(e.contentDOM) && t.blur();
				});
				let i = e.inputState.mouseSelection;
				if (i) return i.start(t), i.dragging === !1;
			} else e.inputState.setSelectionOrigin("select.pointer");
			return !1;
		}, ea = E.ie && E.ie_version <= 11, ta = null, na = 0, ra = 0, G.dragstart = (e, t) => {
			let { selection: { main: n } } = e.state;
			if (t.target.draggable) {
				let r = e.docView.tile.nearest(t.target);
				if (r && r.isWidget()) {
					let e = r.posAtStart, t = e + r.length;
					(e >= n.to || t <= n.from) && (n = m.undirectionalRange(e, t));
				}
			}
			let { inputState: r } = e;
			return r.mouseSelection && (r.mouseSelection.dragging = !0), r.draggedContent = n, t.dataTransfer && (t.dataTransfer.setData("Text", Yt(e.state, ei, e.state.sliceDoc(n.from, n.to))), t.dataTransfer.effectAllowed = "copyMove"), !1;
		}, G.dragend = (e) => (e.inputState.draggedContent = null, !1), G.drop = (e, t) => {
			if (!t.dataTransfer) return !1;
			if (e.state.readOnly) return !0;
			let n = t.dataTransfer.files;
			if (n && n.length) {
				let r = Array(n.length), i = 0, a = () => {
					++i == n.length && tn(e, t, r.filter((e) => e != null).join(e.state.lineBreak), !1);
				};
				for (let e = 0; e < n.length; e++) {
					let t = new FileReader();
					t.onerror = a, t.onload = () => {
						/[\x00-\x08\x0e-\x1f]{2}/.test(t.result) || (r[e] = t.result), a();
					}, t.readAsText(n[e]);
				}
				return !0;
			}
			{
				let n = t.dataTransfer.getData("Text");
				if (n) return tn(e, t, n, !0), !0;
			}
			return !1;
		}, G.paste = (e, t) => {
			if (e.state.readOnly) return !0;
			e.observer.flush();
			let n = $i ? null : t.clipboardData;
			return n ? (Xt(e, n.getData("text/plain") || n.getData("text/uri-list")), !0) : (Jt(e), !1);
		}, ia = null, G.copy = G.cut = (e, t) => {
			if (!ye(e.contentDOM, e.observer.selectionRange)) return !1;
			let { text: n, ranges: r, linewise: i } = rn(e.state);
			if (!n && !i) return !1;
			ia = i ? n : null, t.type == "cut" && !e.state.readOnly && e.dispatch({
				changes: r,
				scrollIntoView: !0,
				userEvent: "delete.cut"
			});
			let a = $i ? null : t.clipboardData;
			return a ? (a.clearData(), a.setData("text/plain", n), !0) : (nn(e, n), !1);
		}, aa = /*@__PURE__*/ v.define(), K.focus = (e) => {
			e.inputState.lastFocusTime = Date.now(), !e.scrollDOM.scrollTop && (e.inputState.lastScrollTop || e.inputState.lastScrollLeft) && (e.scrollDOM.scrollTop = e.inputState.lastScrollTop, e.scrollDOM.scrollLeft = e.inputState.lastScrollLeft), on(e);
		}, K.blur = (e) => {
			e.observer.clearSelectionRange(), on(e);
		}, K.compositionstart = K.compositionupdate = (e, t) => {
			if (!e.observer.editContext && (e.inputState.compositionFirstChange ?? (e.inputState.compositionFirstChange = !0), e.inputState.composing < 0)) {
				let { main: t } = e.state.selection;
				!t.empty && e.lineBlockAt(t.from).from != e.lineBlockAt(t.to).from && !e.state.readOnly && e.dispatch({
					changes: e.state.selection.ranges.filter((e) => !e.empty).map((e) => ({
						from: e.from,
						to: e.to
					})),
					userEvent: "input"
				}), e.inputState.composing = 0;
			}
		}, oa = K.compositionend = (e) => {
			e.observer.editContext || (e.inputState.composing = -1, e.inputState.compositionEndedAt = Date.now(), e.inputState.compositionPendingKey = !0, e.inputState.compositionPendingChange = e.observer.pendingRecords().length > 0, e.inputState.compositionFirstChange = null, E.chrome && E.android ? e.observer.flushSoon() : e.inputState.compositionPendingChange ? Promise.resolve().then(() => e.observer.flush()) : setTimeout(() => {
				e.inputState.composing < 0 && e.docView.hasComposition && e.update([]);
			}, 50));
		}, K.contextmenu = (e) => {
			e.inputState.endAndroidSelection(), e.inputState.lastContextMenu = Date.now();
		}, G.beforeinput = (e, t) => {
			if (e.inputState.composing >= 0 && t.isComposing === !1 && oa(e), (t.inputType == "insertText" || t.inputType == "insertCompositionText") && (e.inputState.insertingText = t.data, e.inputState.insertingTextAt = Date.now()), t.inputType == "insertReplacementText" && e.observer.editContext) {
				let n = t.dataTransfer?.getData("text/plain"), r = t.getTargetRanges();
				if (n && r.length) {
					let t = r[0];
					return Nt(e, {
						from: e.posAtDOM(t.startContainer, t.startOffset),
						to: e.posAtDOM(t.endContainer, t.endOffset),
						insert: e.state.toText(n)
					}, null), !0;
				}
			}
			let n;
			if (E.chrome && E.android && (n = Ji.find((e) => e.inputType == t.inputType)) && (e.observer.delayAndroidKey(n.key, n.keyCode), n.key == "Backspace" || n.key == "Delete")) {
				let t = window.visualViewport?.height || 0;
				setTimeout(() => {
					(window.visualViewport?.height || 0) > t + 10 && e.hasFocus && (e.contentDOM.blur(), e.focus());
				}, 100);
			}
			return E.ios && t.inputType == "deleteContentForward" && e.observer.flushSoon(), E.safari && t.inputType == "insertText" && e.inputState.composing >= 0 && setTimeout(() => K.compositionend(e, t), 20), !1;
		}, sa = /*@__PURE__*/ new Set(), ca = [
			"pre-wrap",
			"normal",
			"pre-line",
			"break-spaces"
		], la = !1, ua = class {
			constructor(e) {
				this.lineWrapping = e, this.doc = l.empty, this.heightSamples = {}, this.lineHeight = 14, this.charWidth = 7, this.textHeight = 14, this.lineLength = 30;
			}
			heightForGap(e, t) {
				let n = this.doc.lineAt(t).number - this.doc.lineAt(e).number + 1;
				return this.lineWrapping && (n += Math.max(0, Math.ceil((t - e - n * this.lineLength * .5) / this.lineLength))), this.lineHeight * n;
			}
			heightForLine(e) {
				return this.lineWrapping ? (1 + Math.max(0, Math.ceil((e - this.lineLength) / Math.max(1, this.lineLength - 5)))) * this.lineHeight : this.lineHeight;
			}
			setDoc(e) {
				return this.doc = e, this;
			}
			mustRefreshForWrapping(e) {
				return ca.indexOf(e) > -1 != this.lineWrapping;
			}
			mustRefreshForHeights(e) {
				let t = !1;
				for (let n = 0; n < e.length; n++) {
					let r = e[n];
					r < 0 ? n++ : this.heightSamples[Math.floor(r * 10)] || (t = !0, this.heightSamples[Math.floor(r * 10)] = !0);
				}
				return t;
			}
			refresh(e, t, n, r, i, a) {
				let o = ca.indexOf(e) > -1, s = Math.abs(t - this.lineHeight) > .3 || this.lineWrapping != o;
				if (this.lineWrapping = o, this.lineHeight = t, this.charWidth = n, this.textHeight = r, this.lineLength = i, s) {
					this.heightSamples = {};
					for (let e = 0; e < a.length; e++) {
						let t = a[e];
						t < 0 ? e++ : this.heightSamples[Math.floor(t * 10)] = !0;
					}
				}
				return s;
			}
		}, da = class {
			constructor(e, t, n) {
				this.from = e, this.heights = t, this.gaps = n, this.index = 0;
			}
			get more() {
				return this.index < this.heights.length;
			}
			hasGap(e, t) {
				if (this.gaps) {
					for (let n of this.gaps) if (n.from < t && n.to > e) return !0;
				}
				return !1;
			}
		}, q = class e {
			constructor(e, t, n, r, i) {
				this.from = e, this.length = t, this.top = n, this.height = r, this._content = i;
			}
			get type() {
				return typeof this._content == "number" ? O.Text : Array.isArray(this._content) ? this._content : this._content.type;
			}
			get to() {
				return this.from + this.length;
			}
			get bottom() {
				return this.top + this.height;
			}
			get widget() {
				return this._content instanceof Fr ? this._content.widget : null;
			}
			get widgetLineBreaks() {
				return typeof this._content == "number" ? this._content : 0;
			}
			join(t) {
				let n = (Array.isArray(this._content) ? this._content : [this]).concat(Array.isArray(t._content) ? t._content : [t]);
				return new e(this.from, this.length + t.length, this.top, this.height + t.height, n);
			}
		}, J = /*@__PURE__*/ (function(e) {
			return e[e.ByPos = 0] = "ByPos", e[e.ByHeight = 1] = "ByHeight", e[e.ByPosNoHeight = 2] = "ByPosNoHeight", e;
		})(J ||= {}), fa = .001, Y = class e {
			constructor(e, t, n = 2) {
				this.length = e, this.height = t, this.flags = n;
			}
			get outdated() {
				return (this.flags & 2) > 0;
			}
			set outdated(e) {
				this.flags = (e ? 2 : 0) | this.flags & -3;
			}
			setHeight(e) {
				this.height != e && (Math.abs(this.height - e) > fa && (la = !0), this.height = e);
			}
			replace(t, n, r) {
				return e.of(r);
			}
			decomposeLeft(e, t) {
				t.push(this);
			}
			decomposeRight(e, t) {
				t.push(this);
			}
			applyChanges(e, t, n, r) {
				let i = this, a = n.doc;
				for (let o = r.length - 1; o >= 0; o--) {
					let { fromA: s, toA: c, fromB: l, toB: u } = r[o], d = i.lineAt(s, J.ByPosNoHeight, n.setDoc(t), 0, 0), f = d.to >= c ? d : i.lineAt(c, J.ByPosNoHeight, n, 0, 0);
					for (u += f.to - c, c = f.to; o > 0 && d.from <= r[o - 1].toA;) s = r[o - 1].fromA, l = r[o - 1].fromB, o--, s < d.from && (d = i.lineAt(s, J.ByPosNoHeight, n, 0, 0));
					l += d.from - s, s = d.from;
					let p = va.build(n.setDoc(a), e, l, u);
					i = ln(i, i.replace(s, c, p));
				}
				return i.updateHeight(n, 0);
			}
			static empty() {
				return new X(0, 0, 0);
			}
			static of(t) {
				if (t.length == 1) return t[0];
				let n = 0, r = t.length, i = 0, a = 0;
				for (;;) if (n == r) {
					if (i > a * 2) {
						let e = t[n - 1];
						e.break ? t.splice(--n, 1, e.left, null, e.right) : t.splice(--n, 1, e.left, e.right), r += 1 + e.break, i -= e.size;
					} else if (a > i * 2) {
						let e = t[r];
						e.break ? t.splice(r, 1, e.left, null, e.right) : t.splice(r, 1, e.left, e.right), r += 2 + e.break, a -= e.size;
					} else break;
				} else if (i < a) {
					let e = t[n++];
					e && (i += e.size);
				} else {
					let e = t[--r];
					e && (a += e.size);
				}
				let o = !1;
				return t[n - 1] == null ? (o = !0, n--) : t[n] ?? (o = !0, r++), new ga(e.of(t.slice(0, n)), o, e.of(t.slice(r)));
			}
		}, Y.prototype.size = 1, pa = /*@__PURE__*/ k.replace({}), ma = class extends Y {
			constructor(e, t, n) {
				super(e, t), this.deco = n, this.spaceAbove = 0;
			}
			mainBlock(e, t) {
				return new q(t, this.length, e + this.spaceAbove, this.height - this.spaceAbove, this.deco || 0);
			}
			blockAt(e, t, n, r) {
				return this.spaceAbove && e < n + this.spaceAbove ? new q(r, 0, n, this.spaceAbove, pa) : this.mainBlock(n, r);
			}
			lineAt(e, t, n, r, i) {
				let a = this.mainBlock(r, i);
				return this.spaceAbove ? this.blockAt(0, n, r, i).join(a) : a;
			}
			forEachLine(e, t, n, r, i, a) {
				e <= i + this.length && t >= i && a(this.lineAt(0, J.ByPos, n, r, i));
			}
			setMeasuredHeight(e) {
				let t = e.heights[e.index++];
				t < 0 ? (this.spaceAbove = -t, t = e.heights[e.index++]) : this.spaceAbove = 0, this.setHeight(t);
			}
			updateHeight(e, t = 0, n = !1, r) {
				return r && r.from <= t && r.more && this.setMeasuredHeight(r), this.outdated = !1, this;
			}
			toString() {
				return `block(${this.length})`;
			}
		}, X = class e extends ma {
			constructor(e, t, n) {
				super(e, t, null), this.collapsed = 0, this.widgetHeight = 0, this.breaks = 0, this.spaceAbove = n;
			}
			mainBlock(e, t) {
				return new q(t, this.length, e + this.spaceAbove, this.height - this.spaceAbove, this.breaks);
			}
			replace(t, n, r) {
				let i = r[0];
				return r.length == 1 && (i instanceof e || i instanceof ha && i.flags & 4) && Math.abs(this.length - i.length) < 10 ? (i instanceof ha ? i = new e(i.length, this.height, this.spaceAbove) : i.height = this.height, this.outdated || (i.outdated = !1), i) : Y.of(r);
			}
			updateHeight(e, t = 0, n = !1, r) {
				let i = n || this.outdated;
				return r && r.from <= t && r.more && (this.setMeasuredHeight(r), r.hasGap(t, t + this.length) && (i = !0)), i && (this.spaceAbove = 0, this.setHeight(Math.max(this.widgetHeight, e.heightForLine(this.length - this.collapsed)) + this.breaks * e.lineHeight)), this.outdated = !1, this;
			}
			toString() {
				return `line(${this.length}${this.collapsed ? -this.collapsed : ""}${this.widgetHeight ? ":" + this.widgetHeight : ""})`;
			}
		}, ha = class e extends Y {
			constructor(e) {
				super(e, 0);
			}
			heightMetrics(e, t) {
				let n = e.doc.lineAt(t).number, r = e.doc.lineAt(t + this.length).number, i = r - n + 1, a, o = 0;
				if (e.lineWrapping) {
					let t = Math.min(this.height, e.lineHeight * i);
					a = t / i, this.length > i + 1 && (o = (this.height - t) / (this.length - i - 1));
				} else a = this.height / i;
				return {
					firstLine: n,
					lastLine: r,
					perLine: a,
					perChar: o
				};
			}
			blockAt(e, t, n, r) {
				let { firstLine: i, lastLine: a, perLine: o, perChar: s } = this.heightMetrics(t, r);
				if (t.lineWrapping) {
					let i = r + (e < t.lineHeight ? 0 : Math.round(Math.max(0, Math.min(1, (e - n) / this.height)) * this.length)), a = t.doc.lineAt(i), c = o + a.length * s, l = Math.max(n, e - c / 2);
					return new q(a.from, a.length, l, c, 0);
				}
				{
					let r = Math.max(0, Math.min(a - i, Math.floor((e - n) / o))), { from: s, length: c } = t.doc.line(i + r);
					return new q(s, c, n + o * r, o, 0);
				}
			}
			lineAt(e, t, n, r, i) {
				if (t == J.ByHeight) return this.blockAt(e, n, r, i);
				if (t == J.ByPosNoHeight) {
					let { from: t, to: r } = n.doc.lineAt(e);
					return new q(t, r - t, 0, 0, 0);
				}
				let { firstLine: a, perLine: o, perChar: s } = this.heightMetrics(n, i), c = n.doc.lineAt(e), l = o + c.length * s, u = c.number - a, d = r + o * u + s * (c.from - i - u);
				return new q(c.from, c.length, Math.max(r, Math.min(d, r + this.height - l)), l, 0);
			}
			forEachLine(e, t, n, r, i, a) {
				e = Math.max(e, i), t = Math.min(t, i + this.length);
				let { firstLine: o, perLine: s, perChar: c } = this.heightMetrics(n, i);
				for (let l = e, u = r; l <= t;) {
					let t = n.doc.lineAt(l);
					if (l == e) {
						let n = t.number - o;
						u += s * n + c * (e - i - n);
					}
					let r = s + c * t.length;
					a(new q(t.from, t.length, u, r, 0)), u += r, l = t.to + 1;
				}
			}
			replace(t, n, r) {
				let i = this.length - n;
				if (i > 0) {
					let t = r[r.length - 1];
					t instanceof e ? r[r.length - 1] = new e(t.length + i) : r.push(null, new e(i - 1));
				}
				if (t > 0) {
					let n = r[0];
					n instanceof e ? r[0] = new e(t + n.length) : r.unshift(new e(t - 1), null);
				}
				return Y.of(r);
			}
			decomposeLeft(t, n) {
				n.push(new e(t - 1), null);
			}
			decomposeRight(t, n) {
				n.push(null, new e(this.length - t - 1));
			}
			updateHeight(t, n = 0, r = !1, i) {
				let a = n + this.length;
				if (i && i.from <= n + this.length && i.more) {
					let r = [], o = Math.max(n, i.from), s = -1;
					for (i.from > n && r.push(new e(i.from - n - 1).updateHeight(t, n)); o <= a && i.more;) {
						let e = t.doc.lineAt(o).length;
						r.length && r.push(null);
						let n = i.heights[i.index++], a = 0;
						n < 0 && (a = -n, n = i.heights[i.index++]), s == -1 ? s = n : Math.abs(n - s) >= fa && (s = -2);
						let c = new X(e, n, a);
						c.outdated = !1, r.push(c), o += e + 1;
					}
					o <= a && r.push(null, new e(a - o).updateHeight(t, o));
					let c = Y.of(r);
					return (s < 0 || Math.abs(c.height - this.height) >= fa || Math.abs(s - this.heightMetrics(t, n).perLine) >= fa) && (la = !0), ln(this, c);
				}
				return (r || this.outdated) && (this.setHeight(t.heightForGap(n, n + this.length)), this.outdated = !1), this;
			}
			toString() {
				return `gap(${this.length})`;
			}
		}, ga = class extends Y {
			constructor(e, t, n) {
				super(e.length + +!!t + n.length, e.height + n.height, +!!t | (e.outdated || n.outdated ? 2 : 0)), this.left = e, this.right = n, this.size = e.size + n.size;
			}
			get break() {
				return this.flags & 1;
			}
			blockAt(e, t, n, r) {
				let i = n + this.left.height;
				return e < i ? this.left.blockAt(e, t, n, r) : this.right.blockAt(e, t, i, r + this.left.length + this.break);
			}
			lineAt(e, t, n, r, i) {
				let a = r + this.left.height, o = i + this.left.length + this.break, s = t == J.ByHeight ? e < a : e < o, c = s ? this.left.lineAt(e, t, n, r, i) : this.right.lineAt(e, t, n, a, o);
				if (this.break || (s ? c.to < o : c.from > o)) return c;
				let l = t == J.ByPosNoHeight ? J.ByPosNoHeight : J.ByPos;
				return s ? c.join(this.right.lineAt(o, l, n, a, o)) : this.left.lineAt(o, l, n, r, i).join(c);
			}
			forEachLine(e, t, n, r, i, a) {
				let o = r + this.left.height, s = i + this.left.length + this.break;
				if (this.break) e < s && this.left.forEachLine(e, t, n, r, i, a), t >= s && this.right.forEachLine(e, t, n, o, s, a);
				else {
					let c = this.lineAt(s, J.ByPos, n, r, i);
					e < c.from && this.left.forEachLine(e, Math.min(t, c.from - 1), n, r, i, a), c.to >= e && c.from <= t && a(c), t > c.to && this.right.forEachLine(Math.max(e, c.to + 1), t, n, o, s, a);
				}
			}
			replace(e, t, n) {
				let r = this.left.length + this.break;
				if (t < r) return this.balanced(this.left.replace(e, t, n), this.right);
				if (e > this.left.length) return this.balanced(this.left, this.right.replace(e - r, t - r, n));
				let i = [];
				e > 0 && this.decomposeLeft(e, i);
				let a = i.length;
				for (let e of n) i.push(e);
				if (e > 0 && un(i, a - 1), t < this.length) {
					let e = i.length;
					this.decomposeRight(t, i), un(i, e);
				}
				return Y.of(i);
			}
			decomposeLeft(e, t) {
				let n = this.left.length;
				if (e <= n) return this.left.decomposeLeft(e, t);
				t.push(this.left), this.break && (n++, e >= n && t.push(null)), e > n && this.right.decomposeLeft(e - n, t);
			}
			decomposeRight(e, t) {
				let n = this.left.length, r = n + this.break;
				if (e >= r) return this.right.decomposeRight(e - r, t);
				e < n && this.left.decomposeRight(e, t), this.break && e < r && t.push(null), t.push(this.right);
			}
			balanced(e, t) {
				return e.size > 2 * t.size || t.size > 2 * e.size ? Y.of(this.break ? [
					e,
					null,
					t
				] : [e, t]) : (this.left = ln(this.left, e), this.right = ln(this.right, t), this.setHeight(e.height + t.height), this.outdated = e.outdated || t.outdated, this.size = e.size + t.size, this.length = e.length + this.break + t.length, this);
			}
			updateHeight(e, t = 0, n = !1, r) {
				let { left: i, right: a } = this, o = t + i.length + this.break, s = null;
				return r && r.from <= t + i.length && r.more ? s = i = i.updateHeight(e, t, n, r) : i.updateHeight(e, t, n), r && r.from <= o + a.length && r.more ? s = a = a.updateHeight(e, o, n, r) : a.updateHeight(e, o, n), s ? this.balanced(i, a) : (this.height = this.left.height + this.right.height, this.outdated = !1, this);
			}
			toString() {
				return this.left + (this.break ? " " : "-") + this.right;
			}
		}, _a = 5, va = class e {
			constructor(e, t) {
				this.pos = e, this.oracle = t, this.nodes = [], this.lineStart = -1, this.lineEnd = -1, this.covering = null, this.writtenTo = e;
			}
			get isCovered() {
				return this.covering && this.nodes[this.nodes.length - 1] == this.covering;
			}
			span(e, t) {
				if (this.lineStart > -1) {
					let e = Math.min(t, this.lineEnd), n = this.nodes[this.nodes.length - 1];
					n instanceof X ? n.length += e - this.pos : (e > this.pos || !this.isCovered) && this.nodes.push(new X(e - this.pos, -1, 0)), this.writtenTo = e, t > e && (this.nodes.push(null), this.writtenTo++, this.lineStart = -1);
				}
				this.pos = t;
			}
			point(e, t, n) {
				if (e < t || n.heightRelevant) {
					let r = n.widget ? n.widget.estimatedHeight : 0, i = n.widget ? n.widget.lineBreaks : 0;
					r < 0 && (r = this.oracle.lineHeight);
					let a = t - e;
					n.block ? this.addBlock(new ma(a, r, n)) : (a || i || r >= _a) && this.addLineDeco(r, i, a);
				} else t > e && this.span(e, t);
				this.lineEnd > -1 && this.lineEnd < this.pos && (this.lineEnd = this.oracle.doc.lineAt(this.pos).to);
			}
			enterLine() {
				if (this.lineStart > -1) return;
				let { from: e, to: t } = this.oracle.doc.lineAt(this.pos);
				this.lineStart = e, this.lineEnd = t, this.writtenTo < e && ((this.writtenTo < e - 1 || this.nodes[this.nodes.length - 1] == null) && this.nodes.push(this.blankContent(this.writtenTo, e - 1)), this.nodes.push(null)), this.pos > e && this.nodes.push(new X(this.pos - e, -1, 0)), this.writtenTo = this.pos;
			}
			blankContent(e, t) {
				let n = new ha(t - e);
				return this.oracle.doc.lineAt(e).to == t && (n.flags |= 4), n;
			}
			ensureLine() {
				this.enterLine();
				let e = this.nodes.length ? this.nodes[this.nodes.length - 1] : null;
				if (e instanceof X) return e;
				let t = new X(0, -1, 0);
				return this.nodes.push(t), t;
			}
			addBlock(e) {
				this.enterLine();
				let t = e.deco;
				t && t.startSide > 0 && !this.isCovered && this.ensureLine(), this.nodes.push(e), this.writtenTo = this.pos += e.length, t && t.endSide > 0 && (this.covering = e);
			}
			addLineDeco(e, t, n) {
				let r = this.ensureLine();
				r.length += n, r.collapsed += n, r.widgetHeight = Math.max(r.widgetHeight, e), r.breaks += t, this.writtenTo = this.pos += n;
			}
			finish(e) {
				let t = this.nodes.length == 0 ? null : this.nodes[this.nodes.length - 1];
				this.lineStart > -1 && !(t instanceof X) && !this.isCovered ? this.nodes.push(new X(0, -1, 0)) : (this.writtenTo < this.pos || t == null) && this.nodes.push(this.blankContent(this.writtenTo, this.pos));
				let n = e;
				for (let e of this.nodes) e instanceof X && e.updateHeight(this.oracle, n), n += e ? e.length : 1;
				return this.nodes;
			}
			static build(t, n, r, i) {
				let a = new e(r, t);
				return s.spans(n, r, i, a, 0), a.finish(r);
			}
		}, ya = class {
			constructor() {
				this.changes = [];
			}
			compareRange() {}
			comparePoint(e, t, n, r) {
				(e < t || n && n.heightRelevant || r && r.heightRelevant) && ge(e, t, this.changes, 5);
			}
		}, ba = class {
			constructor(e, t, n, r) {
				this.from = e, this.to = t, this.size = n, this.displaySize = r;
			}
			static same(e, t) {
				if (e.length != t.length) return !1;
				for (let n = 0; n < e.length; n++) {
					let r = e[n], i = t[n];
					if (r.from != i.from || r.to != i.to || r.size != i.size) return !1;
				}
				return !0;
			}
			draw(e, t) {
				return k.replace({ widget: new xa(this.displaySize * (t ? e.scaleY : e.scaleX), t) }).range(this.from, this.to);
			}
		}, xa = class extends D {
			constructor(e, t) {
				super(), this.size = e, this.vertical = t;
			}
			eq(e) {
				return e.size == this.size && e.vertical == this.vertical;
			}
			toDOM() {
				let e = document.createElement("div");
				return this.vertical ? e.style.height = this.size + "px" : (e.style.width = this.size + "px", e.style.height = "2px", e.style.display = "inline-block"), e;
			}
			get estimatedHeight() {
				return this.vertical ? this.size : -1;
			}
		}, Sa = class {
			constructor(e, t) {
				this.view = e, this.state = t, this.pixelViewport = {
					left: 0,
					right: window.innerWidth,
					top: 0,
					bottom: 0
				}, this.inView = !0, this.paddingTop = 0, this.paddingBottom = 0, this.contentDOMWidth = 0, this.contentDOMHeight = 0, this.editorHeight = 0, this.editorWidth = 0, this.scaleX = 1, this.scaleY = 1, this.scrollOffset = 0, this.scrolledToBottom = !1, this.scrollAnchorPos = 0, this.scrollAnchorHeight = -1, this.scaler = wa, this.scrollTarget = null, this.printing = !1, this.mustMeasureContent = !0, this.defaultTextDirection = P.LTR, this.visibleRanges = [], this.mustEnforceCursorAssoc = !1;
				let n = t.facet(di).some((e) => typeof e != "function" && e.class == "cm-lineWrapping");
				this.heightOracle = new ua(n), this.stateDeco = yn(t), this.heightMap = Y.empty().applyChanges(this.stateDeco, l.empty, this.heightOracle.setDoc(t.doc), [new B(0, 0, 0, t.doc.length)]);
				for (let e = 0; e < 2 && (this.viewport = this.getViewport(0, null), this.updateForViewport()); e++);
				this.updateViewportLines(), this.lineGaps = this.ensureLineGaps([]), this.lineGapDeco = k.set(this.lineGaps.map((e) => e.draw(this, n))), this.scrollParent = e.scrollDOM, this.computeVisibleRanges();
			}
			updateForViewport() {
				let e = [this.viewport], { main: t } = this.state.selection;
				for (let n = 0; n <= 1; n++) {
					let r = n ? t.head : t.anchor;
					if (!e.some(({ from: e, to: t }) => r >= e && r <= t)) {
						let { from: t, to: n } = this.lineBlockAt(r);
						e.push(new Ca(t, n));
					}
				}
				return this.viewports = e.sort((e, t) => e.from - t.from), this.updateScaler();
			}
			updateScaler() {
				let e = this.scaler;
				return this.scaler = this.heightMap.height <= 7e6 ? wa : Ta.get(this.heightOracle, this.heightMap, this.viewports), e.eq(this.scaler) ? 0 : 2;
			}
			updateViewportLines() {
				this.viewportLines = [], this.heightMap.forEachLine(this.viewport.from, this.viewport.to, this.heightOracle.setDoc(this.state.doc), 0, 0, (e) => {
					this.viewportLines.push(bn(e, this.scaler));
				});
			}
			update(e, t = null) {
				this.state = e.state;
				let n = this.stateDeco;
				this.stateDeco = yn(this.state);
				let r = e.changedRanges, i = B.extendWithRanges(r, dn(n, this.stateDeco, e ? e.changes : g.empty(this.state.doc.length))), a = this.heightMap.height, o = this.scrolledToBottom ? null : this.scrollAnchorAt(this.scrollOffset);
				cn(), this.heightMap = this.heightMap.applyChanges(this.stateDeco, e.startState.doc, this.heightOracle.setDoc(this.state.doc), i), (this.heightMap.height != a || la) && (e.flags |= 2), o ? (this.scrollAnchorPos = e.changes.mapPos(o.from, -1), this.scrollAnchorHeight = o.top) : (this.scrollAnchorPos = -1, this.scrollAnchorHeight = a);
				let s = i.length ? this.mapViewport(this.viewport, e.changes) : this.viewport;
				(t && (t.range.head < s.from || t.range.head > s.to) || !this.viewportIsAppropriate(s)) && (s = this.getViewport(0, t));
				let c = s.from != this.viewport.from || s.to != this.viewport.to;
				this.viewport = s, e.flags |= this.updateForViewport(), (c || !e.changes.empty || e.flags & 2) && this.updateViewportLines(), (this.lineGaps.length || this.viewport.to - this.viewport.from > 4e3) && this.updateLineGaps(this.ensureLineGaps(this.mapLineGaps(this.lineGaps, e.changes))), e.flags |= this.computeVisibleRanges(e.changes), t && (this.scrollTarget = t), !this.mustEnforceCursorAssoc && (e.selectionSet || e.focusChanged) && e.view.lineWrapping && e.state.selection.main.empty && e.state.selection.main.assoc && !e.state.facet(ni) && (this.mustEnforceCursorAssoc = !0);
			}
			measure() {
				let { view: e } = this, t = e.contentDOM, n = window.getComputedStyle(t), r = this.heightOracle, i = n.whiteSpace;
				this.defaultTextDirection = n.direction == "rtl" ? P.RTL : P.LTR;
				let a = this.heightOracle.mustRefreshForWrapping(i) || this.mustMeasureContent === "refresh", o = t.getBoundingClientRect(), s = a || this.mustMeasureContent || this.contentDOMHeight != o.height;
				this.contentDOMHeight = o.height, this.mustMeasureContent = !1;
				let c = 0, u = 0;
				if (o.width && o.height) {
					let { scaleX: e, scaleY: n } = De(t, o);
					(e > .005 && Math.abs(this.scaleX - e) > .005 || n > .005 && Math.abs(this.scaleY - n) > .005) && (this.scaleX = e, this.scaleY = n, c |= 16, a = s = !0);
				}
				let d = (parseInt(n.paddingTop) || 0) * this.scaleY, f = (parseInt(n.paddingBottom) || 0) * this.scaleY;
				(this.paddingTop != d || this.paddingBottom != f) && (this.paddingTop = d, this.paddingBottom = f, c |= 18), this.editorWidth != e.scrollDOM.clientWidth && (r.lineWrapping && (s = !0), this.editorWidth = e.scrollDOM.clientWidth, c |= 16);
				let p = ke(this.view.contentDOM, !1).y;
				p != this.scrollParent && (this.scrollParent = p, this.scrollAnchorHeight = -1, this.scrollOffset = 0);
				let m = this.getScrollOffset();
				this.scrollOffset != m && (this.scrollAnchorHeight = -1, this.scrollOffset = m), this.scrolledToBottom = Le(this.scrollParent || e.win);
				let h = (this.printing ? mn : fn)(t, this.paddingTop), g = h.top - this.pixelViewport.top, _ = h.bottom - this.pixelViewport.bottom;
				this.pixelViewport = h;
				let v = this.pixelViewport.bottom > this.pixelViewport.top && this.pixelViewport.right > this.pixelViewport.left;
				if (v != this.inView && (this.inView = v, v && (s = !0)), !this.inView && !this.scrollTarget && !pn(e.dom)) return 0;
				let y = o.width, b = this.contentDOMWidth;
				if ((b != y || this.editorHeight != e.scrollDOM.clientHeight) && (this.contentDOMWidth = o.width, this.editorHeight = e.scrollDOM.clientHeight, c |= 16), s) {
					let t = e.docView.measureVisibleLineHeights(this.viewport);
					if (r.mustRefreshForHeights(t) && (a = !0), a || r.lineWrapping && Math.abs(y - b) > r.charWidth) {
						let { lineHeight: n, charWidth: o, textHeight: s } = e.docView.measureTextSize();
						a = n > 0 && r.refresh(i, n, o, s, Math.max(5, y / o), t), a && (e.docView.minWidth = 0, c |= 16);
					}
					g > 0 && _ > 0 ? u = Math.max(g, _) : g < 0 && _ < 0 && (u = Math.min(g, _)), cn();
					for (let n of this.viewports) {
						let i = n.from == this.viewport.from ? t : e.docView.measureVisibleLineHeights(n), o = this.lineGaps.length && this.heightOracle.lineWrapping ? this.lineGaps : null;
						this.heightMap = (a ? Y.empty().applyChanges(this.stateDeco, l.empty, this.heightOracle, [new B(0, 0, 0, e.state.doc.length)]) : this.heightMap).updateHeight(r, 0, a, new da(n.from, i, o));
					}
					la && (c |= 2);
				}
				let x = !this.viewportIsAppropriate(this.viewport, u) || this.scrollTarget && (this.scrollTarget.range.head < this.viewport.from || this.scrollTarget.range.head > this.viewport.to);
				return x && (c & 2 && (c |= this.updateScaler()), this.viewport = this.getViewport(u, this.scrollTarget), c |= this.updateForViewport()), (c & 2 || x) && this.updateViewportLines(), (this.lineGaps.length || this.viewport.to - this.viewport.from > 4e3) && this.updateLineGaps(this.ensureLineGaps(a ? [] : this.lineGaps, e)), c |= this.computeVisibleRanges(), this.mustEnforceCursorAssoc && (this.mustEnforceCursorAssoc = !1, e.docView.enforceCursorAssoc()), c;
			}
			setMustMeasure() {
				this.mustMeasureContent ||= !0;
			}
			get visibleTop() {
				return this.scaler.fromDOM(this.pixelViewport.top);
			}
			get visibleBottom() {
				return this.scaler.fromDOM(this.pixelViewport.bottom);
			}
			getViewport(e, t) {
				let n = .5 - Math.max(-.5, Math.min(.5, e / 1e3 / 2)), r = this.heightMap, i = this.heightOracle, { visibleTop: a, visibleBottom: o } = this, s = new Ca(r.lineAt(a - n * 1e3, J.ByHeight, i, 0, 0).from, r.lineAt(o + (1 - n) * 1e3, J.ByHeight, i, 0, 0).to);
				if (t) {
					let { head: e } = t.range;
					if (e < s.from || e > s.to) {
						let n = Math.min(this.editorHeight, this.pixelViewport.bottom - this.pixelViewport.top), a = r.lineAt(e, J.ByPos, i, 0, 0), o;
						o = t.y == "center" ? (a.top + a.bottom) / 2 - n / 2 : t.y == "start" || t.y == "nearest" && e < s.from ? a.top : a.bottom - n, s = new Ca(r.lineAt(o - 500, J.ByHeight, i, 0, 0).from, r.lineAt(o + n + 500, J.ByHeight, i, 0, 0).to);
					}
				}
				return s;
			}
			mapViewport(e, t) {
				let n = t.mapPos(e.from, -1), r = t.mapPos(e.to, 1);
				return new Ca(this.heightMap.lineAt(n, J.ByPos, this.heightOracle, 0, 0).from, this.heightMap.lineAt(r, J.ByPos, this.heightOracle, 0, 0).to);
			}
			viewportIsAppropriate({ from: e, to: t }, n = 0) {
				if (!this.inView) return !0;
				let { top: r } = this.heightMap.lineAt(e, J.ByPos, this.heightOracle, 0, 0), { bottom: i } = this.heightMap.lineAt(t, J.ByPos, this.heightOracle, 0, 0), { visibleTop: a, visibleBottom: o } = this;
				return (e == 0 || r <= a - Math.max(10, Math.min(-n, 250))) && (t == this.state.doc.length || i >= o + Math.max(10, Math.min(n, 250))) && r > a - 2e3 && i < o + 2e3;
			}
			mapLineGaps(e, t) {
				if (!e.length || t.empty) return e;
				let n = [];
				for (let r of e) t.touchesRange(r.from, r.to) || n.push(new ba(t.mapPos(r.from), t.mapPos(r.to), r.size, r.displaySize));
				return n;
			}
			ensureLineGaps(e, t) {
				let n = this.heightOracle.lineWrapping, r = n ? 1e4 : 2e3, i = r >> 1, a = r << 1;
				if (this.defaultTextDirection != P.LTR && !n) return [];
				let o = [], s = (r, a, c, l) => {
					if (a - r < i) return;
					let u = this.state.selection.main, d = [u.from];
					u.empty || d.push(u.to);
					for (let e of d) if (e > r && e < a) {
						s(r, e - 10, c, l), s(e + 10, a, c, l);
						return;
					}
					let f = vn(e, (e) => e.from >= c.from && e.to <= c.to && Math.abs(e.from - r) < i && Math.abs(e.to - a) < i && !d.some((t) => e.from < t && e.to > t));
					if (!f) {
						if (a < c.to && t && n && t.visibleRanges.some((e) => e.from <= a && e.to >= a)) {
							let e = t.moveToLineBoundary(m.cursor(a), !1, !0).head;
							e > r && (a = e);
						}
						let e = this.gapSize(c, r, a, l);
						f = new ba(r, a, e, n || e < 2e6 ? e : 2e6);
					}
					o.push(f);
				}, c = (t) => {
					if (t.length < a || t.type != O.Text) return;
					let i = hn(t.from, t.to, this.stateDeco);
					if (i.total < a) return;
					let o = this.scrollTarget ? this.scrollTarget.range.head : null, c, l;
					if (n) {
						let e = r / this.heightOracle.lineLength * this.heightOracle.lineHeight, n, a;
						if (o != null) {
							let r = _n(i, o), s = ((this.visibleBottom - this.visibleTop) / 2 + e) / t.height;
							n = r - s, a = r + s;
						} else n = (this.visibleTop - t.top - e) / t.height, a = (this.visibleBottom - t.top + e) / t.height;
						c = gn(i, n), l = gn(i, a);
					} else {
						let n = i.total * this.heightOracle.charWidth, a = r * this.heightOracle.charWidth, s = 0;
						if (n > 2e6) for (let n of e) n.from >= t.from && n.from < t.to && n.size != n.displaySize && n.from * this.heightOracle.charWidth + s < this.pixelViewport.left && (s = n.size - n.displaySize);
						let u = this.pixelViewport.left + s, d = this.pixelViewport.right + s, f, p;
						if (o != null) {
							let e = _n(i, o), t = ((d - u) / 2 + a) / n;
							f = e - t, p = e + t;
						} else f = (u - a) / n, p = (d + a) / n;
						c = gn(i, f), l = gn(i, p);
					}
					c > t.from && s(t.from, c, t, i), l < t.to && s(l, t.to, t, i);
				};
				for (let e of this.viewportLines) Array.isArray(e.type) ? e.type.forEach(c) : c(e);
				return o;
			}
			gapSize(e, t, n, r) {
				let i = _n(r, n) - _n(r, t);
				return this.heightOracle.lineWrapping ? e.height * i : r.total * this.heightOracle.charWidth * i;
			}
			updateLineGaps(e) {
				ba.same(e, this.lineGaps) || (this.lineGaps = e, this.lineGapDeco = k.set(e.map((e) => e.draw(this, this.heightOracle.lineWrapping))));
			}
			computeVisibleRanges(e) {
				let t = this.stateDeco;
				this.lineGaps.length && (t = t.concat(this.lineGapDeco));
				let n = [];
				s.spans(t, this.viewport.from, this.viewport.to, {
					span(e, t) {
						n.push({
							from: e,
							to: t
						});
					},
					point() {}
				}, 20);
				let r = 0;
				if (n.length != this.visibleRanges.length) r = 12;
				else for (let t = 0; t < n.length && !(r & 8); t++) {
					let i = this.visibleRanges[t], a = n[t];
					(i.from != a.from || i.to != a.to) && (r |= 4, e && e.mapPos(i.from, -1) == a.from && e.mapPos(i.to, 1) == a.to || (r |= 8));
				}
				return this.visibleRanges = n, r;
			}
			lineBlockAt(e) {
				return e >= this.viewport.from && e <= this.viewport.to && this.viewportLines.find((t) => t.from <= e && t.to >= e) || bn(this.heightMap.lineAt(e, J.ByPos, this.heightOracle, 0, 0), this.scaler);
			}
			lineBlockAtHeight(e) {
				return e >= this.viewportLines[0].top && e <= this.viewportLines[this.viewportLines.length - 1].bottom && this.viewportLines.find((t) => t.top <= e && t.bottom >= e) || bn(this.heightMap.lineAt(this.scaler.fromDOM(e), J.ByHeight, this.heightOracle, 0, 0), this.scaler);
			}
			getScrollOffset() {
				return this.scrollParent == this.view.scrollDOM ? this.scrollParent.scrollTop * this.scaleY : (this.scrollParent ? this.scrollParent.getBoundingClientRect().top : 0) - this.view.contentDOM.getBoundingClientRect().top;
			}
			scrollAnchorAt(e) {
				let t = this.lineBlockAtHeight(e + 12 - this.paddingTop);
				return t.from >= this.viewport.from || this.viewportLines[0].top - e > 200 ? t : this.viewportLines[0];
			}
			elementAtHeight(e) {
				return bn(this.heightMap.blockAt(this.scaler.fromDOM(e), this.heightOracle, 0, 0), this.scaler);
			}
			get docHeight() {
				return this.scaler.toDOM(this.heightMap.height);
			}
			get contentHeight() {
				return this.docHeight + this.paddingTop + this.paddingBottom;
			}
		}, Ca = class {
			constructor(e, t) {
				this.from = e, this.to = t;
			}
		}, wa = {
			toDOM(e) {
				return e;
			},
			fromDOM(e) {
				return e;
			},
			scale: 1,
			eq(e) {
				return e == this;
			}
		}, Ta = class e {
			constructor(e, t) {
				this.scale = e, this.viewports = t;
			}
			static get(t, n, r) {
				let i = 0, a = 0, o = 0, s = r.map(({ from: e, to: r }) => {
					let a = n.lineAt(e, J.ByPos, t, 0, 0).top, o = n.lineAt(r, J.ByPos, t, 0, 0).bottom;
					return i += o - a, {
						from: e,
						to: r,
						top: a,
						bottom: o,
						domTop: 0,
						domBottom: 0
					};
				});
				if (n.height - i < 10) return wa;
				let c = (7e6 - i) / (n.height - i);
				for (let e of s) e.domTop = o + (e.top - a) * c, o = e.domBottom = e.domTop + (e.bottom - e.top), a = e.bottom;
				return new e(c, s);
			}
			toDOM(e) {
				for (let t = 0, n = 0, r = 0;; t++) {
					let i = t < this.viewports.length ? this.viewports[t] : null;
					if (!i || e < i.top) return r + (e - n) * this.scale;
					if (e <= i.bottom) return i.domTop + (e - i.top);
					n = i.bottom, r = i.domBottom;
				}
			}
			fromDOM(e) {
				for (let t = 0, n = 0, r = 0;; t++) {
					let i = t < this.viewports.length ? this.viewports[t] : null;
					if (!i || e < i.domTop) return n + (e - r) / this.scale;
					if (e <= i.domBottom) return i.top + (e - i.domTop);
					n = i.bottom, r = i.domBottom;
				}
			}
			eq(t) {
				return t instanceof e && this.scale == t.scale && this.viewports.length == t.viewports.length && this.viewports.every((e, n) => e.from == t.viewports[n].from && e.to == t.viewports[n].to);
			}
		}, Ea = /*@__PURE__*/ o.define({ combine: (e) => e.join(" ") }), Da = /*@__PURE__*/ o.define({ combine: (e) => e.indexOf(!0) > -1 }), Oa = /*@__PURE__*/ ne.newName(), ka = /*@__PURE__*/ ne.newName(), Aa = /*@__PURE__*/ ne.newName(), ja = {
			"&light": "." + ka,
			"&dark": "." + Aa
		}, Ma = /*@__PURE__*/ xn("." + Oa, {
			"&": {
				position: "relative !important",
				boxSizing: "border-box",
				"&.cm-focused": { outline: "1px dotted #212121" },
				display: "flex !important",
				flexDirection: "column"
			},
			".cm-scroller": {
				display: "flex !important",
				alignItems: "flex-start !important",
				fontFamily: "monospace",
				lineHeight: 1.4,
				height: "100%",
				overflowX: "auto",
				position: "relative",
				zIndex: 0,
				overflowAnchor: "none"
			},
			".cm-content": {
				margin: 0,
				flexGrow: 2,
				flexShrink: 0,
				display: "block",
				whiteSpace: "pre",
				wordWrap: "normal",
				boxSizing: "border-box",
				minHeight: "100%",
				padding: "4px 0",
				outline: "none",
				"&[contenteditable=true]": { WebkitUserModify: "read-write-plaintext-only" }
			},
			".cm-lineWrapping": {
				whiteSpace_fallback: "pre-wrap",
				whiteSpace: "break-spaces",
				wordBreak: "break-word",
				overflowWrap: "anywhere",
				flexShrink: 1
			},
			"&light .cm-content": { caretColor: "black" },
			"&dark .cm-content": { caretColor: "white" },
			".cm-line": {
				display: "block",
				padding: "0 2px 0 6px"
			},
			".cm-layer": {
				userSelect: "none",
				position: "absolute",
				left: 0,
				top: 0,
				contain: "size style",
				"& > *": { position: "absolute" }
			},
			"&light .cm-selectionBackground": { background: "#d9d9d9" },
			"&dark .cm-selectionBackground": { background: "#222" },
			"&light.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground": { background: "#d7d4f0" },
			"&dark.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground": { background: "#233" },
			".cm-cursorLayer": { pointerEvents: "none" },
			"&.cm-focused > .cm-scroller > .cm-cursorLayer": { animation: "steps(1) cm-blink 1.2s infinite" },
			"@keyframes cm-blink": {
				"0%": {},
				"50%": { opacity: 0 },
				"100%": {}
			},
			"@keyframes cm-blink2": {
				"0%": {},
				"50%": { opacity: 0 },
				"100%": {}
			},
			".cm-cursor, .cm-dropCursor": {
				borderLeft: "1.2px solid black",
				marginLeft: "-0.6px",
				pointerEvents: "none"
			},
			".cm-cursor": { display: "none" },
			"&dark .cm-cursor": { borderLeftColor: "#ddd" },
			".cm-selectionHandle": {
				backgroundColor: "currentColor",
				width: "1.5px"
			},
			".cm-selectionHandle-start::before, .cm-selectionHandle-end::before": {
				content: "\"\"",
				backgroundColor: "inherit",
				borderRadius: "50%",
				width: "8px",
				height: "8px",
				position: "absolute",
				left: "-3.25px"
			},
			".cm-selectionHandle-start::before": { top: "-8px" },
			".cm-selectionHandle-end::before": { bottom: "-8px" },
			".cm-dropCursor": { position: "absolute" },
			"&.cm-focused > .cm-scroller > .cm-cursorLayer .cm-cursor": { display: "block" },
			".cm-iso": { unicodeBidi: "isolate" },
			".cm-announced": {
				position: "fixed",
				top: "-10000px"
			},
			"@media print": { ".cm-announced": { display: "none" } },
			"&light .cm-activeLine": { backgroundColor: "#cceeff44" },
			"&dark .cm-activeLine": { backgroundColor: "#99eeff33" },
			"&light .cm-specialChar": { color: "red" },
			"&dark .cm-specialChar": { color: "#f78" },
			".cm-gutters": {
				flexShrink: 0,
				display: "flex",
				height: "100%",
				boxSizing: "border-box",
				zIndex: 200
			},
			".cm-gutters-before": { insetInlineStart: 0 },
			".cm-gutters-after": { insetInlineEnd: 0 },
			"&light .cm-gutters": {
				backgroundColor: "#f5f5f5",
				color: "#6c6c6c",
				border: "0px solid #ddd",
				"&.cm-gutters-before": { borderRightWidth: "1px" },
				"&.cm-gutters-after": { borderLeftWidth: "1px" }
			},
			"&dark .cm-gutters": {
				backgroundColor: "#333338",
				color: "#ccc"
			},
			".cm-gutter": {
				display: "flex !important",
				flexDirection: "column",
				flexShrink: 0,
				boxSizing: "border-box",
				minHeight: "100%",
				overflow: "hidden"
			},
			".cm-gutterElement": { boxSizing: "border-box" },
			".cm-lineNumbers .cm-gutterElement": {
				padding: "0 3px 0 5px",
				minWidth: "20px",
				textAlign: "right",
				whiteSpace: "nowrap"
			},
			"&light .cm-activeLineGutter": { backgroundColor: "#e2f2ff" },
			"&dark .cm-activeLineGutter": { backgroundColor: "#222227" },
			".cm-panels": {
				boxSizing: "border-box",
				position: "sticky",
				left: 0,
				right: 0,
				zIndex: 300
			},
			"&light .cm-panels": {
				backgroundColor: "#f5f5f5",
				color: "black"
			},
			".cm-panels-top": { top: "0" },
			".cm-panels-bottom": { bottom: "0" },
			"&light .cm-panels-top": { borderBottom: "1px solid #ddd" },
			"&light .cm-panels-bottom": { borderTop: "1px solid #ddd" },
			"&dark .cm-panels": {
				backgroundColor: "#333338",
				color: "white"
			},
			".cm-dialog": {
				padding: "2px 19px 4px 6px",
				position: "relative",
				"& label": { fontSize: "80%" }
			},
			".cm-dialog-close": {
				position: "absolute",
				top: "3px",
				right: "4px",
				backgroundColor: "inherit",
				border: "none",
				font: "inherit",
				fontSize: "14px",
				padding: "0"
			},
			".cm-tab": {
				display: "inline-block",
				overflow: "hidden",
				verticalAlign: "bottom"
			},
			".cm-widgetBuffer": {
				verticalAlign: "baseline",
				height: "1em",
				width: 0,
				display: "inline"
			},
			".cm-placeholder": {
				color: "#888",
				display: "inline-block",
				verticalAlign: "top",
				userSelect: "none"
			},
			".cm-highlightSpace": {
				background: "radial-gradient(circle at 50% 55%, #aaa 20%, transparent 0) no-repeat",
				backgroundSize: ".4em",
				backgroundPosition: "calc(min(50%, 0px)) center"
			},
			".cm-highlightTab": {
				backgroundImage: "url('data:image/svg+xml,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"200\" height=\"20\"><path stroke=\"%23888\" stroke-width=\"1\" fill=\"none\" d=\"M1 10H196L190 5M190 15L196 10M197 4L197 16\"/></svg>')",
				backgroundSize: "auto 100%",
				backgroundPosition: "right 90%",
				backgroundRepeat: "no-repeat"
			},
			".cm-trailingSpace": { backgroundColor: "#ff332255" },
			".cm-button": {
				verticalAlign: "middle",
				color: "inherit",
				fontSize: "70%",
				padding: ".2em 1em",
				borderRadius: "1px"
			},
			"&light .cm-button": {
				backgroundImage: "linear-gradient(#eff1f5, #d9d9df)",
				border: "1px solid #888",
				"&:active": { backgroundImage: "linear-gradient(#b4b4b4, #d0d3d6)" }
			},
			"&dark .cm-button": {
				backgroundImage: "linear-gradient(#393939, #111)",
				border: "1px solid #888",
				"&:active": { backgroundImage: "linear-gradient(#111, #333)" }
			},
			".cm-textfield": {
				verticalAlign: "middle",
				color: "inherit",
				fontSize: "70%",
				border: "1px solid silver",
				padding: ".2em .5em"
			},
			"&light .cm-textfield": { backgroundColor: "white" },
			"&dark .cm-textfield": {
				border: "1px solid #555",
				backgroundColor: "inherit"
			}
		}, ja), Na = {
			childList: !0,
			characterData: !0,
			subtree: !0,
			attributes: !0,
			characterDataOldValue: !0
		}, Pa = E.ie && E.ie_version <= 11, Fa = class {
			constructor(e) {
				this.view = e, this.active = !1, this.editContext = null, this.selectionRange = new Lr(), this.selectionChanged = !1, this.delayedFlush = -1, this.resizeTimeout = -1, this.queue = [], this.delayedAndroidKey = null, this.flushingAndroidKey = -1, this.lastChange = 0, this.scrollTargets = [], this.intersection = null, this.resizeScroll = null, this.intersecting = !1, this.gapIntersection = null, this.gaps = [], this.printQuery = null, this.parentCheck = -1, this.dom = e.contentDOM, this.observer = new MutationObserver((t) => {
					for (let e of t) this.queue.push(e);
					(E.ie && E.ie_version <= 11 || E.ios && e.composing) && t.some((e) => e.type == "childList" && e.removedNodes.length || e.type == "characterData" && e.oldValue.length > e.target.nodeValue.length) || E.ios && t.some((e) => e.type == "childList" && Array.prototype.some.call(e.addedNodes, Se)) ? this.flushSoon() : this.flush();
				}), window.EditContext && E.android && e.constructor.EDIT_CONTEXT !== !1 && !(E.chrome && E.chrome_version < 126) && (this.editContext = new Ia(e), e.state.facet(R) && (e.contentDOM.editContext = this.editContext.editContext)), Pa && (this.onCharData = (e) => {
					this.queue.push({
						target: e.target,
						type: "characterData",
						oldValue: e.prevValue
					}), this.flushSoon();
				}), this.onSelectionChange = this.onSelectionChange.bind(this), this.onResize = this.onResize.bind(this), this.onPrint = this.onPrint.bind(this), this.onScroll = this.onScroll.bind(this), window.matchMedia && (this.printQuery = window.matchMedia("print")), typeof ResizeObserver == "function" && (this.resizeScroll = new ResizeObserver(() => {
					this.view.docView?.lastUpdate < Date.now() - 75 && this.onResize();
				}), this.resizeScroll.observe(e.scrollDOM)), this.addWindowListeners(this.win = e.win), this.start(), typeof IntersectionObserver == "function" && (this.intersection = new IntersectionObserver((e) => {
					this.parentCheck < 0 && (this.parentCheck = setTimeout(this.listenForScroll.bind(this), 1e3)), e.length > 0 && e[e.length - 1].intersectionRatio > 0 != this.intersecting && (this.intersecting = !this.intersecting, this.intersecting != this.view.inView && this.onScrollChanged(document.createEvent("Event")));
				}, { threshold: [0, .001] }), this.intersection.observe(this.dom), this.gapIntersection = new IntersectionObserver((e) => {
					e.length > 0 && e[e.length - 1].intersectionRatio > 0 && this.onScrollChanged(document.createEvent("Event"));
				}, {})), this.listenForScroll(), this.readSelectionRange();
			}
			onScrollChanged(e) {
				this.view.inputState.runHandlers("scroll", e), this.intersecting && this.view.measure();
			}
			onScroll(e) {
				this.intersecting && this.flush(this.pendingRecords().length > 0), this.editContext && this.view.requestMeasure(this.editContext.measureReq), this.onScrollChanged(e);
			}
			onResize() {
				this.resizeTimeout < 0 && (this.resizeTimeout = setTimeout(() => {
					this.resizeTimeout = -1, this.view.requestMeasure();
				}, 50));
			}
			onPrint(e) {
				(e.type != "change" && e.type || e.matches) && (this.view.viewState.printing = !0, this.view.measure(), setTimeout(() => {
					this.view.viewState.printing = !1, this.view.requestMeasure();
				}, 500));
			}
			updateGaps(e) {
				if (this.gapIntersection && (e.length != this.gaps.length || this.gaps.some((t, n) => t != e[n]))) {
					this.gapIntersection.disconnect();
					for (let t of e) this.gapIntersection.observe(t);
					this.gaps = e;
				}
			}
			onSelectionChange(e) {
				let t = this.selectionChanged;
				if (this.view.inputState.selectionchange(), !this.readSelectionRange() || this.delayedAndroidKey) return;
				let { view: n } = this, r = this.selectionRange;
				if (n.state.facet(R) ? n.root.activeElement != this.dom : !ye(this.dom, r)) return;
				let i = r.anchorNode && n.docView.tile.nearest(r.anchorNode);
				i && i.isWidget() && i.widget.ignoreEvent(e) ? t || (this.selectionChanged = !1) : (E.ie && E.ie_version <= 11 || E.android && E.chrome) && !n.state.selection.main.empty && r.focusNode && xe(r.focusNode, r.focusOffset, r.anchorNode, r.anchorOffset) ? this.flushSoon() : this.flush(!1);
			}
			readSelectionRange() {
				let { view: e } = this, t = e.dom.isConnected ? _e(e.root) : null;
				if (!t) return !1;
				let n = E.safari && e.root.nodeType == 11 && e.root.activeElement == this.dom && wn(this.view, t) || t;
				if (!n || this.selectionRange.eq(n)) return !1;
				let r = ye(this.dom, n);
				return r && !this.selectionChanged && e.inputState.lastFocusTime > Date.now() - 200 && e.inputState.lastTouchTime < Date.now() - 300 && Ie(this.dom, n) && this.view.updateState == 0 ? (this.view.inputState.lastFocusTime = 0, e.docView.updateSelection(), !1) : (this.selectionRange.setRange(n), r && (this.selectionChanged = !0), !0);
			}
			setSelectionRange(e, t) {
				this.selectionRange.set(e.node, e.offset, t.node, t.offset), this.selectionChanged = !1;
			}
			clearSelectionRange() {
				this.selectionRange.set(null, 0, null, 0);
			}
			listenForScroll() {
				this.parentCheck = -1;
				let e = 0, t = null;
				for (let n = this.dom; n;) if (A(n)) !t && e < this.scrollTargets.length && this.scrollTargets[e] == n ? e++ : t ||= this.scrollTargets.slice(0, e), t && t.push(n), n = n.assignedSlot || n.parentNode;
				else if (n.nodeType == 11) n = n.host;
				else break;
				if (e < this.scrollTargets.length && !t && (t = this.scrollTargets.slice(0, e)), t) {
					for (let e of this.scrollTargets) e.removeEventListener("scroll", this.onScroll);
					for (let e of this.scrollTargets = t) e.addEventListener("scroll", this.onScroll);
				}
			}
			ignore(e) {
				if (!this.active) return e();
				try {
					return this.stop(), e();
				} finally {
					this.start(), this.clear();
				}
			}
			start() {
				this.active ||= (this.observer.observe(this.dom, Na), Pa && this.dom.addEventListener("DOMCharacterDataModified", this.onCharData), !0);
			}
			stop() {
				this.active && (this.active = !1, this.observer.disconnect(), Pa && this.dom.removeEventListener("DOMCharacterDataModified", this.onCharData));
			}
			clear() {
				this.processRecords(), this.queue.length = 0, this.selectionChanged = !1;
			}
			delayAndroidKey(e, t) {
				if (!this.delayedAndroidKey) {
					let e = () => {
						let e = this.delayedAndroidKey;
						e && (this.clearDelayedAndroidKey(), this.view.inputState.lastKeyCode = e.keyCode, this.view.inputState.lastKeyTime = Date.now(), !this.flush() && e.force && Pe(this.dom, e.key, e.keyCode));
					};
					this.flushingAndroidKey = this.view.win.requestAnimationFrame(e);
				}
				this.delayedAndroidKey && e != "Enter" || (this.delayedAndroidKey = {
					key: e,
					keyCode: t,
					force: this.lastChange < Date.now() - 50 || !!this.delayedAndroidKey?.force
				});
			}
			clearDelayedAndroidKey() {
				this.win.cancelAnimationFrame(this.flushingAndroidKey), this.delayedAndroidKey = null, this.flushingAndroidKey = -1;
			}
			flushSoon() {
				this.delayedFlush < 0 && (this.delayedFlush = this.view.win.requestAnimationFrame(() => {
					this.delayedFlush = -1, this.flush();
				}));
			}
			clearDelayedFlush() {
				this.delayedFlush >= 0 && (this.view.win.cancelAnimationFrame(this.delayedFlush), this.delayedFlush = -1);
			}
			forceFlush() {
				this.clearDelayedFlush(), this.flush();
			}
			pendingRecords() {
				for (let e of this.observer.takeRecords()) this.queue.push(e);
				return this.queue;
			}
			processRecords() {
				let e = this.pendingRecords();
				e.length && (this.queue = [], this.view.viewState.setMustMeasure());
				let t = -1, n = -1, r = !1;
				for (let i of e) {
					let e = this.readMutation(i);
					e && (e.typeOver && (r = !0), t == -1 ? {from: t, to: n} = e : (t = Math.min(e.from, t), n = Math.max(e.to, n)));
				}
				return {
					from: t,
					to: n,
					typeOver: r
				};
			}
			readChange() {
				let { from: e, to: t, typeOver: n } = this.processRecords(), r = this.selectionChanged && ye(this.dom, this.selectionRange);
				if (e < 0 && !r) return null;
				e > -1 && (this.lastChange = Date.now()), this.view.inputState.lastFocusTime = 0, this.selectionChanged = !1;
				let i = new Ki(this.view, e, t, n);
				return this.view.docView.domChanged = { newSel: i.newSel ? i.newSel.main : null }, i;
			}
			flush(e = !0) {
				if (this.delayedFlush >= 0 || this.delayedAndroidKey) return !1;
				e && this.readSelectionRange();
				let t = this.selectionChanged, n = this.readChange();
				if (!n) return this.view.requestMeasure(), !1;
				let r = this.view.state, i = Mt(this.view, n);
				return this.view.state == r && (n.domChanged || t) && this.view.update([]), i;
			}
			readMutation(e) {
				let t = this.view.docView.tile.nearest(e.target);
				if (!t || t.isWidget()) return null;
				if (t.markDirty(e.type == "attributes"), e.type == "childList") {
					let n = Sn(t, e.previousSibling || e.target.previousSibling, -1), r = Sn(t, e.nextSibling || e.target.nextSibling, 1);
					return {
						from: n ? t.posAfter(n) : t.posAtStart,
						to: r ? t.posBefore(r) : t.posAtEnd,
						typeOver: !1
					};
				}
				return e.type == "characterData" ? {
					from: t.posAtStart,
					to: t.posAtEnd,
					typeOver: e.target.nodeValue == e.oldValue
				} : null;
			}
			setWindow(e) {
				e != this.win && (this.removeWindowListeners(this.win), this.win = e, this.addWindowListeners(this.win));
			}
			addWindowListeners(e) {
				e.addEventListener("resize", this.onResize), this.printQuery ? this.printQuery.addEventListener ? this.printQuery.addEventListener("change", this.onPrint) : this.printQuery.addListener(this.onPrint) : e.addEventListener("beforeprint", this.onPrint), e.addEventListener("scroll", this.onScroll), e.document.addEventListener("selectionchange", this.onSelectionChange);
			}
			removeWindowListeners(e) {
				e.removeEventListener("scroll", this.onScroll), e.removeEventListener("resize", this.onResize), this.printQuery ? this.printQuery.removeEventListener ? this.printQuery.removeEventListener("change", this.onPrint) : this.printQuery.removeListener(this.onPrint) : e.removeEventListener("beforeprint", this.onPrint), e.document.removeEventListener("selectionchange", this.onSelectionChange);
			}
			update(e) {
				this.editContext && (this.editContext.update(e), e.startState.facet(R) != e.state.facet(R) && (e.view.contentDOM.editContext = e.state.facet(R) ? this.editContext.editContext : null));
			}
			destroy() {
				var e, t, n;
				this.stop(), (e = this.intersection) == null || e.disconnect(), (t = this.gapIntersection) == null || t.disconnect(), (n = this.resizeScroll) == null || n.disconnect();
				for (let e of this.scrollTargets) e.removeEventListener("scroll", this.onScroll);
				this.removeWindowListeners(this.win), clearTimeout(this.parentCheck), clearTimeout(this.resizeTimeout), this.win.cancelAnimationFrame(this.delayedFlush), this.win.cancelAnimationFrame(this.flushingAndroidKey), this.editContext && (this.view.contentDOM.editContext = null, this.editContext.destroy());
			}
		}, Ia = class {
			constructor(e) {
				this.from = 0, this.to = 0, this.pendingContextChange = null, this.handlers = Object.create(null), this.composing = null, this.resetRange(e.state);
				let t = this.editContext = new window.EditContext({
					text: e.state.doc.sliceString(this.from, this.to),
					selectionStart: this.toContextPos(Math.max(this.from, Math.min(this.to, e.state.selection.main.anchor))),
					selectionEnd: this.toContextPos(e.state.selection.main.head)
				});
				this.handlers.textupdate = (n) => {
					let r = e.state.selection.main, { anchor: i, head: a } = r, o = this.toEditorPos(n.updateRangeStart), s = this.toEditorPos(n.updateRangeEnd);
					e.inputState.composing >= 0 && !this.composing && (this.composing = {
						contextBase: n.updateRangeStart,
						editorBase: o,
						drifted: !1
					});
					let c = s - o > n.text.length;
					o == this.from && i < this.from ? o = i : s == this.to && i > this.to && (s = i);
					let u = Ft(e.state.sliceDoc(o, s), n.text, (c ? r.from : r.to) - o, c ? "end" : null);
					if (!u) {
						let t = m.single(this.toEditorPos(n.selectionStart), this.toEditorPos(n.selectionEnd));
						Rt(t, r) || e.dispatch({
							selection: t,
							userEvent: "select"
						});
						return;
					}
					let d = {
						from: u.from + o,
						to: u.toA + o,
						insert: l.of(n.text.slice(u.from, u.toB).split("\n"))
					};
					if ((E.mac || E.android) && d.from == a - 1 && /^\. ?$/.test(n.text) && e.contentDOM.getAttribute("autocorrect") == "off" && (d = {
						from: o,
						to: s,
						insert: l.of([n.text.replace(".", " ")])
					}), this.pendingContextChange = d, !e.state.readOnly) {
						let t = this.to - this.from + (d.to - d.from + d.insert.length);
						Nt(e, d, m.single(this.toEditorPos(n.selectionStart, t), this.toEditorPos(n.selectionEnd, t)));
					}
					this.pendingContextChange && (this.revertPending(e.state), this.setSelection(e.state)), d.from < d.to && !d.insert.length && e.inputState.composing >= 0 && !/[\\p{Alphabetic}\\p{Number}_]/.test(t.text.slice(Math.max(0, n.updateRangeStart - 1), Math.min(t.text.length, n.updateRangeStart + 1))) && this.handlers.compositionend(n);
				}, this.handlers.characterboundsupdate = (n) => {
					let r = [], i = null;
					for (let t = this.toEditorPos(n.rangeStart), a = this.toEditorPos(n.rangeEnd); t < a; t++) {
						let n = e.coordsForChar(t);
						i = n && new DOMRect(n.left, n.top, n.right - n.left, n.bottom - n.top) || i || new DOMRect(), r.push(i);
					}
					t.updateCharacterBounds(n.rangeStart, r);
				}, this.handlers.textformatupdate = (t) => {
					let n = [];
					for (let e of t.getTextFormats()) {
						let t = e.underlineStyle, r = e.underlineThickness;
						if (!/none/i.test(t) && !/none/i.test(r)) {
							let i = this.toEditorPos(e.rangeStart), a = this.toEditorPos(e.rangeEnd);
							if (i < a) {
								let e = `text-decoration: underline ${/^[a-z]/.test(t) ? t + " " : t == "Dashed" ? "dashed " : t == "Squiggle" ? "wavy " : ""}${/thin/i.test(r) ? 1 : 2}px`;
								n.push(k.mark({ attributes: { style: e } }).range(i, a));
							}
						}
					}
					e.dispatch({ effects: oi.of(k.set(n)) });
				}, this.handlers.compositionstart = () => {
					e.inputState.composing < 0 && (e.inputState.composing = 0, e.inputState.compositionFirstChange = !0);
				}, this.handlers.compositionend = () => {
					if (e.inputState.composing = -1, e.inputState.compositionFirstChange = null, this.composing) {
						let { drifted: t } = this.composing;
						this.composing = null, t && this.reset(e.state);
					}
				};
				for (let e in this.handlers) t.addEventListener(e, this.handlers[e]);
				this.measureReq = { read: (e) => {
					let t = _e(e.root);
					t && t.rangeCount && this.editContext.updateSelectionBounds(t.getRangeAt(0).getBoundingClientRect());
				} };
			}
			applyEdits(e) {
				let t = 0, n = !1, r = this.pendingContextChange;
				return e.changes.iterChanges((i, a, o, s, c) => {
					if (n) return;
					let l = c.length - (a - i);
					if (r && a >= r.to) {
						if (r.from == i && r.to == a && r.insert.eq(c)) {
							r = this.pendingContextChange = null, t += l, this.to += l;
							return;
						}
						r = null, this.revertPending(e.state);
					}
					if (i += t, a += t, a <= this.from) this.from += l, this.to += l;
					else if (i < this.to) {
						if (i < this.from || a > this.to || this.to - this.from + c.length > 3e4) {
							n = !0;
							return;
						}
						this.editContext.updateText(this.toContextPos(i), this.toContextPos(a), c.toString()), this.to += l;
					}
					t += l;
				}), r && !n && this.revertPending(e.state), !n;
			}
			update(e) {
				let t = this.pendingContextChange, n = e.startState.selection.main;
				this.composing && (this.composing.drifted || !e.changes.touchesRange(n.from, n.to) && e.transactions.some((e) => !e.isUserEvent("input.type") && e.changes.touchesRange(this.from, this.to))) ? (this.composing.drifted = !0, this.composing.editorBase = e.changes.mapPos(this.composing.editorBase)) : !this.applyEdits(e) || !this.rangeIsValid(e.state) ? (this.pendingContextChange = null, this.reset(e.state)) : (e.docChanged || e.selectionSet || t) && this.setSelection(e.state), (e.geometryChanged || e.docChanged || e.selectionSet) && e.view.requestMeasure(this.measureReq);
			}
			resetRange(e) {
				let { head: t } = e.selection.main;
				this.from = Math.max(0, t - 1e4), this.to = Math.min(e.doc.length, t + 1e4);
			}
			reset(e) {
				this.resetRange(e), this.editContext.updateText(0, this.editContext.text.length, e.doc.sliceString(this.from, this.to)), this.setSelection(e);
			}
			revertPending(e) {
				let t = this.pendingContextChange;
				this.pendingContextChange = null, this.editContext.updateText(this.toContextPos(t.from), this.toContextPos(t.from + t.insert.length), e.doc.sliceString(t.from, t.to));
			}
			setSelection(e) {
				let { main: t } = e.selection, n = this.toContextPos(Math.max(this.from, Math.min(this.to, t.anchor))), r = this.toContextPos(t.head);
				(this.editContext.selectionStart != n || this.editContext.selectionEnd != r) && this.editContext.updateSelection(n, r);
			}
			rangeIsValid(e) {
				let { head: t } = e.selection.main;
				return !(this.from > 0 && t - this.from < 500 || this.to < e.doc.length && this.to - t < 500 || this.to - this.from > 3e4);
			}
			toEditorPos(e, t = this.to - this.from) {
				e = Math.min(e, t);
				let n = this.composing;
				return n && n.drifted ? n.editorBase + (e - n.contextBase) : e + this.from;
			}
			toContextPos(e) {
				let t = this.composing;
				return t && t.drifted ? t.contextBase + (e - t.editorBase) : e - this.from;
			}
			destroy() {
				for (let e in this.handlers) this.editContext.removeEventListener(e, this.handlers[e]);
			}
		}, Z = class e {
			get state() {
				return this.viewState.state;
			}
			get viewport() {
				return this.viewState.viewport;
			}
			get visibleRanges() {
				return this.viewState.visibleRanges;
			}
			get inView() {
				return this.viewState.inView;
			}
			get composing() {
				return !!this.inputState && this.inputState.composing > 0;
			}
			get compositionStarted() {
				return !!this.inputState && this.inputState.composing >= 0;
			}
			get root() {
				return this._root;
			}
			get win() {
				return this.dom.ownerDocument.defaultView || window;
			}
			constructor(e = {}) {
				this.plugins = [], this.pluginMap = /* @__PURE__ */ new Map(), this.editorAttrs = {}, this.contentAttrs = {}, this.bidiCache = [], this.destroyed = !1, this.updateState = 2, this.measureScheduled = -1, this.measureRequests = [], this.clearAnnouncement = -1, this.contentDOM = document.createElement("div"), this.scrollDOM = document.createElement("div"), this.scrollDOM.tabIndex = -1, this.scrollDOM.className = "cm-scroller", this.scrollDOM.appendChild(this.contentDOM), this.announceDOM = document.createElement("div"), this.announceDOM.className = "cm-announced", this.announceDOM.setAttribute("aria-live", "polite"), this.dom = document.createElement("div"), this.dom.appendChild(this.announceDOM), this.dom.appendChild(this.scrollDOM), e.parent && e.parent.appendChild(this.dom);
				let { dispatch: t } = e;
				this.dispatchTransactions = e.dispatchTransactions || t && ((e) => e.forEach((e) => t(e, this))) || ((e) => this.update(e)), this.dispatch = this.dispatch.bind(this), this._root = e.root || Fe(e.parent) || document, this.viewState = new Sa(this, e.state || _.create(e)), e.scrollTo && e.scrollTo.is(ai) && (this.viewState.scrollTarget = e.scrollTo.value.clip(this.viewState.state)), this.plugins = this.state.facet(ci).map((e) => new li(e));
				for (let e of this.plugins) e.update(this);
				this.observer = new Fa(this), this.inputState = new qi(this), this.inputState.ensureHandlers(this.plugins), this.docView = new Ri(this), this.mountStyles(), this.updateAttrs(), this.updateState = 0, this.requestMeasure(), document.fonts?.ready && document.fonts.ready.then(() => {
					this.viewState.mustMeasureContent = "refresh", this.requestMeasure();
				});
			}
			dispatch(...e) {
				let t = e.length == 1 && e[0] instanceof i ? e : e.length == 1 && Array.isArray(e[0]) ? e[0] : [this.state.update(...e)];
				this.dispatchTransactions(t, this);
			}
			update(t) {
				if (this.updateState != 0) throw Error("Calls to EditorView.update are not allowed while an update is in progress");
				let n = !1, r = !1, i, a = this.state;
				for (let e of t) {
					if (e.startState != a) throw RangeError("Trying to update state with a transaction that doesn't start from the previous state.");
					a = e.state;
				}
				if (this.destroyed) {
					this.viewState.state = a;
					return;
				}
				let o = this.hasFocus, s = 0, c = null;
				t.some((e) => e.annotation(aa)) ? (this.inputState.notifiedFocused = o, s = 1) : o != this.inputState.notifiedFocused && (this.inputState.notifiedFocused = o, c = an(a, o), c || (s = 1));
				let l = this.observer.delayedAndroidKey, u = null;
				if (l ? (this.observer.clearDelayedAndroidKey(), u = this.observer.readChange()) : this.observer.delayedFlush > -1 ? (this.observer.clearDelayedFlush(), u = this.observer.readChange()) : this.observer.clear(), (u && !this.state.doc.eq(a.doc) || !this.state.selection.eq(a.selection)) && (u = null), a.facet(_.phrases) != this.state.facet(_.phrases)) return this.setState(a);
				i = bi.create(this, a, t), i.flags |= s;
				let d = this.viewState.scrollTarget;
				try {
					this.updateState = 2;
					for (let n of t) {
						if (d &&= d.map(n.changes), n.scrollIntoView) {
							let { main: t } = n.state.selection, { x: r, y: i } = this.state.facet(e.cursorScrollMargin);
							d = new ii(t.empty ? t : m.cursor(t.head, t.head > t.anchor ? -1 : 1), "nearest", "nearest", i, r);
						}
						for (let e of n.effects) e.is(ai) && (d = e.value.clip(this.state));
					}
					this.viewState.update(i, d), this.bidiCache = za.update(this.bidiCache, i.changes), i.empty || (this.updatePlugins(i), this.inputState.update(i)), n = this.docView.update(i), this.state.facet(yi) != this.styleModules && this.mountStyles(), r = this.updateAttrs(), this.showAnnouncements(t), this.docView.updateSelection(n, t.some((e) => e.isUserEvent("select.pointer")));
				} finally {
					this.updateState = 0;
				}
				if (i.startState.facet(Ea) != i.state.facet(Ea) && this.viewState.setMustMeasure(), (n || r || d || this.viewState.mustEnforceCursorAssoc || this.viewState.mustMeasureContent) && this.requestMeasure(), n && this.docViewUpdate(), !i.empty) for (let e of this.state.facet(Xr)) try {
					e(i);
				} catch (e) {
					w(this.state, e, "update listener");
				}
				(c || u) && Promise.resolve().then(() => {
					c && this.state == c.startState && this.dispatch(c), u && !Mt(this, u) && l.force && Pe(this.contentDOM, l.key, l.keyCode);
				});
			}
			setState(e) {
				if (this.updateState != 0) throw Error("Calls to EditorView.setState are not allowed while an update is in progress");
				if (this.destroyed) {
					this.viewState.state = e;
					return;
				}
				this.updateState = 2;
				let t = this.hasFocus;
				try {
					for (let e of this.plugins) e.destroy(this);
					this.viewState = new Sa(this, e), this.plugins = e.facet(ci).map((e) => new li(e)), this.pluginMap.clear();
					for (let e of this.plugins) e.update(this);
					this.docView.destroy(), this.docView = new Ri(this), this.inputState.ensureHandlers(this.plugins), this.mountStyles(), this.updateAttrs(), this.bidiCache = [];
				} finally {
					this.updateState = 0;
				}
				t && this.focus(), this.requestMeasure();
			}
			updatePlugins(e) {
				let t = e.startState.facet(ci), n = e.state.facet(ci);
				if (t != n) {
					let r = [];
					for (let i of n) {
						let n = t.indexOf(i);
						if (n < 0) r.push(new li(i));
						else {
							let t = this.plugins[n];
							t.mustUpdate = e, r.push(t);
						}
					}
					for (let t of this.plugins) t.mustUpdate != e && t.destroy(this);
					this.plugins = r, this.pluginMap.clear();
				} else for (let t of this.plugins) t.mustUpdate = e;
				for (let e = 0; e < this.plugins.length; e++) this.plugins[e].update(this);
				t != n && this.inputState.ensureHandlers(this.plugins);
			}
			docViewUpdate() {
				for (let e of this.plugins) {
					let t = e.value;
					if (t && t.docViewUpdate) try {
						t.docViewUpdate(this);
					} catch (e) {
						w(this.state, e, "doc view update listener");
					}
				}
			}
			measure(e = !0) {
				if (this.destroyed) return;
				if (this.measureScheduled > -1 && this.win.cancelAnimationFrame(this.measureScheduled), this.observer.delayedAndroidKey) {
					this.measureScheduled = -1, this.requestMeasure();
					return;
				}
				this.measureScheduled = 0, e && this.observer.forceFlush();
				let t = null, n = this.viewState.scrollParent, r = this.viewState.getScrollOffset(), { scrollAnchorPos: i, scrollAnchorHeight: a, scaleY: o } = this.viewState;
				Math.abs(r - this.viewState.scrollOffset) > 1 && (a = -1), this.viewState.scrollAnchorHeight = -1;
				try {
					for (let e = 0;; e++) {
						if (a < 0) {
							if (Le(n || this.win)) i = -1, a = this.viewState.heightMap.height / this.viewState.scaleY;
							else {
								let e = this.viewState.scrollAnchorAt(r);
								i = e.from, a = e.top;
							}
							o = this.viewState.scaleY;
						}
						this.updateState = 1;
						let s = this.viewState.measure();
						if (!s && !this.measureRequests.length && this.viewState.scrollTarget == null) break;
						if (e > 5) {
							console.warn(this.measureRequests.length ? "Measure loop restarted more than 5 times" : "Viewport failed to stabilize");
							break;
						}
						let c = [];
						s & 4 || ([this.measureRequests, c] = [c, this.measureRequests]);
						let l = c.map((e) => {
							try {
								return e.read(this);
							} catch (e) {
								return w(this.state, e), Ra;
							}
						}), u = bi.create(this, this.state, []), d = !1;
						u.flags |= s, t ? t.flags |= s : t = u, this.updateState = 2, u.empty || (this.updatePlugins(u), this.inputState.update(u), this.updateAttrs(), d = this.docView.update(u), d && this.docViewUpdate());
						for (let e = 0; e < c.length; e++) if (l[e] != Ra) try {
							let t = c[e];
							t.write && t.write(l[e], this);
						} catch (e) {
							w(this.state, e);
						}
						if (d && this.docView.updateSelection(!0), !u.viewportChanged && this.measureRequests.length == 0) {
							if (this.viewState.editorHeight) {
								if (this.viewState.scrollTarget) {
									this.docView.scrollIntoView(this.viewState.scrollTarget), this.viewState.scrollTarget = null, a = -1;
									continue;
								}
								{
									let e = (i < 0 ? this.viewState.heightMap.height : this.viewState.lineBlockAt(i).top) / this.viewState.scaleY - a / o;
									if ((e > 1 || e < -1) && !(E.ios && this.inputState.lastIOSMomentumScroll > Date.now() - 100) && (n == this.scrollDOM || this.hasFocus || Math.max(this.inputState.lastWheelEvent, this.inputState.lastTouchTime) > Date.now() - 100)) {
										r += e, n ? i < 0 ? n.scrollTop = n.scrollHeight : n.scrollTop += e : this.win.scrollBy(0, e), a = -1;
										continue;
									}
								}
							}
							break;
						}
					}
				} finally {
					this.updateState = 0, this.measureScheduled = -1;
				}
				if (t && !t.empty) for (let e of this.state.facet(Xr)) e(t);
			}
			get themeClasses() {
				return Oa + " " + (this.state.facet(Da) ? Aa : ka) + " " + this.state.facet(Ea);
			}
			updateAttrs() {
				let e = Tn(this, ui, { class: "cm-editor" + (this.hasFocus ? " cm-focused " : " ") + this.themeClasses }), t = {
					spellcheck: "false",
					autocorrect: "off",
					autocapitalize: "off",
					writingsuggestions: "false",
					translate: "no",
					contenteditable: this.state.facet(R) ? "true" : "false",
					class: "cm-content",
					style: `${E.tabSize}: ${this.state.tabSize}`,
					role: "textbox",
					"aria-multiline": "true"
				};
				this.state.readOnly && (t["aria-readonly"] = "true"), Tn(this, di, t);
				let n = this.observer.ignore(() => {
					let n = fe(this.contentDOM, this.contentAttrs, t), r = fe(this.dom, this.editorAttrs, e);
					return n || r;
				});
				return this.editorAttrs = e, this.contentAttrs = t, n;
			}
			showAnnouncements(t) {
				let n = !0;
				for (let r of t) for (let t of r.effects) if (t.is(e.announce)) {
					n &&= (this.announceDOM.textContent = "", this.win.clearTimeout(this.clearAnnouncement), this.clearAnnouncement = this.win.setTimeout(() => {
						this.announceDOM.textContent = "\xA0";
					}, 200), !1);
					let e = this.announceDOM.appendChild(document.createElement("div"));
					e.textContent = t.value;
				}
			}
			mountStyles() {
				this.styleModules = this.state.facet(yi);
				let t = this.state.facet(e.cspNonce);
				ne.mount(this.root, this.styleModules.concat(Ma).reverse(), t ? { nonce: t } : void 0);
			}
			readMeasured() {
				if (this.updateState == 2) throw Error("Reading the editor layout isn't allowed during an update");
				this.updateState == 0 && this.measureScheduled > -1 && this.measure(!1);
			}
			requestMeasure(e) {
				if (this.measureScheduled < 0 && (this.measureScheduled = this.win.requestAnimationFrame(() => this.measure())), e) {
					if (this.measureRequests.indexOf(e) > -1) return;
					if (e.key != null) {
						for (let t = 0; t < this.measureRequests.length; t++) if (this.measureRequests[t].key === e.key) {
							this.measureRequests[t] = e;
							return;
						}
					}
					this.measureRequests.push(e);
				}
			}
			plugin(e) {
				let t = this.pluginMap.get(e);
				return (t === void 0 || t && t.plugin != e) && this.pluginMap.set(e, t = this.plugins.find((t) => t.plugin == e) || null), t && t.update(this).value;
			}
			get documentTop() {
				return this.contentDOM.getBoundingClientRect().top + this.viewState.paddingTop;
			}
			get documentPadding() {
				return {
					top: this.viewState.paddingTop,
					bottom: this.viewState.paddingBottom
				};
			}
			get scaleX() {
				return this.viewState.scaleX;
			}
			get scaleY() {
				return this.viewState.scaleY;
			}
			elementAtHeight(e) {
				return this.readMeasured(), this.viewState.elementAtHeight(e);
			}
			lineBlockAtHeight(e) {
				return this.readMeasured(), this.viewState.lineBlockAtHeight(e);
			}
			get viewportLineBlocks() {
				return this.viewState.viewportLines;
			}
			lineBlockAt(e) {
				return this.viewState.lineBlockAt(e);
			}
			get contentHeight() {
				return this.viewState.contentHeight;
			}
			moveByChar(e, t, n) {
				return Dt(this, e, St(this, e, t, n));
			}
			moveByGroup(e, t) {
				return Dt(this, e, St(this, e, t, (t) => Ct(this, e.head, t)));
			}
			visualLineSide(e, t) {
				return t ? m.cursor(e.to, 1) : m.cursor(e.from, -1);
			}
			moveToLineBoundary(e, t, n = !0) {
				return xt(this, e, t, n);
			}
			moveVertically(e, t, n) {
				return Dt(this, e, wt(this, e, t, n));
			}
			domAtPos(e, t = 1) {
				return this.docView.domAtPos(e, t);
			}
			posAtDOM(e, t = 0) {
				return this.docView.posFromDOM(e, t);
			}
			posAtCoords(e, t = !0) {
				this.readMeasured();
				let n = Ot(this, e, t);
				return n && n.pos;
			}
			posAndSideAtCoords(e, t = !0) {
				return this.readMeasured(), Ot(this, e, t);
			}
			coordsAtPos(e, t = 1) {
				this.readMeasured();
				let n = this.state.doc.lineAt(e), r = this.bidiSpans(n), i = r[I.find(r, e - n.from, -1, t)];
				return n.length && (e == n.from && t < 0 || e == n.to && t > 0) && i.dir != this.textDirectionAt(n.from) && (e == n.to ? (e = n.from + i.from, t = 1) : (e = n.from + i.to, t = -1)), this.docView.coordsAt(e, t, i.dir == P.RTL);
			}
			coordsForChar(e) {
				return this.readMeasured(), this.docView.coordsForChar(e);
			}
			get defaultCharacterWidth() {
				return this.viewState.heightOracle.charWidth;
			}
			get defaultLineHeight() {
				return this.viewState.heightOracle.lineHeight;
			}
			get textDirection() {
				return this.viewState.defaultTextDirection;
			}
			textDirectionAt(e) {
				return !this.state.facet(ti) || e < this.viewport.from || e > this.viewport.to ? this.textDirection : (this.readMeasured(), this.docView.textDirectionAt(e));
			}
			get lineWrapping() {
				return this.viewState.heightOracle.lineWrapping;
			}
			bidiSpans(e) {
				if (e.length > La) return Ye(e.length);
				let t = this.textDirectionAt(e.from), n;
				for (let r of this.bidiCache) if (r.from == e.from && r.dir == t && (r.fresh || He(r.isolates, n = Qe(this, e)))) return r.order;
				n ||= Qe(this, e);
				let r = Je(e.text, t, n);
				return this.bidiCache.push(new za(e.from, e.to, t, n, !0, r)), r;
			}
			get hasFocus() {
				return (this.dom.ownerDocument.hasFocus() || E.safari && this.inputState?.lastContextMenu > Date.now() - 3e4) && this.root.activeElement == this.contentDOM;
			}
			focus() {
				this.observer.ignore(() => {
					Me(this.contentDOM), this.docView.updateSelection();
				});
			}
			setRoot(e) {
				this._root != e && (this._root = e, this.observer.setWindow((e.nodeType == 9 ? e : e.ownerDocument).defaultView || window), this.mountStyles());
			}
			destroy() {
				this.root.activeElement == this.contentDOM && this.contentDOM.blur();
				for (let e of this.plugins) e.destroy(this);
				this.plugins = [], this.inputState.destroy(), this.docView.destroy(), this.dom.remove(), this.observer.destroy(), this.win.clearTimeout(this.clearAnnouncement), this.measureScheduled > -1 && this.win.cancelAnimationFrame(this.measureScheduled), this.destroyed = !0;
			}
			static scrollIntoView(e, t = {}) {
				return ai.of(new ii(typeof e == "number" ? m.cursor(e) : e, t.y ?? "nearest", t.x ?? "nearest", t.yMargin ?? 5, t.xMargin ?? 5));
			}
			scrollSnapshot() {
				let { scrollTop: e, scrollLeft: t } = this.scrollDOM, n = this.viewState.scrollAnchorAt(e);
				return ai.of(new ii(m.cursor(n.from), "start", "start", n.top - e, t, !0));
			}
			setTabFocusMode(e) {
				e == null ? this.inputState.tabFocusMode = this.inputState.tabFocusMode < 0 ? 0 : -1 : typeof e == "boolean" ? this.inputState.tabFocusMode = e ? 0 : -1 : this.inputState.tabFocusMode != 0 && (this.inputState.tabFocusMode = Date.now() + e);
			}
			static domEventHandlers(e) {
				return z.define(() => ({}), { eventHandlers: e });
			}
			static domEventObservers(e) {
				return z.define(() => ({}), { eventObservers: e });
			}
			static theme(e, t) {
				let n = ne.newName(), r = [Ea.of(n), yi.of(xn(`.${n}`, e))];
				return t && t.dark && r.push(Da.of(!0)), r;
			}
			static baseTheme(e) {
				return y.lowest(yi.of(xn("." + Oa, e, ja)));
			}
			static findFromDOM(e) {
				let t = e.querySelector(".cm-content");
				return (t && V.get(t) || V.get(e))?.root?.view || null;
			}
		}, Z.styleModule = yi, Z.inputHandler = Zr, Z.clipboardInputFilter = $r, Z.clipboardOutputFilter = ei, Z.scrollHandler = ri, Z.focusChangeEffect = Qr, Z.perLineTextDirection = ti, Z.exceptionSink = Yr, Z.updateListener = Xr, Z.editable = R, Z.mouseSelectionStyle = Jr, Z.dragMovesSelection = qr, Z.clickAddsSelectionRange = Kr, Z.decorations = fi, Z.blockWrappers = pi, Z.outerDecorations = mi, Z.atomicRanges = hi, Z.bidiIsolatedRanges = gi, Z.cursorScrollMargin = /*@__PURE__*/ o.define({ combine: (e) => {
			let t = 5, n = 5;
			for (let r of e) typeof r == "number" ? t = n = r : {x: t, y: n} = r;
			return {
				x: t,
				y: n
			};
		} }), Z.coveredMargins = vi, Z.scrollMargins = _i, Z.darkTheme = Da, Z.cspNonce = /*@__PURE__*/ o.define({ combine: (e) => e.length ? e[0] : "" }), Z.contentAttributes = di, Z.editorAttributes = ui, Z.lineWrapping = /*@__PURE__*/ Z.contentAttributes.of({ class: "cm-lineWrapping" }), Z.announce = /*@__PURE__*/ p.define(), La = 4096, Ra = {}, za = class e {
			constructor(e, t, n, r, i, a) {
				this.from = e, this.to = t, this.dir = n, this.isolates = r, this.fresh = i, this.order = a;
			}
			static update(t, n) {
				if (n.empty && !t.some((e) => e.fresh)) return t;
				let r = [], i = t.length ? t[t.length - 1].dir : P.LTR;
				for (let a = Math.max(0, t.length - 10); a < t.length; a++) {
					let o = t[a];
					o.dir == i && !n.touchesRange(o.from, o.to) && r.push(new e(n.mapPos(o.from, 1), n.mapPos(o.to, -1), o.dir, o.isolates, !1, o.order));
				}
				return r;
			}
		}, Ba = E.mac ? "mac" : E.windows ? "win" : E.linux ? "linux" : "key", Va = /*@__PURE__*/ y.default(/*@__PURE__*/ Z.domEventHandlers({ keydown(e, t) {
			return jn(On(t.state), e, t, "editor");
		} })), Ha = /*@__PURE__*/ o.define({ enables: Va }), Ua = /*@__PURE__*/ new WeakMap(), Q = null, Wa = 4e3, Ga = null, Ka = class e {
			constructor(e, t, n, r, i) {
				this.className = e, this.left = t, this.top = n, this.width = r, this.height = i;
			}
			draw() {
				let e = document.createElement("div");
				return e.className = this.className, this.adjust(e), e;
			}
			update(e, t) {
				return t.className == this.className && (this.adjust(e), !0);
			}
			adjust(e) {
				e.style.left = this.left + "px", e.style.top = this.top + "px", this.width != null && (e.style.width = this.width + "px"), e.style.height = this.height + "px";
			}
			eq(e) {
				return this.left == e.left && this.top == e.top && this.width == e.width && this.height == e.height && this.className == e.className;
			}
			static forRange(t, n, r) {
				if (r.empty) {
					let i = t.coordsAtPos(r.head, r.assoc || 1);
					if (!i) return [];
					let a = Mn(t);
					return [new e(n, i.left - a.left, i.top - a.top, null, i.bottom - i.top)];
				}
				return Pn(t, n, r);
			}
		}, qa = class {
			constructor(e, t) {
				this.view = e, this.layer = t, this.drawn = [], this.scaleX = 1, this.scaleY = 1, this.measureReq = {
					read: this.measure.bind(this),
					write: this.draw.bind(this)
				}, this.dom = e.scrollDOM.appendChild(document.createElement("div")), this.dom.classList.add("cm-layer"), t.above && this.dom.classList.add("cm-layer-above"), t.class && this.dom.classList.add(t.class), this.scale(), this.dom.setAttribute("aria-hidden", "true"), this.setOrder(e.state), e.requestMeasure(this.measureReq), t.mount && t.mount(this.dom, e);
			}
			update(e) {
				e.startState.facet(Ja) != e.state.facet(Ja) && this.setOrder(e.state), (this.layer.update(e, this.dom) || e.geometryChanged) && (this.scale(), e.view.requestMeasure(this.measureReq));
			}
			docViewUpdate(e) {
				this.layer.updateOnDocViewUpdate !== !1 && e.requestMeasure(this.measureReq);
			}
			setOrder(e) {
				let t = 0, n = e.facet(Ja);
				for (; t < n.length && n[t] != this.layer;) t++;
				this.dom.style.zIndex = String((this.layer.above ? 150 : -1) - t);
			}
			measure() {
				return this.layer.markers(this.view);
			}
			scale() {
				let { scaleX: e, scaleY: t } = this.view;
				(e != this.scaleX || t != this.scaleY) && (this.scaleX = e, this.scaleY = t, this.dom.style.transform = `scale(${1 / e}, ${1 / t})`);
			}
			draw(e) {
				if (e.length != this.drawn.length || e.some((e, t) => !Fn(e, this.drawn[t]))) {
					let t = this.dom.firstChild, n = 0;
					for (let r of e) r.update && t && r.constructor && this.drawn[n].constructor && r.update(t, this.drawn[n]) ? (t = t.nextSibling, n++) : this.dom.insertBefore(r.draw(), t);
					for (; t;) {
						let e = t.nextSibling;
						t.remove(), t = e;
					}
					this.drawn = e, E.webkit && (this.dom.style.display = this.dom.firstChild ? "" : "none");
				}
			}
			destroy() {
				this.layer.destroy && this.layer.destroy(this.dom, this.view), this.dom.remove();
			}
		}, Ja = /*@__PURE__*/ o.define(), Ya = !E.ios, Xa = /*@__PURE__*/ o.define({ combine(e) {
			return a(e, {
				cursorBlinkRate: 1200,
				drawRangeCursor: !0,
				iosSelectionHandles: !0
			}, {
				cursorBlinkRate: (e, t) => Math.min(e, t),
				drawRangeCursor: (e, t) => e || t
			});
		} }), Za = /*@__PURE__*/ In({
			above: !0,
			markers(e) {
				let { state: t } = e, n = t.facet(Xa), r = [];
				for (let i of t.selection.ranges) {
					let a = i == t.selection.main;
					if (i.empty || n.drawRangeCursor && !(a && E.ios && n.iosSelectionHandles)) {
						let t = a ? "cm-cursor cm-cursor-primary" : "cm-cursor cm-cursor-secondary", n = i.empty ? i : m.cursor(i.head, i.assoc);
						for (let i of Ka.forRange(e, t, n)) r.push(i);
					}
				}
				return r;
			},
			update(e, t) {
				e.transactions.some((e) => e.selection) && (t.style.animationName = t.style.animationName == "cm-blink" ? "cm-blink2" : "cm-blink");
				let n = Rn(e);
				return n && zn(e.state, t), e.docChanged || e.selectionSet || n;
			},
			mount(e, t) {
				zn(t.state, e);
			},
			class: "cm-cursorLayer"
		}), Qa = /*@__PURE__*/ In({
			above: !1,
			markers(e) {
				let t = [], { main: n, ranges: r } = e.state.selection;
				for (let i of r) if (!i.empty && (Ya || i != n)) for (let n of Ka.forRange(e, "cm-selectionBackground", i)) t.push(n);
				if (E.ios && !n.empty && e.state.facet(Xa).iosSelectionHandles) {
					for (let r of Ka.forRange(e, "cm-selectionHandle cm-selectionHandle-start", m.cursor(n.from, 1))) t.push(r);
					for (let r of Ka.forRange(e, "cm-selectionHandle cm-selectionHandle-end", m.cursor(n.to, 1))) t.push(r);
				}
				return t;
			},
			update(e, t) {
				return e.docChanged || e.selectionSet || e.viewportChanged || Rn(e);
			},
			class: "cm-selectionLayer"
		}), $a = E.gecko && E.gecko_version == 153 ? "#ffffff01" : "transparent", eo = /*@__PURE__*/ y.highest(/*@__PURE__*/ Z.theme({
			".cm-line": {
				...Ya ? { "& ::selection, &::selection": { backgroundColor: `${$a} !important` } } : {},
				caretColor: "transparent !important"
			},
			".cm-content": {
				caretColor: "transparent !important",
				"& :focus": {
					caretColor: "initial !important",
					...Ya ? { "&::selection, & ::selection": { backgroundColor: "Highlight !important" } } : {}
				}
			}
		})), to = /*@__PURE__*/ p.define({ map(e, t) {
			return e == null ? null : t.mapPos(e);
		} }), no = /*@__PURE__*/ u.define({
			create() {
				return null;
			},
			update(e, t) {
				return e != null && (e = t.changes.mapPos(e)), t.effects.reduce((e, t) => t.is(to) ? t.value : e, e);
			}
		}), ro = /*@__PURE__*/ z.fromClass(class {
			constructor(e) {
				this.view = e, this.cursor = null, this.measureReq = {
					read: this.readPos.bind(this),
					write: this.drawCursor.bind(this)
				};
			}
			update(e) {
				var t;
				let n = e.state.field(no);
				n == null ? this.cursor != null && ((t = this.cursor) == null || t.remove(), this.cursor = null) : (this.cursor || (this.cursor = this.view.scrollDOM.appendChild(document.createElement("div")), this.cursor.className = "cm-dropCursor"), (e.startState.field(no) != n || e.docChanged || e.geometryChanged) && this.view.requestMeasure(this.measureReq));
			}
			readPos() {
				let { view: e } = this, t = e.state.field(no), n = t != null && e.coordsAtPos(t);
				if (!n) return null;
				let r = e.scrollDOM.getBoundingClientRect();
				return {
					left: n.left - r.left + e.scrollDOM.scrollLeft * e.scaleX,
					top: n.top - r.top + e.scrollDOM.scrollTop * e.scaleY,
					height: n.bottom - n.top
				};
			}
			drawCursor(e) {
				if (this.cursor) {
					let { scaleX: t, scaleY: n } = this.view;
					e ? (this.cursor.style.left = e.left / t + "px", this.cursor.style.top = e.top / n + "px", this.cursor.style.height = e.height / n + "px") : this.cursor.style.left = "-100000px";
				}
			}
			destroy() {
				this.cursor && this.cursor.remove();
			}
			setDropPos(e) {
				this.view.state.field(no) != e && this.view.dispatch({ effects: to.of(e) });
			}
		}, { eventObservers: {
			dragover(e) {
				this.setDropPos(this.view.posAtCoords({
					x: e.clientX,
					y: e.clientY
				}));
			},
			dragleave(e) {
				e.target != this.view.contentDOM && this.view.contentDOM.contains(e.relatedTarget) || this.setDropPos(null);
			},
			dragend() {
				this.setDropPos(null);
			},
			drop() {
				this.setDropPos(null);
			}
		} }), io = class {
			constructor(e) {
				let { regexp: t, decoration: n, decorate: r, boundary: i, maxLength: a = 1e3 } = e;
				if (!t.global) throw RangeError("The regular expression given to MatchDecorator should have its 'g' flag set");
				if (this.regexp = t, r) this.addMatch = (e, t, n, i) => r(i, n, n + e[0].length, e, t);
				else if (typeof n == "function") this.addMatch = (e, t, r, i) => {
					let a = n(e, t, r);
					a && i(r, r + e[0].length, a);
				};
				else if (n) this.addMatch = (e, t, r, i) => i(r, r + e[0].length, n);
				else throw RangeError("Either 'decorate' or 'decoration' should be provided to MatchDecorator");
				this.boundary = i, this.maxLength = a;
			}
			createDeco(e) {
				let t = new c(), n = t.add.bind(t);
				for (let { from: t, to: r } of Hn(e, this.maxLength)) Vn(e.state.doc, this.regexp, t, r, (t, r) => this.addMatch(r, e, t, n));
				return t.finish();
			}
			updateDeco(e, t) {
				let n = 1e9, r = -1;
				return e.docChanged && e.changes.iterChanges((t, i, a, o) => {
					o >= e.view.viewport.from && a <= e.view.viewport.to && (n = Math.min(a, n), r = Math.max(o, r));
				}), e.viewportMoved || r - n > 1e3 ? this.createDeco(e.view) : r > -1 ? this.updateRange(e.view, t.map(e.changes), n, r) : t;
			}
			updateRange(e, t, n, r) {
				for (let i of e.visibleRanges) {
					let a = Math.max(i.from, n), o = Math.min(i.to, r);
					if (o >= a) {
						let n = e.state.doc.lineAt(a), r = n.to < o ? e.state.doc.lineAt(o) : n, s = Math.max(i.from, n.from), c = Math.min(i.to, r.to);
						if (this.boundary) {
							for (; a > n.from; a--) if (this.boundary.test(n.text[a - 1 - n.from])) {
								s = a;
								break;
							}
							for (; o < r.to; o++) if (this.boundary.test(r.text[o - r.from])) {
								c = o;
								break;
							}
						}
						let l = [], u, d = (e, t, n) => l.push(n.range(e, t));
						if (n == r) for (this.regexp.lastIndex = s - n.from; (u = this.regexp.exec(n.text)) && u.index < c - n.from;) this.addMatch(u, e, u.index + n.from, d);
						else Vn(e.state.doc, this.regexp, s, c, (t, n) => this.addMatch(n, e, t, d));
						t = t.update({
							filterFrom: s,
							filterTo: c,
							filter: (e, t) => e < s || t > c,
							add: l
						});
					}
				}
				return t;
			}
		}, ao = /x/.unicode == null ? "g" : "gu", oo = /*@__PURE__*/ RegExp("[\0-\b\n--­؜​‎‏\u2028\u2029‭‮⁦⁧⁩﻿￹-￼]", ao), so = {
			0: "null",
			7: "bell",
			8: "backspace",
			10: "newline",
			11: "vertical tab",
			13: "carriage return",
			27: "escape",
			8203: "zero width space",
			8204: "zero width non-joiner",
			8205: "zero width joiner",
			8206: "left-to-right mark",
			8207: "right-to-left mark",
			8232: "line separator",
			8237: "left-to-right override",
			8238: "right-to-left override",
			8294: "left-to-right isolate",
			8295: "right-to-left isolate",
			8297: "pop directional isolate",
			8233: "paragraph separator",
			65279: "zero width no-break space",
			65532: "object replacement"
		}, co = null, lo = /*@__PURE__*/ o.define({ combine(e) {
			let t = a(e, {
				render: null,
				specialChars: oo,
				addSpecialChars: null
			});
			return (t.replaceTabs = !Un()) && (t.specialChars = RegExp("	|" + t.specialChars.source, ao)), t.addSpecialChars && (t.specialChars = RegExp(t.specialChars.source + "|" + t.addSpecialChars.source, ao)), t;
		} }), uo = null, fo = "•", po = class extends D {
			constructor(e, t) {
				super(), this.options = e, this.code = t;
			}
			eq(e) {
				return e.code == this.code;
			}
			toDOM(e) {
				let t = Kn(this.code), n = e.state.phrase("Control character") + " " + (so[this.code] || "0x" + this.code.toString(16)), r = this.options.render && this.options.render(this.code, n, t);
				if (r) return r;
				let i = document.createElement("span");
				return i.textContent = t, i.title = n, i.setAttribute("aria-label", n), i.className = "cm-specialChar", i;
			}
			ignoreEvent() {
				return !1;
			}
		}, mo = class extends D {
			constructor(e) {
				super(), this.width = e;
			}
			eq(e) {
				return e.width == this.width;
			}
			toDOM() {
				let e = document.createElement("span");
				return e.textContent = "	", e.className = "cm-tab", e.style.width = this.width + "px", e;
			}
			ignoreEvent() {
				return !1;
			}
		}, ho = /*@__PURE__*/ k.line({ class: "cm-activeLine" }), go = /*@__PURE__*/ z.fromClass(class {
			constructor(e) {
				this.decorations = this.getDeco(e);
			}
			update(e) {
				(e.docChanged || e.selectionSet) && (this.decorations = this.getDeco(e.view));
			}
			getDeco(e) {
				let t = -1, n = [];
				for (let r of e.state.selection.ranges) {
					let i = e.lineBlockAt(r.head);
					i.from > t && (n.push(ho.range(i.from)), t = i.from);
				}
				return k.set(n);
			}
		}, { decorations: (e) => e.decorations }), _o = 2e3, vo = {
			Alt: [18, (e) => !!e.altKey],
			Control: [17, (e) => !!e.ctrlKey],
			Shift: [16, (e) => !!e.shiftKey],
			Meta: [91, (e) => !!e.metaKey]
		}, yo = { style: "cursor: crosshair" }, bo = "-10000px", xo = class {
			constructor(e, t, n, r) {
				this.facet = t, this.createTooltipView = n, this.removeTooltipView = r, this.input = e.state.facet(t), this.tooltips = this.input.filter((e) => e);
				let i = null;
				this.tooltipViews = this.tooltips.map((e) => i = n(e, i));
			}
			update(e, t) {
				var n;
				let r = e.state.facet(this.facet), i = r.filter((e) => e);
				if (r === this.input) {
					for (let t of this.tooltipViews) t.update && t.update(e);
					return !1;
				}
				let a = [], o = t ? [] : null;
				for (let n = 0; n < i.length; n++) {
					let r = i[n], s = -1;
					if (r) {
						for (let e = 0; e < this.tooltips.length; e++) {
							let t = this.tooltips[e];
							t && t.create == r.create && (s = e);
						}
						if (s < 0) a[n] = this.createTooltipView(r, n ? a[n - 1] : null), o && (o[n] = !!r.above);
						else {
							let r = a[n] = this.tooltipViews[s];
							o && (o[n] = t[s]), r.update && r.update(e);
						}
					}
				}
				for (let e of this.tooltipViews) a.indexOf(e) < 0 && (this.removeTooltipView(e), (n = e.destroy) == null || n.call(e));
				return t && (o.forEach((e, n) => t[n] = e), t.length = o.length), this.input = r, this.tooltips = i, this.tooltipViews = a, !0;
			}
		}, So = /*@__PURE__*/ o.define({ combine: (e) => ({
			position: E.ios ? "absolute" : e.find((e) => e.position)?.position || "fixed",
			parent: e.find((e) => e.parent)?.parent || null,
			tooltipSpace: e.find((e) => e.tooltipSpace)?.tooltipSpace || tr
		}) }), Co = /*@__PURE__*/ new WeakMap(), wo = /*@__PURE__*/ z.fromClass(class {
			constructor(e) {
				this.view = e, this.above = [], this.inView = !0, this.madeAbsolute = !1, this.lastTransaction = 0, this.measureTimeout = -1;
				let t = e.state.facet(So);
				this.position = t.position, this.parent = t.parent, this.classes = e.themeClasses, this.createContainer(), this.measureReq = {
					read: this.readMeasure.bind(this),
					write: this.writeMeasure.bind(this),
					key: this
				}, this.resizeObserver = typeof ResizeObserver == "function" ? new ResizeObserver(() => this.measureSoon()) : null, this.manager = new xo(e, Do, (e, t) => this.createTooltip(e, t), (e) => {
					this.resizeObserver && this.resizeObserver.unobserve(e.dom), e.dom.remove();
				}), this.above = this.manager.tooltips.map((e) => !!e.above), this.intersectionObserver = typeof IntersectionObserver == "function" ? new IntersectionObserver((e) => {
					Date.now() > this.lastTransaction - 50 && e.length > 0 && e[e.length - 1].intersectionRatio < 1 && this.measureSoon();
				}, { threshold: [1] }) : null, this.observeIntersection(), e.win.addEventListener("resize", this.measureSoon = this.measureSoon.bind(this)), this.maybeMeasure();
			}
			createContainer() {
				this.parent ? (this.container = document.createElement("div"), this.container.style.position = "relative", this.container.className = this.view.themeClasses, this.parent.appendChild(this.container)) : this.container = this.view.dom;
			}
			observeIntersection() {
				if (this.intersectionObserver) {
					this.intersectionObserver.disconnect();
					for (let e of this.manager.tooltipViews) this.intersectionObserver.observe(e.dom);
				}
			}
			measureSoon() {
				this.measureTimeout < 0 && (this.measureTimeout = setTimeout(() => {
					this.measureTimeout = -1, this.maybeMeasure();
				}, 50));
			}
			update(e) {
				e.transactions.length && (this.lastTransaction = Date.now());
				let t = this.manager.update(e, this.above);
				t && this.observeIntersection();
				let n = t || e.geometryChanged, r = e.state.facet(So);
				if (r.position != this.position && !this.madeAbsolute) {
					this.position = r.position;
					for (let e of this.manager.tooltipViews) e.dom.style.position = this.position;
					n = !0;
				}
				if (r.parent != this.parent) {
					this.parent && this.container.remove(), this.parent = r.parent, this.createContainer();
					for (let e of this.manager.tooltipViews) this.container.appendChild(e.dom);
					n = !0;
				} else this.parent && this.view.themeClasses != this.classes && (this.classes = this.container.className = this.view.themeClasses);
				n && this.maybeMeasure();
			}
			createTooltip(e, t) {
				let n = e.create(this.view), r = t ? t.dom : null;
				if (n.dom.classList.add("cm-tooltip"), e.arrow && !n.dom.querySelector(".cm-tooltip > .cm-tooltip-arrow")) {
					let e = document.createElement("div");
					e.className = "cm-tooltip-arrow", n.dom.appendChild(e);
				}
				return n.dom.style.position = this.position, n.dom.style.top = bo, n.dom.style.left = "0px", this.container.insertBefore(n.dom, r), n.mount && n.mount(this.view), this.resizeObserver && this.resizeObserver.observe(n.dom), n;
			}
			destroy() {
				var e, t, n;
				this.view.win.removeEventListener("resize", this.measureSoon);
				for (let t of this.manager.tooltipViews) t.dom.remove(), (e = t.destroy) == null || e.call(t);
				this.parent && this.container.remove(), (t = this.resizeObserver) == null || t.disconnect(), (n = this.intersectionObserver) == null || n.disconnect(), clearTimeout(this.measureTimeout);
			}
			readMeasure() {
				let e = 1, t = 1, n = !1, r = 0;
				if (this.position == "fixed" && this.manager.tooltipViews.length) {
					let { dom: e } = this.manager.tooltipViews[0];
					if (E.safari) {
						if (e.style.top == bo && e.style.left == "0px") {
							let t = e.getBoundingClientRect();
							n = Math.abs(t.top + 1e4) > 1 || Math.abs(t.left) > 1;
						}
					} else n = !!e.offsetParent && e.offsetParent != this.container.ownerDocument.body;
				}
				if (n || this.position == "absolute") {
					if (this.parent) {
						let n = this.parent.getBoundingClientRect();
						n.width && n.height && (e = n.width / this.parent.offsetWidth, t = n.height / this.parent.offsetHeight);
					} else ({scaleX: e, scaleY: t} = this.view.viewState);
				} else r = er(this.view).left;
				return {
					visible: Te(this.view.scrollDOM.getBoundingClientRect(), et(this.view)),
					parent: this.parent ? this.container.getBoundingClientRect() : this.view.dom.getBoundingClientRect(),
					pos: this.manager.tooltips.map((e, t) => {
						let n = this.manager.tooltipViews[t];
						return n.getCoords ? n.getCoords(e.pos) : this.view.coordsAtPos(e.pos);
					}),
					size: this.manager.tooltipViews.map(({ dom: e }) => e.getBoundingClientRect()),
					space: this.view.state.facet(So).tooltipSpace(this.view),
					scaleX: e,
					scaleY: t,
					makeAbsolute: n,
					fixedLeft: r
				};
			}
			writeMeasure(e) {
				if (e.makeAbsolute) {
					this.madeAbsolute = !0, this.position = "absolute";
					for (let e of this.manager.tooltipViews) e.dom.style.position = "absolute";
				}
				let { visible: t, space: n, scaleX: r, scaleY: i } = e, a = [];
				for (let o = 0; o < this.manager.tooltips.length; o++) {
					let s = this.manager.tooltips[o], c = this.manager.tooltipViews[o], { dom: l } = c, u = e.pos[o], d = e.size[o];
					if (!u || s.clip !== !1 && (u.bottom <= Math.max(t.top, n.top) || u.top >= Math.min(t.bottom, n.bottom) || u.right < Math.max(t.left, n.left) - .1 || u.left > Math.min(t.right, n.right) + .1)) {
						l.style.top = bo;
						continue;
					}
					let f = s.arrow ? c.dom.querySelector(".cm-tooltip-arrow") : null, p = f ? 7 : 0, m = d.right - d.left, h = Co.get(c) ?? d.bottom - d.top, g = c.offset || Eo, _ = this.view.textDirection == P.LTR, v = d.width > n.right - n.left ? _ ? n.left : n.right - d.width : _ ? Math.max(n.left, Math.min(u.left - (f ? 14 : 0) + g.x, n.right - m)) : Math.min(Math.max(n.left, u.left - m + (f ? 14 : 0) - g.x), n.right - m), y = this.above[o];
					!s.strictSide && (y ? u.top - h - p - g.y < n.top : u.bottom + h + p + g.y > n.bottom) && y == n.bottom - u.bottom > u.top - n.top && (y = this.above[o] = !y);
					let b = (y ? u.top - n.top : n.bottom - u.bottom) - p;
					if (b < h && c.resize !== !1) {
						if (b < this.view.defaultLineHeight) {
							l.style.top = bo;
							continue;
						}
						Co.set(c, h), l.style.height = (h = b) / i + "px";
					} else l.style.height && (l.style.height = "");
					let x = y ? u.top - h - p - g.y : u.bottom + p + g.y, ee = v + m;
					if (c.overlap !== !0) for (let e of a) e.left < ee && e.right > v && e.top < x + h && e.bottom > x && (x = y ? e.top - h - 2 - p : e.bottom + p + 2);
					if (this.position == "absolute" ? (l.style.top = (x - e.parent.top) / i + "px", nr(l, (v - e.parent.left) / r)) : (l.style.top = x / i + "px", nr(l, (v - e.fixedLeft) / r)), f) {
						let e = u.left + (_ ? g.x : -g.x) - (v + 14 - 7);
						f.style.left = e / r + "px";
					}
					c.overlap !== !0 && a.push({
						left: v,
						top: x,
						right: ee,
						bottom: x + h
					}), l.classList.toggle("cm-tooltip-above", y), l.classList.toggle("cm-tooltip-below", !y), c.positioned && c.positioned(e.space);
				}
			}
			maybeMeasure() {
				if (this.manager.tooltips.length && (this.view.inView && this.view.requestMeasure(this.measureReq), this.inView != this.view.inView && (this.inView = this.view.inView, !this.inView))) for (let e of this.manager.tooltipViews) e.dom.style.top = bo;
			}
		}, { eventObservers: { scroll() {
			this.maybeMeasure();
		} } }), To = /*@__PURE__*/ Z.baseTheme({
			".cm-tooltip": {
				zIndex: 500,
				boxSizing: "border-box"
			},
			"&light .cm-tooltip": {
				border: "1px solid #bbb",
				backgroundColor: "#f5f5f5"
			},
			"&light .cm-tooltip-section:not(:first-child)": { borderTop: "1px solid #bbb" },
			"&dark .cm-tooltip": {
				backgroundColor: "#333338",
				color: "white"
			},
			".cm-tooltip-arrow": {
				height: "7px",
				width: "14px",
				position: "absolute",
				zIndex: -1,
				overflow: "hidden",
				"&:before, &:after": {
					content: "''",
					position: "absolute",
					width: 0,
					height: 0,
					borderLeft: "7px solid transparent",
					borderRight: "7px solid transparent"
				},
				".cm-tooltip-above &": {
					bottom: "-7px",
					"&:before": { borderTop: "7px solid #bbb" },
					"&:after": {
						borderTop: "7px solid #f5f5f5",
						bottom: "1px"
					}
				},
				".cm-tooltip-below &": {
					top: "-7px",
					"&:before": { borderBottom: "7px solid #bbb" },
					"&:after": {
						borderBottom: "7px solid #f5f5f5",
						top: "1px"
					}
				}
			},
			"&dark .cm-tooltip .cm-tooltip-arrow": {
				"&:before": {
					borderTopColor: "#333338",
					borderBottomColor: "#333338"
				},
				"&:after": {
					borderTopColor: "transparent",
					borderBottomColor: "transparent"
				}
			}
		}), Eo = {
			x: 0,
			y: 0
		}, Do = /*@__PURE__*/ o.define({ enables: [wo, To] }), Oo = /*@__PURE__*/ o.define({ combine: (e) => e.reduce((e, t) => e.concat(t), []) }), ko = class e {
			static create(t) {
				return new e(t);
			}
			constructor(e) {
				this.view = e, this.mounted = !1, this.dom = document.createElement("div"), this.dom.classList.add("cm-tooltip-hover"), this.manager = new xo(e, Oo, (e, t) => this.createHostedView(e, t), (e) => e.dom.remove());
			}
			createHostedView(e, t) {
				let n = e.create(this.view);
				return n.dom.classList.add("cm-tooltip-section"), this.dom.insertBefore(n.dom, t ? t.dom.nextSibling : this.dom.firstChild), this.mounted && n.mount && n.mount(this.view), n;
			}
			mount(e) {
				for (let t of this.manager.tooltipViews) t.mount && t.mount(e);
				this.mounted = !0;
			}
			positioned(e) {
				for (let t of this.manager.tooltipViews) t.positioned && t.positioned(e);
			}
			update(e) {
				this.manager.update(e);
			}
			destroy() {
				var e;
				for (let t of this.manager.tooltipViews) (e = t.destroy) == null || e.call(t);
			}
			passProp(e) {
				let t;
				for (let n of this.manager.tooltipViews) {
					let r = n[e];
					if (r !== void 0) {
						if (t === void 0) t = r;
						else if (t !== r) return;
					}
				}
				return t;
			}
			get offset() {
				return this.passProp("offset");
			}
			get getCoords() {
				return this.passProp("getCoords");
			}
			get overlap() {
				return this.passProp("overlap");
			}
			get resize() {
				return this.passProp("resize");
			}
		}, Ao = /*@__PURE__*/ Do.compute([Oo], (e) => {
			let t = e.facet(Oo);
			return t.length === 0 ? null : {
				pos: Math.min(...t.map((e) => e.pos)),
				end: Math.max(...t.map((e) => e.end ?? e.pos)),
				create: ko.create,
				above: t[0].above,
				arrow: t.some((e) => e.arrow)
			};
		}), jo = /*@__PURE__*/ o.define(), Mo = class {
			constructor(e, t, n, r, i, a) {
				this.view = e, this.source = t, this.field = n, this.locked = r, this.setHover = i, this.hoverTime = a, this.hoverTimeout = -1, this.restartTimeout = -1, this.pending = null, this.lastMove = {
					x: 0,
					y: 0,
					target: e.dom,
					time: 0
				}, this.checkHover = this.checkHover.bind(this), e.dom.addEventListener("mouseleave", this.mouseleave = this.mouseleave.bind(this)), e.dom.addEventListener("mousemove", this.mousemove = this.mousemove.bind(this));
			}
			update(e) {
				this.pending && (this.pending = null, clearTimeout(this.restartTimeout), this.restartTimeout = setTimeout(() => this.startHover(), 20));
			}
			get active() {
				return this.view.state.field(this.field);
			}
			checkHover() {
				if (this.hoverTimeout = -1, this.active.length) return;
				let e = Date.now() - this.lastMove.time;
				e < this.hoverTime ? this.hoverTimeout = setTimeout(this.checkHover, this.hoverTime - e) : this.startHover();
			}
			startHover() {
				clearTimeout(this.restartTimeout);
				let { view: e, lastMove: t } = this, n = e.docView.tile.nearest(t.target);
				if (!n) return;
				let r, i = 1;
				if (n.isWidget()) r = n.posAtStart;
				else {
					if (r = e.posAtCoords(t), r == null) return;
					let n = e.coordsAtPos(r);
					if (!n || t.y < n.top || t.y > n.bottom) return;
					let a = e.bidiSpans(e.state.doc.lineAt(r)).find((e) => e.from <= r && e.to >= r), o = a && a.dir == P.RTL ? -1 : 1;
					i = t.x < n.left ? -o : o;
					let s = i < 0 ? r ? e.coordsForChar(r - 1) : null : r < e.state.doc.length ? e.coordsForChar(r) : null, c = Math.max(s ? s.right - s.left : 0, e.defaultCharacterWidth);
					if (t.x < n.left - c || t.x > n.right + c) return;
				}
				this.activateHover(e, r, i);
			}
			activateHover(e, t, n, r) {
				let i = this.source(e, t, n), a = (t) => {
					if (t && (!Array.isArray(t) || t.length)) {
						let n = Array.isArray(t) ? t : [t];
						r && this.locked.set(n, r), e.dispatch({ effects: this.setHover.of(n) });
					}
				};
				if (i && "then" in i) {
					let n = this.pending = { pos: t };
					i.then((e) => {
						this.pending == n && (this.pending = null, a(e));
					}, (t) => w(e.state, t, "hover tooltip"));
				} else a(i);
			}
			get tooltip() {
				let e = this.view.plugin(wo), t = e ? e.manager.tooltips.findIndex((e) => e.create == ko.create) : -1;
				return t > -1 ? e.manager.tooltipViews[t] : null;
			}
			mousemove(e) {
				this.lastMove = {
					x: e.clientX,
					y: e.clientY,
					target: e.target,
					time: Date.now()
				}, this.hoverTimeout < 0 && (this.hoverTimeout = setTimeout(this.checkHover, this.hoverTime));
				let { active: t, tooltip: n } = this;
				if (t.length && !this.locked.has(t) && n && !rr(n.dom, e) || this.pending) {
					let { pos: n } = t[0] || this.pending, r = t[0]?.end ?? n;
					(n == r ? this.view.posAtCoords(this.lastMove) != n : !ir(this.view, n, r, e.clientX, e.clientY)) && (this.view.dispatch({ effects: this.setHover.of([]) }), this.pending = null);
				}
			}
			mouseleave(e) {
				clearTimeout(this.hoverTimeout), this.hoverTimeout = -1;
				let { active: t } = this;
				if (t.length && !this.locked.has(t)) {
					let { tooltip: t } = this;
					t && t.dom.contains(e.relatedTarget) ? this.watchTooltipLeave(t.dom) : this.view.dispatch({ effects: this.setHover.of([]) });
				}
			}
			watchTooltipLeave(e) {
				let t = (n) => {
					e.removeEventListener("mouseleave", t);
					let { active: r } = this;
					r.length && !this.locked.has(r) && !this.view.dom.contains(n.relatedTarget) && this.view.dispatch({ effects: this.setHover.of([]) });
				};
				e.addEventListener("mouseleave", t);
			}
			destroy() {
				clearTimeout(this.hoverTimeout), clearTimeout(this.restartTimeout), this.view.dom.removeEventListener("mouseleave", this.mouseleave), this.view.dom.removeEventListener("mousemove", this.mousemove);
			}
		}, No = 4, Po = /*@__PURE__*/ p.define(), Fo = /*@__PURE__*/ o.define({ combine(e) {
			let t, n;
			for (let r of e) t ||= r.topContainer, n ||= r.bottomContainer;
			return {
				topContainer: t,
				bottomContainer: n
			};
		} }), Io = /*@__PURE__*/ z.fromClass(class {
			constructor(e) {
				this.input = e.state.facet(Ro), this.specs = this.input.filter((e) => e), this.panels = this.specs.map((t) => t(e));
				let t = e.state.facet(Fo);
				this.top = new Lo(e, !0, t.topContainer), this.bottom = new Lo(e, !1, t.bottomContainer), this.top.sync(this.panels.filter((e) => e.top)), this.bottom.sync(this.panels.filter((e) => !e.top));
				for (let e of this.panels) e.dom.classList.add("cm-panel"), e.mount && e.mount();
			}
			update(e) {
				let t = e.state.facet(Fo);
				this.top.container != t.topContainer && (this.top.sync([]), this.top = new Lo(e.view, !0, t.topContainer)), this.bottom.container != t.bottomContainer && (this.bottom.sync([]), this.bottom = new Lo(e.view, !1, t.bottomContainer)), this.top.syncClasses(), this.bottom.syncClasses();
				let n = e.state.facet(Ro);
				if (n != this.input) {
					let t = n.filter((e) => e), r = [], i = [], a = [], o = [];
					for (let n of t) {
						let t = this.specs.indexOf(n), s;
						t < 0 ? (s = n(e.view), o.push(s)) : (s = this.panels[t], s.update && s.update(e)), r.push(s), (s.top ? i : a).push(s);
					}
					this.specs = t, this.panels = r, this.top.sync(i), this.bottom.sync(a);
					for (let e of o) e.dom.classList.add("cm-panel"), e.mount && e.mount();
				} else for (let t of this.panels) t.update && t.update(e);
			}
			destroy() {
				this.top.sync([]), this.bottom.sync([]);
			}
		}, { provide: (e) => Z.coveredMargins.of((t) => {
			let n = t.plugin(e);
			if (!n) return null;
			let r, i, a;
			return n.top.dom && !n.top.container && (r = n.top.dom.getBoundingClientRect().bottom, a = n.top.dom), n.bottom.dom && !n.bottom.container && (i = n.bottom.dom.getBoundingClientRect().top, a = n.bottom.dom), a ? {
				top: r,
				bottom: i,
				elt: a
			} : null;
		}) }), Lo = class {
			constructor(e, t, n) {
				this.view = e, this.top = t, this.container = n, this.dom = void 0, this.classes = "", this.panels = [], this.syncClasses();
			}
			sync(e) {
				for (let t of this.panels) t.destroy && e.indexOf(t) < 0 && t.destroy();
				this.panels = e, this.syncDOM();
			}
			syncDOM() {
				if (this.panels.length == 0) {
					this.dom &&= (this.dom.remove(), void 0);
					return;
				}
				if (!this.dom) {
					this.dom = document.createElement("div"), this.dom.className = this.top ? "cm-panels cm-panels-top" : "cm-panels cm-panels-bottom";
					let e = this.container || this.view.dom;
					e.insertBefore(this.dom, this.top ? e.firstChild : null);
				}
				let e = this.dom.firstChild;
				for (let t of this.panels) if (t.dom.parentNode == this.dom) {
					for (; e != t.dom;) e = lr(e);
					e = e.nextSibling;
				} else this.dom.insertBefore(t.dom, e);
				for (; e;) e = lr(e);
			}
			syncClasses() {
				if (this.container && this.classes != this.view.themeClasses) {
					for (let e of this.classes.split(" ")) e && this.container.classList.remove(e);
					for (let e of (this.classes = this.view.themeClasses).split(" ")) e && this.container.classList.add(e);
				}
			}
		}, Ro = /*@__PURE__*/ o.define({ enables: Io }), zo = /*@__PURE__*/ u.define({
			create() {
				return [];
			},
			update(e, t) {
				for (let n of t.effects) n.is(Bo) ? e = [n.value].concat(e) : n.is(Vo) && (e = e.filter((e) => e != n.value));
				return e;
			},
			provide: (e) => Ro.computeN([e], (t) => t.field(e))
		}), Bo = /*@__PURE__*/ p.define(), Vo = /*@__PURE__*/ p.define(), $ = class extends h {
			compare(e) {
				return this == e || this.constructor == e.constructor && this.eq(e);
			}
			eq(e) {
				return !1;
			}
			destroy(e) {}
		}, $.prototype.elementClass = "", $.prototype.toDOM = void 0, $.prototype.mapMode = f.TrackBefore, $.prototype.startSide = $.prototype.endSide = -1, $.prototype.point = !0, Ho = /*@__PURE__*/ o.define(), Uo = /*@__PURE__*/ o.define(), Wo = {
			class: "",
			renderEmptyElements: !1,
			elementStyle: "",
			markers: () => s.empty,
			lineMarker: () => null,
			widgetMarker: () => null,
			lineMarkerChange: null,
			initialSpacer: null,
			updateSpacer: null,
			domEventHandlers: {},
			side: "before"
		}, Go = /*@__PURE__*/ o.define(), Ko = /*@__PURE__*/ o.define({ combine: (e) => e.some((e) => e) }), qo = /*@__PURE__*/ z.fromClass(class {
			constructor(e) {
				this.view = e, this.domAfter = null, this.prevViewport = e.viewport, this.dom = document.createElement("div"), this.dom.className = "cm-gutters cm-gutters-before", this.dom.setAttribute("aria-hidden", "true"), this.dom.style.minHeight = this.view.contentHeight / this.view.scaleY + "px", this.gutters = e.state.facet(Go).map((t) => new Yo(e, t)), this.fixed = !e.state.facet(Ko);
				for (let e of this.gutters) e.config.side == "after" ? this.getDOMAfter().appendChild(e.dom) : this.dom.appendChild(e.dom);
				this.fixed && (this.dom.style.position = "sticky"), this.syncGutters(!1), e.scrollDOM.insertBefore(this.dom, e.contentDOM);
			}
			getDOMAfter() {
				return this.domAfter || (this.domAfter = document.createElement("div"), this.domAfter.className = "cm-gutters cm-gutters-after", this.domAfter.setAttribute("aria-hidden", "true"), this.domAfter.style.minHeight = this.view.contentHeight / this.view.scaleY + "px", this.domAfter.style.position = this.fixed ? "sticky" : "", this.view.scrollDOM.appendChild(this.domAfter)), this.domAfter;
			}
			update(e) {
				if (this.updateGutters(e)) {
					let t = this.prevViewport, n = e.view.viewport, r = Math.min(t.to, n.to) - Math.max(t.from, n.from);
					this.syncGutters(r < (n.to - n.from) * .8);
				}
				if (e.geometryChanged) {
					let e = this.view.contentHeight / this.view.scaleY + "px";
					this.dom.style.minHeight = e, this.domAfter && (this.domAfter.style.minHeight = e);
				}
				this.view.state.facet(Ko) != !this.fixed && (this.fixed = !this.fixed, this.dom.style.position = this.fixed ? "sticky" : "", this.domAfter && (this.domAfter.style.position = this.fixed ? "sticky" : "")), this.prevViewport = e.view.viewport;
			}
			syncGutters(e) {
				let t = this.dom.nextSibling;
				e && (this.dom.remove(), this.domAfter && this.domAfter.remove());
				let n = s.iter(this.view.state.facet(Ho), this.view.viewport.from), r = [], i = this.gutters.map((e) => new Jo(e, this.view.viewport, -this.view.documentPadding.top));
				for (let e of this.view.viewportLineBlocks) if (r.length && (r = []), Array.isArray(e.type)) {
					let t = !0;
					for (let a of e.type) if (a.type == O.Text && t) {
						gr(n, r, a.from);
						for (let e of i) e.line(this.view, a, r);
						t = !1;
					} else if (a.widget) for (let e of i) e.widget(this.view, a);
				} else if (e.type == O.Text) {
					gr(n, r, e.from);
					for (let t of i) t.line(this.view, e, r);
				} else if (e.widget) for (let t of i) t.widget(this.view, e);
				for (let e of i) e.finish();
				e && (this.view.scrollDOM.insertBefore(this.dom, t), this.domAfter && this.view.scrollDOM.appendChild(this.domAfter));
			}
			updateGutters(e) {
				let t = e.startState.facet(Go), n = e.state.facet(Go), r = e.docChanged || e.heightChanged || e.viewportChanged || !s.eq(e.startState.facet(Ho), e.state.facet(Ho), e.view.viewport.from, e.view.viewport.to);
				if (t == n) for (let t of this.gutters) t.update(e) && (r = !0);
				else {
					r = !0;
					let i = [];
					for (let r of n) {
						let n = t.indexOf(r);
						n < 0 ? i.push(new Yo(this.view, r)) : (this.gutters[n].update(e), i.push(this.gutters[n]));
					}
					for (let e of this.gutters) e.dom.remove(), i.indexOf(e) < 0 && e.destroy();
					for (let e of i) e.config.side == "after" ? this.getDOMAfter().appendChild(e.dom) : this.dom.appendChild(e.dom);
					this.gutters = i;
				}
				return r;
			}
			destroy() {
				for (let e of this.gutters) e.destroy();
				this.dom.remove(), this.domAfter && this.domAfter.remove();
			}
		}, { provide: (e) => Z.coveredMargins.of((t) => {
			let n = t.plugin(e);
			if (!n || n.gutters.length == 0 || !n.fixed) return null;
			let r = n.dom.getBoundingClientRect(), i = n.domAfter?.getBoundingClientRect();
			return t.textDirection == P.LTR ? {
				left: r.right,
				right: i?.left,
				elt: n.dom
			} : {
				right: r.left,
				left: i?.right,
				elt: n.dom
			};
		}) }), Jo = class {
			constructor(e, t, n) {
				this.gutter = e, this.height = n, this.i = 0, this.cursor = s.iter(e.markers, t.from);
			}
			addElement(e, t, n) {
				let { gutter: r } = this, i = (t.top - this.height) / e.scaleY, a = t.height / e.scaleY;
				if (this.i == r.elements.length) {
					let t = new Xo(e, a, i, n);
					r.elements.push(t), r.dom.appendChild(t.dom);
				} else r.elements[this.i].update(e, a, i, n);
				this.height = t.bottom, this.i++;
			}
			line(e, t, n) {
				let r = [];
				gr(this.cursor, r, t.from), n.length && (r = r.concat(n));
				let i = this.gutter.config.lineMarker(e, t, r);
				i && r.unshift(i);
				let a = this.gutter;
				(r.length != 0 || a.config.renderEmptyElements) && this.addElement(e, t, r);
			}
			widget(e, t) {
				let n = this.gutter.config.widgetMarker(e, t.widget, t), r = n ? [n] : null;
				for (let n of e.state.facet(Uo)) {
					let i = n(e, t.widget, t);
					i && (r ||= []).push(i);
				}
				r && this.addElement(e, t, r);
			}
			finish() {
				let e = this.gutter;
				for (; e.elements.length > this.i;) {
					let t = e.elements.pop();
					e.dom.removeChild(t.dom), t.destroy();
				}
			}
		}, Yo = class {
			constructor(e, t) {
				this.view = e, this.config = t, this.elements = [], this.spacer = null, this.dom = document.createElement("div"), this.dom.className = "cm-gutter" + (this.config.class ? " " + this.config.class : "");
				for (let n in t.domEventHandlers) this.dom.addEventListener(n, (r) => {
					let i = r.target, a;
					if (i != this.dom && this.dom.contains(i)) {
						for (; i.parentNode != this.dom;) i = i.parentNode;
						let e = i.getBoundingClientRect();
						a = (e.top + e.bottom) / 2;
					} else a = r.clientY;
					let o = e.lineBlockAtHeight(a - e.documentTop);
					t.domEventHandlers[n](e, o, r) && r.preventDefault();
				});
				this.markers = hr(t.markers(e)), t.initialSpacer && (this.spacer = new Xo(e, 0, 0, [t.initialSpacer(e)]), this.dom.appendChild(this.spacer.dom), this.spacer.dom.style.cssText += "visibility: hidden; pointer-events: none");
			}
			update(e) {
				let t = this.markers;
				if (this.markers = hr(this.config.markers(e.view)), this.spacer && this.config.updateSpacer) {
					let t = this.config.updateSpacer(this.spacer.markers[0], e);
					t != this.spacer.markers[0] && this.spacer.update(e.view, 0, 0, [t]);
				}
				let n = e.view.viewport;
				return !s.eq(this.markers, t, n.from, n.to) || (this.config.lineMarkerChange ? this.config.lineMarkerChange(e) : !1);
			}
			destroy() {
				for (let e of this.elements) e.destroy();
			}
		}, Xo = class {
			constructor(e, t, n, r) {
				this.height = -1, this.above = 0, this.markers = [], this.dom = document.createElement("div"), this.dom.className = "cm-gutterElement", this.update(e, t, n, r);
			}
			update(e, t, n, r) {
				this.height != t && (this.height = t, this.dom.style.height = t + "px"), this.above != n && (this.dom.style.marginTop = (this.above = n) ? n + "px" : ""), _r(this.markers, r) || this.setMarkers(e, r);
			}
			setMarkers(e, t) {
				let n = "cm-gutterElement", r = this.dom.firstChild;
				for (let i = 0, a = 0;;) {
					let o = a, s = i < t.length ? t[i++] : null, c = !1;
					if (s) {
						let e = s.elementClass;
						e && (n += " " + e);
						for (let e = a; e < this.markers.length; e++) if (this.markers[e].compare(s)) {
							o = e, c = !0;
							break;
						}
					} else o = this.markers.length;
					for (; a < o;) {
						let e = this.markers[a++];
						if (e.toDOM) {
							e.destroy(r);
							let t = r.nextSibling;
							r.remove(), r = t;
						}
					}
					if (!s) break;
					s.toDOM && (c ? r = r.nextSibling : this.dom.insertBefore(s.toDOM(e), r)), c && a++;
				}
				this.dom.className = n, this.markers = t;
			}
			destroy() {
				this.setMarkers(null, []);
			}
		}, Zo = /*@__PURE__*/ o.define(), Qo = /*@__PURE__*/ o.define(), $o = /*@__PURE__*/ o.define({ combine(e) {
			return a(e, {
				formatNumber: String,
				domEventHandlers: {}
			}, { domEventHandlers(e, t) {
				let n = Object.assign({}, e);
				for (let e in t) {
					let r = n[e], i = t[e];
					n[e] = r ? (e, t, n) => r(e, t, n) || i(e, t, n) : i;
				}
				return n;
			} });
		} }), es = class extends $ {
			constructor(e) {
				super(), this.number = e;
			}
			eq(e) {
				return this.number == e.number;
			}
			toDOM() {
				return document.createTextNode(this.number);
			}
		}, ts = /*@__PURE__*/ Go.compute([$o], (e) => ({
			class: "cm-lineNumbers",
			renderEmptyElements: !1,
			markers(e) {
				return e.state.facet(Zo);
			},
			lineMarker(e, t, n) {
				return n.some((e) => e.toDOM) ? null : new es(vr(e, e.state.doc.lineAt(t.from).number));
			},
			widgetMarker: (e, t, n) => {
				for (let r of e.state.facet(Qo)) {
					let i = r(e, t, n);
					if (i) return i;
				}
				return null;
			},
			lineMarkerChange: (e) => e.startState.facet($o) != e.state.facet($o),
			initialSpacer(e) {
				return new es(vr(e, br(e.state.doc.lines)));
			},
			updateSpacer(e, t) {
				let n = vr(t.view, br(t.view.state.doc.lines));
				return n == e.number ? e : new es(n);
			},
			domEventHandlers: e.facet($o).domEventHandlers,
			side: "before"
		})), ns = /*@__PURE__*/ new class extends $ {
			constructor() {
				super(...arguments), this.elementClass = "cm-activeLineGutter";
			}
		}(), rs = /*@__PURE__*/ Ho.compute(["selection"], (e) => {
			let t = [], n = -1;
			for (let r of e.selection.ranges) {
				let i = e.doc.lineAt(r.head).from;
				i > n && (n = i, t.push(ns.range(i)));
			}
			return s.of(t);
		});
	})))();
}
export { Qn as C, Do as D, Ro as E, w as S, ur as T, Wn as _, z as a, Ha as b, $n as c, dr as d, cr as f, xr as g, qn as h, $ as i, Ln as l, pr as m, P as n, D as o, sr as p, Z as r, or as s, k as t, Bn as u, ar as v, kn as w, yr as x, is as y };
