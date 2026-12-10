import { n as e, r as t } from "./rolldown-runtime-FLdVVtjm.js";
import { n, r } from "./micromark-util-chunked-nWECEbl4.js";
import { n as i, t as a } from "./micromark-util-combine-extensions-Usjlq5MA.js";
import { c as o, l as s } from "./micromark-util-character-DdvjG1Fw.js";
import { r as c, t as l } from "./micromark-factory-space-DyS5xBLu.js";
import { n as u, t as d } from "./micromark-util-edit-map-DoIHoKbV.js";
import { n as f } from "./micromark-util-resolve-all-Clst0-ge.js";
import { A as p, B as m, C as h, D as g, E as _, F as v, H as y, I as b, L as x, M as S, N as C, O as w, P as ee, R as T, S as E, T as D, U as O, V as k, W as te, _ as ne, a as re, b as ie, c as A, d as ae, f as oe, g as se, h as ce, i as j, j as M, k as N, l as le, m as ue, n as P, o as F, p as de, r as fe, s as pe, t as me, u as he, v as ge, w as _e, x as ve, y as ye, z as be } from "./micromark-core-commonmark-C0aOl8rC.js";
import { n as xe, t as Se } from "./micromark-util-subtokenize-BXiQ4Vjm.js";
// node_modules/.pnpm/micromark@4.0.3_supports-color@7.2.0/node_modules/micromark/lib/initialize/content.js
function Ce(e) {
	let t = e.attempt(this.parser.constructs.contentInitial, r, i), n;
	return t;
	function r(n) {
		if (n === null) e.consume(n);
		else return e.enter("lineEnding"), e.consume(n), e.exit("lineEnding"), l(e, t, "linePrefix");
	}
	function i(t) {
		return e.enter("paragraph"), a(t);
	}
	function a(t) {
		let r = e.enter("chunkText", {
			contentType: "text",
			previous: n
		});
		return n && (n.next = r), n = r, o(t);
	}
	function o(t) {
		if (t === null) e.exit("chunkText"), e.exit("paragraph"), e.consume(t);
		else return s(t) ? (e.consume(t), e.exit("chunkText"), a) : (e.consume(t), o);
	}
}
var I;
function L() {
	return (L = e((() => {
		c(), o(), I = { tokenize: Ce };
	})))();
}
// node_modules/.pnpm/micromark@4.0.3_supports-color@7.2.0/node_modules/micromark/lib/initialize/document.js
function we(e) {
	let t = this, n = [], r = 0, i, a, o;
	return c;
	function c(i) {
		if (r < n.length) {
			let a = n[r];
			return t.containerState = a[1], e.attempt(a[0].continuation, l, u)(i);
		}
		return u(i);
	}
	function l(e) {
		if (r++, t.containerState._closeFlow) {
			t.containerState._closeFlow = void 0, i && b();
			let n = t.events.length, a = n, o;
			for (; a--;) if (t.events[a][0] === "exit" && t.events[a][1].type === "chunkFlow") {
				o = t.events[a][1].end;
				break;
			}
			y(r);
			let s = n;
			for (; s < t.events.length;) t.events[s][1].end = { ...o }, s++;
			let c = new d();
			return c.add(a + 1, 0, t.events.slice(n)), c.add(n, s - n, []), c.consume(t.events), u(e);
		}
		return c(e);
	}
	function u(a) {
		if (r === n.length) {
			if (!i) return m(a);
			if (i.currentConstruct && i.currentConstruct.concrete) return g(a);
			t.interrupt = !(!i.currentConstruct || i._gfmTableDynamicInterruptHack);
		}
		return t.containerState = {}, e.check(R, f, p)(a);
	}
	function f(e) {
		return i && b(), y(r), m(e);
	}
	function p(e) {
		return t.parser.lazy[t.now().line] = r !== n.length, o = t.now().offset, g(e);
	}
	function m(n) {
		return t.containerState = {}, e.attempt(R, h, g)(n);
	}
	function h(e) {
		return r++, n.push([t.currentConstruct, t.containerState]), m(e);
	}
	function g(n) {
		if (n === null) i && b(), y(0), e.consume(n);
		else return i ||= t.parser.flow(t.now()), e.enter("chunkFlow", {
			_tokenizer: i,
			contentType: "flow",
			previous: a
		}), _(n);
	}
	function _(n) {
		if (n === null) v(e.exit("chunkFlow"), !0), y(0), e.consume(n);
		else return s(n) ? (e.consume(n), v(e.exit("chunkFlow")), r = 0, t.interrupt = void 0, c) : (e.consume(n), _);
	}
	function v(e, n) {
		let s = t.sliceStream(e);
		if (n && s.push(null), e.previous = a, a && (a.next = e), a = e, i.defineSkip(e.start), i.write(s), t.parser.lazy[e.start.line]) {
			let e = i.events.length;
			for (; e--;) if (i.events[e][1].start.offset < o && (!i.events[e][1].end || i.events[e][1].end.offset > o)) return;
			let n = t.events.length, a = n, s, c;
			for (; a--;) if (t.events[a][0] === "exit" && t.events[a][1].type === "chunkFlow") {
				if (s) {
					c = t.events[a][1].end;
					break;
				}
				s = !0;
			}
			for (y(r), e = n; e < t.events.length;) t.events[e][1].end = { ...c }, e++;
			let l = new d();
			l.add(a + 1, 0, t.events.slice(n)), l.add(n, e - n, []), l.consume(t.events);
		}
	}
	function y(r) {
		let i = n.length;
		for (; i-- > r;) {
			let r = n[i];
			t.containerState = r[1], r[0].exit.call(t, e);
		}
		n.length = r;
	}
	function b() {
		i.write([null]), a = void 0, i = void 0, t.containerState._closeFlow = void 0;
	}
}
function Te(e, t, n) {
	return l(e, e.attempt(this.parser.constructs.document, t, n), "linePrefix", this.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4);
}
var Ee, R;
function z() {
	return (z = e((() => {
		c(), o(), u(), Ee = { tokenize: we }, R = { tokenize: Te };
	})))();
}
// node_modules/.pnpm/micromark@4.0.3_supports-color@7.2.0/node_modules/micromark/lib/initialize/flow.js
function De(e) {
	let t = this, n = e.attempt(be, r, e.attempt(this.parser.constructs.flowInitial, i, l(e, e.attempt(this.parser.constructs.flow, i, e.attempt(D, i)), "linePrefix")));
	return n;
	function r(r) {
		if (r === null) e.consume(r);
		else return e.enter("lineEndingBlank"), e.consume(r), e.exit("lineEndingBlank"), t.currentConstruct = void 0, n;
	}
	function i(r) {
		if (r === null) e.consume(r);
		else return e.enter("lineEnding"), e.consume(r), e.exit("lineEnding"), t.currentConstruct = void 0, n;
	}
}
var B;
function V() {
	return (V = e((() => {
		m(), _(), c(), B = { tokenize: De };
	})))();
}
// node_modules/.pnpm/micromark@4.0.3_supports-color@7.2.0/node_modules/micromark/lib/initialize/text.js
function H(e) {
	return {
		resolveAll: U(e === "text" ? Oe : void 0),
		tokenize: t
	};
	function t(t) {
		let n = this, r = this.parser.constructs[e], i = t.attempt(r, a, o);
		return a;
		function a(e) {
			return c(e) ? i(e) : o(e);
		}
		function o(e) {
			if (e === null) t.consume(e);
			else return t.enter("data"), t.consume(e), s;
		}
		function s(e) {
			return c(e) ? (t.exit("data"), i(e)) : (t.consume(e), s);
		}
		function c(e) {
			if (e === null) return !0;
			let t = r[e], i = -1;
			if (t) for (; ++i < t.length;) {
				let e = t[i];
				if (!e.previous || e.previous.call(n, n.previous)) return !0;
			}
			return !1;
		}
	}
}
function U(e) {
	return t;
	function t(t, n) {
		let r = -1, i;
		for (; ++r <= t.length;) i === void 0 ? t[r] && t[r][1].type === "data" && (i = r, r++) : t[r] && t[r][1].type === "data" || (r !== i + 2 && (t[i][1].end = t[r - 1][1].end, t.splice(i + 2, r - i - 2), r = i + 2), i = void 0);
		return e ? e(t, n) : t;
	}
}
function Oe(e, t) {
	let n = new d(), r = 0;
	for (; ++r <= e.length;) if ((r === e.length || e[r][1].type === "lineEnding") && e[r - 1][1].type === "data") {
		let i = e[r - 1][1], a = t.sliceStream(i), o = a.length, s = -1, c = 0, l;
		for (; o--;) {
			let e = a[o];
			if (typeof e == "string") {
				for (s = e.length; e.charCodeAt(s - 1) === 32;) c++, s--;
				if (s) break;
				s = -1;
			} else if (e === -2) l = !0, c++;
			else if (e !== -1) {
				o++;
				break;
			}
		}
		if (t._contentTypeTextTrailing && r === e.length && (c = 0), c) {
			let a = {
				type: r === e.length || l || c < 2 ? "lineSuffix" : "hardBreakTrailing",
				start: {
					_bufferIndex: o ? s : i.start._bufferIndex + s,
					_index: i.start._index + o,
					line: i.end.line,
					column: i.end.column - c,
					offset: i.end.offset - c
				},
				end: { ...i.end }
			};
			i.end = { ...a.start }, i.start.offset === i.end.offset ? Object.assign(i, a) : n.add(r, 0, [[
				"enter",
				a,
				t
			], [
				"exit",
				a,
				t
			]]);
		}
		r++;
	}
	return n.consume(e), e;
}
var W, G, K;
function q() {
	return (q = e((() => {
		u(), W = { resolveAll: U() }, G = H("string"), K = H("text");
	})))();
}
// node_modules/.pnpm/micromark@4.0.3_supports-color@7.2.0/node_modules/micromark/lib/constructs.js
var ke = /* @__PURE__ */ t({
	attentionMarkers: () => Ne,
	contentInitial: () => Y,
	disable: () => Pe,
	document: () => J,
	flow: () => Ae,
	flowInitial: () => X,
	insideSpan: () => Z,
	string: () => je,
	text: () => Me
}), J, Y, X, Ae, je, Me, Z, Ne, Pe;
function Fe() {
	return (Fe = e((() => {
		te(), y(), T(), b(), ee(), S(), p(), w(), _e(), E(), ie(), ge(), se(), de(), ae(), le(), pe(), fe(), me(), re(), q(), J = {
			42: j,
			43: j,
			45: j,
			48: j,
			49: j,
			50: j,
			51: j,
			52: j,
			53: j,
			54: j,
			55: j,
			56: j,
			57: j,
			62: x
		}, Y = { 91: h }, X = {
			[-2]: N,
			[-1]: N,
			32: N
		}, Ae = {
			35: ye,
			42: F,
			45: [P, F],
			60: ne,
			61: P,
			95: F,
			96: M,
			126: M
		}, je = {
			38: C,
			92: v
		}, Me = {
			[-5]: A,
			[-4]: A,
			[-3]: A,
			33: oe,
			38: C,
			42: O,
			60: [k, ce],
			91: he,
			92: [ve, v],
			93: ue,
			95: O,
			96: g
		}, Z = { null: [O, W] }, Ne = { null: [42, 95] }, Pe = { null: [] };
	})))();
}
// node_modules/.pnpm/micromark@4.0.3_supports-color@7.2.0/node_modules/micromark/lib/create-tokenizer.js
function Ie(e, t, i) {
	let a = {
		_bufferIndex: -1,
		_index: 0,
		line: i && i.line || 1,
		column: i && i.column || 1,
		offset: i && i.offset || 0
	}, o = {}, c = [], l = [], u = [], d = {
		attempt: E(ee),
		check: E(T),
		consume: S,
		enter: C,
		exit: w,
		interrupt: E(T, { interrupt: !0 })
	}, p = {
		code: null,
		containerState: {},
		defineSkip: y,
		events: [],
		now: v,
		parser: e,
		previous: null,
		sliceSerialize: g,
		sliceStream: _,
		write: h
	}, m = t.tokenize.call(p, d);
	return t.resolveAll && c.push(t), p;
	function h(e) {
		return l = n(l, e), b(), l[l.length - 1] === null ? (D(t, 0), p.events = f(c, p.events, p), p.events) : [];
	}
	function g(e, t) {
		return Re(_(e), t);
	}
	function _(e) {
		return Le(l, e);
	}
	function v() {
		let { _bufferIndex: e, _index: t, line: n, column: r, offset: i } = a;
		return {
			_bufferIndex: e,
			_index: t,
			line: n,
			column: r,
			offset: i
		};
	}
	function y(e) {
		o[e.line] = e.column, k();
	}
	function b() {
		for (; a._index < l.length;) {
			let e = l[a._index];
			if (typeof e == "string") {
				let t = a._index;
				for (a._bufferIndex < 0 && (a._bufferIndex = 0); a._index === t && a._bufferIndex < e.length;) x(e.charCodeAt(a._bufferIndex));
			} else x(e);
		}
	}
	function x(e) {
		m = m(e);
	}
	function S(e) {
		s(e) ? (a.line++, a.column = 1, a.offset += e === -3 ? 2 : 1, k()) : e !== -1 && (a.column++, a.offset++), a._bufferIndex < 0 ? a._index++ : (a._bufferIndex++, a._bufferIndex === l[a._index].length && (a._bufferIndex = -1, a._index++)), p.previous = e;
	}
	function C(e, t) {
		let n = t || {};
		return n.type = e, n.start = v(), p.events.push([
			"enter",
			n,
			p
		]), u.push(n), n;
	}
	function w(e) {
		let t = u.pop();
		return t.end = v(), p.events.push([
			"exit",
			t,
			p
		]), t;
	}
	function ee(e, t) {
		D(e, t.from);
	}
	function T(e, t) {
		t.restore();
	}
	function E(e, t) {
		return n;
		function n(n, r, i) {
			let a, o, s, c;
			return Array.isArray(n) ? u(n) : "tokenize" in n ? u([n]) : l(n);
			function l(e) {
				return t;
				function t(t) {
					let n = t !== null && e[t], r = t !== null && e.null;
					return u([...Array.isArray(n) ? n : n ? [n] : [], ...Array.isArray(r) ? r : r ? [r] : []])(t);
				}
			}
			function u(e) {
				return a = e, o = 0, e.length === 0 ? i : f(e[o]);
			}
			function f(e) {
				return n;
				function n(n) {
					return c = O(), s = e, e.partial || (p.currentConstruct = e), e.name && p.parser.constructs.disable.null.includes(e.name) ? h(n) : e.tokenize.call(t ? Object.assign(Object.create(p), t) : p, d, m, h)(n);
				}
			}
			function m(t) {
				return e(s, c), r;
			}
			function h(e) {
				return c.restore(), ++o < a.length ? f(a[o]) : i;
			}
		}
	}
	function D(e, t) {
		e.resolveAll && !c.includes(e) && c.push(e), e.resolve && r(p.events, t, p.events.length - t, e.resolve(p.events.slice(t), p)), e.resolveTo && (p.events = e.resolveTo(p.events, p));
	}
	function O() {
		let e = v(), t = p.previous, n = p.currentConstruct, r = p.events.length, i = Array.from(u);
		return {
			from: r,
			restore: o
		};
		function o() {
			a = e, p.previous = t, p.currentConstruct = n, p.events.length = r, u = i, k();
		}
	}
	function k() {
		a.line in o && a.column < 2 && (a.column = o[a.line], a.offset += o[a.line] - 1);
	}
}
function Le(e, t) {
	let n = t.start._index, r = t.start._bufferIndex, i = t.end._index, a = t.end._bufferIndex, o;
	if (n === i) o = [e[n].slice(r, a)];
	else {
		if (o = e.slice(n, i), r > -1) {
			let e = o[0];
			typeof e == "string" ? o[0] = e.slice(r) : o.shift();
		}
		a > 0 && o.push(e[i].slice(0, a));
	}
	return o;
}
function Re(e, t) {
	let n = -1, r = [], i;
	for (; ++n < e.length;) {
		let a = e[n], o;
		if (typeof a == "string") o = a;
		else switch (a) {
			case -5:
				o = "\r";
				break;
			case -4:
				o = "\n";
				break;
			case -3:
				o = "\r\n";
				break;
			case -2:
				o = t ? " " : "	";
				break;
			case -1:
				if (!t && i) continue;
				o = " ";
				break;
			default: o = String.fromCharCode(a);
		}
		i = a === -2, r.push(o);
	}
	return r.join("");
}
function ze() {
	return (ze = e((() => {
		o();
	})))();
}
// node_modules/.pnpm/micromark@4.0.3_supports-color@7.2.0/node_modules/micromark/lib/parse.js
function Be(e) {
	let t = {
		constructs: a([ke, ...(e || {}).extensions || []]),
		content: n(I),
		defined: [],
		document: n(Ee),
		flow: n(B),
		lazy: {},
		string: n(G),
		text: n(K)
	};
	return t;
	function n(e) {
		return n;
		function n(n) {
			return Ie(t, e, n);
		}
	}
}
function Ve() {
	return (Ve = e((() => {
		i(), L(), z(), V(), q(), Fe(), ze();
	})))();
}
// node_modules/.pnpm/micromark@4.0.3_supports-color@7.2.0/node_modules/micromark/lib/postprocess.js
function He(e) {
	for (; !xe(e););
	return e;
}
function Ue() {
	return (Ue = e((() => {
		Se();
	})))();
}
// node_modules/.pnpm/micromark@4.0.3_supports-color@7.2.0/node_modules/micromark/lib/preprocess.js
function We() {
	let e = 1, t = "", n = !0, r;
	return i;
	function i(i, a, o) {
		i = t + (typeof i == "string" ? i.toString() : new TextDecoder(a || void 0).decode(i));
		let s = [], c = 0;
		for (t = "", n &&= (i.charCodeAt(0) === 65279 && c++, void 0); c < i.length;) {
			Q.lastIndex = c;
			let n = Q.exec(i), a = n && n.index !== void 0 ? n.index : i.length, o = i.charCodeAt(a);
			if (!n) {
				t = i.slice(c);
				break;
			}
			if (o === 10 && c === a && r) s.push(-3), r = void 0;
			else switch (r &&= (s.push(-5), void 0), c < a && (s.push(i.slice(c, a)), e += a - c), o) {
				case 0:
					s.push(65533), e++;
					break;
				case 9: {
					let t = Math.ceil(e / 4) * 4;
					for (s.push(-2); e++ < t;) s.push(-1);
					break;
				}
				case 10:
					s.push(-4), e = 1;
					break;
				default: r = !0, e = 1;
			}
			c = a + 1;
		}
		return o && (r && s.push(-5), t && s.push(t), s.push(null)), s;
	}
}
var Q;
function $() {
	return ($ = e((() => {
		Q = /[\0\t\n\r]/g;
	})))();
}
export { Ve as a, He as i, We as n, Be as o, Ue as r, $ as t };
