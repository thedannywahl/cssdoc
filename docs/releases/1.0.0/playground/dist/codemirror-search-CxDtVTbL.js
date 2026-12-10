import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { S as t, T as n, b as r, c as i, f as a, h as o, i as s, m as c, o as l, s as u, u as d, v as f, w as p, y as m } from "./codemirror-state-BxyWgW5z.js";
import { n as ee, t as h } from "./crelt-DW0QSryH.js";
import { E as te, T as ne, a as re, d as ie, f as g, r as _, t as v, w as ae, y as oe } from "./codemirror-view-BTPHo2ee.js";
// node_modules/.pnpm/@codemirror+search@6.7.3/node_modules/@codemirror/search/dist/index.js
function se(e) {
	try {
		return new RegExp(e, N), !0;
	} catch {
		return !1;
	}
}
function y(e, t) {
	if (t >= e.length) return t;
	let n = e.lineAt(t), r;
	for (; t < n.to && (r = n.text.charCodeAt(t - n.from)) >= 56320 && r < 57344;) t++;
	return t;
}
function ce(e) {
	let t = [xe, z];
	return e && t.push(R.of(e)), t;
}
function le(e, t, n, r) {
	return (n == 0 || e(t.sliceDoc(n - 1, n)) != s.Word) && (r == t.doc.length || e(t.sliceDoc(r, r + 1)) != s.Word);
}
function ue(e, t, n, r) {
	return e(t.sliceDoc(n, n + 1)) == s.Word && e(t.sliceDoc(r - 1, r)) == s.Word;
}
function de(e, t) {
	let { main: n, ranges: r } = e.selection, i = e.wordAt(n.head), a = i && i.from == n.from && i.to == n.to;
	for (let n = !1, i = new j(e.doc, t, r[r.length - 1].to);;) if (i.next(), i.done) {
		if (n) return null;
		i = new j(e.doc, t, 0, Math.max(0, r[r.length - 1].from - 1)), n = !0;
	} else {
		if (n && r.some((e) => e.from == i.value.from)) continue;
		if (a) {
			let t = e.wordAt(i.value.from);
			if (!t || t.from != i.value.from || t.to != i.value.to) continue;
		}
		return i.value;
	}
}
function fe(e, t, n) {
	return (r, i, a, o) => n && !n(r, i, a, o) ? !1 : e(r >= o && i <= o + a.length ? a.slice(r - o, i - o) : t.doc.sliceString(r, i), t, r, i);
}
function b(e, t, n, r) {
	let i;
	return e.wholeWord && (i = pe(t.doc, t.charCategorizer(t.selection.main.head))), e.test && (i = fe(e.test, t, i)), new j(t.doc, e.unquoted, n, r, e.caseSensitive ? void 0 : (e) => e.toLowerCase(), i);
}
function pe(e, t) {
	return (n, r, i, a) => ((a >= n || a + i.length <= r) && (a = Math.max(0, n - 2), i = e.sliceString(a, Math.min(e.length, r + 2))), (t(S(i, n - a)) != s.Word || t(C(i, n - a)) != s.Word) && (t(C(i, r - a)) != s.Word || t(S(i, r - a)) != s.Word));
}
function me(e, t, n) {
	return (r, i, a) => (!n || n(r, i, a)) && e(a[0], t, r, i);
}
function x(e, t, n, r) {
	let i;
	return e.wholeWord && (i = he(t.charCategorizer(t.selection.main.head))), e.test && (i = me(e.test, t, i)), new P(t.doc, e.search, {
		ignoreCase: !e.caseSensitive,
		test: i
	}, n, r);
}
function S(e, n) {
	return e.slice(t(e, n, !1), n);
}
function C(e, n) {
	return e.slice(n, t(e, n));
}
function he(e) {
	return (t, n, r) => !r[0].length || (e(S(r.input, r.index)) != s.Word || e(C(r.input, r.index)) != s.Word) && (e(C(r.input, r.index + r[0].length)) != s.Word || e(S(r.input, r.index + r[0].length)) != s.Word);
}
function w(e) {
	return (t) => {
		let n = t.state.field(G, !1);
		return n && n.query.spec.valid ? e(t, n) : X(t);
	};
}
function T(e) {
	return e.state.facet(B).createPanel(e);
}
function E(e, t) {
	let n = e.selection.main, r = n.empty || n.to > n.from + 100 ? "" : e.sliceDoc(n.from, n.to);
	if (t && !r) return t;
	let i = e.facet(B);
	return new V({
		search: t?.literal ?? i.literal ? r : r.replace(/\n/g, "\\n"),
		caseSensitive: t?.caseSensitive ?? i.caseSensitive,
		literal: t?.literal ?? i.literal,
		regexp: t?.regexp ?? i.regexp,
		wholeWord: t?.wholeWord ?? i.wholeWord
	});
}
function ge(e) {
	let t = g(e, T);
	return t && t.dom.querySelector("[main-field]");
}
function D(e) {
	let t = ge(e);
	t && t == e.root.activeElement && t.select();
}
function O(e, t) {
	return e.state.phrase(t);
}
function k(e, { from: t, to: n }) {
	let r = e.state.doc.lineAt(t), i = e.state.doc.lineAt(n).to, a = Math.max(r.from, t - Q), o = Math.min(i, n + Q), s = e.state.sliceDoc(a, o);
	if (a != r.from) {
		for (let e = 0; e < Q; e++) if (!$.test(s[e + 1]) && $.test(s[e])) {
			s = s.slice(e);
			break;
		}
	}
	if (o != i) {
		for (let e = s.length - 1; e > s.length - Q; e--) if (!$.test(s[e - 1]) && $.test(s[e])) {
			s = s.slice(0, e);
			break;
		}
	}
	return _.announce.of(`${e.state.phrase("current match")}. ${s} ${e.state.phrase("on line")} ${r.number}.`);
}
var A, j, M, N, P, F, I, L, _e, ve, R, ye, be, z, xe, Se, Ce, B, V, H, we, Te, U, W, G, K, Ee, De, Oe, q, J, ke, Ae, Y, je, X, Z, Me, Ne, Q, $, Pe, Fe;
function Ie() {
	return (Ie = e((() => {
		oe(), n(), ee(), A = typeof String.prototype.normalize == "function" ? (e) => e.normalize("NFKD") : (e) => e, j = class {
			constructor(e, t, n = 0, r = e.length, i, a) {
				this.test = a, this.value = {
					from: 0,
					to: 0,
					precise: !1
				}, this.done = !1, this.matches = [], this.buffer = "", this.bufferPos = 0, this.iter = e.iterRange(n, r), this.bufferStart = n, this.normalize = i ? (e) => i(A(e)) : A, this.query = this.normalize(t);
			}
			peek() {
				if (this.bufferPos == this.buffer.length) {
					if (this.bufferStart += this.buffer.length, this.iter.next(), this.iter.done) return -1;
					this.bufferPos = 0, this.buffer = this.iter.value;
				}
				return f(this.buffer, this.bufferPos);
			}
			next() {
				for (; this.matches.length;) this.matches.pop();
				return this.nextOverlapping();
			}
			nextOverlapping() {
				for (;;) {
					let e = this.peek();
					if (e < 0) return this.done = !0, this;
					let t = p(e), n = this.bufferStart + this.bufferPos;
					this.bufferPos += m(e);
					let r = this.normalize(t);
					if (r.length) for (let e = 0, i = n, a = !0;; e++) {
						let n = r.charCodeAt(e), o = this.match(n, i, a, this.bufferPos + this.bufferStart, e == r.length - 1);
						if (o) return this.value = o, this;
						if (e == r.length - 1) break;
						a && e < t.length && t.charCodeAt(e) == n ? i++ : a = !1;
					}
				}
			}
			match(e, t, n, r, i) {
				let a = null;
				for (let t = 0; t < this.matches.length;) {
					let n = this.matches[t], o = !1;
					this.query.charCodeAt(n.index) == e && (n.index == this.query.length - 1 ? a = {
						from: n.from,
						to: r,
						precise: i && n.precise
					} : (n.index++, o = !0)), o ? t++ : this.matches.splice(t, 1);
				}
				return this.query.charCodeAt(0) == e && (this.query.length == 1 ? a = {
					from: t,
					to: r,
					precise: n && i
				} : this.matches.push({
					from: t,
					index: 1,
					precise: n
				})), a && this.test && !this.test(a.from, a.to, this.buffer, this.bufferStart) && (a = null), a;
			}
		}, typeof Symbol < "u" && (j.prototype[Symbol.iterator] = function() {
			return this;
		}), M = {
			from: -1,
			to: -1,
			match: /*@__PURE__*/ /.*/.exec(""),
			precise: !0
		}, N = "gm" + (/x/.unicode == null ? "" : "u"), P = class {
			constructor(e, t, n, r = 0, i = e.length) {
				if (this.text = e, this.to = i, this.curLine = "", this.done = !1, this.value = M, /\\[sWDnr]|\n|\r|\[\^/.test(t)) return new L(e, t, n, r, i);
				this.re = new RegExp(t, N + (n?.ignoreCase ? "i" : "")), this.test = n?.test, this.iter = e.iter();
				let a = e.lineAt(r);
				this.curLineStart = a.from, this.matchPos = y(e, r), this.getLine(this.curLineStart);
			}
			getLine(e) {
				this.iter.next(e), this.iter.lineBreak ? this.curLine = "" : (this.curLine = this.iter.value, this.curLineStart + this.curLine.length > this.to && (this.curLine = this.curLine.slice(0, this.to - this.curLineStart)), this.iter.next());
			}
			nextLine() {
				this.curLineStart = this.curLineStart + this.curLine.length + 1, this.curLineStart > this.to ? this.curLine = "" : this.getLine(0);
			}
			next() {
				for (let e = this.matchPos - this.curLineStart;;) {
					this.re.lastIndex = e;
					let t = this.matchPos <= this.to && this.re.exec(this.curLine);
					if (t) {
						let n = this.curLineStart + t.index, r = n + t[0].length;
						if (this.matchPos = y(this.text, r + +(n == r)), n == this.curLineStart + this.curLine.length && this.nextLine(), (n < r || n > this.value.to) && (!this.test || this.test(n, r, t))) return this.value = {
							from: n,
							to: r,
							precise: !0,
							match: t
						}, this;
						e = this.matchPos - this.curLineStart;
					} else if (this.curLineStart + this.curLine.length < this.to) this.nextLine(), e = 0;
					else return this.done = !0, this;
				}
			}
		}, F = /*@__PURE__*/ new WeakMap(), I = class e {
			constructor(e, t) {
				this.from = e, this.text = t;
			}
			get to() {
				return this.from + this.text.length;
			}
			static get(t, n, r) {
				let i = F.get(t);
				if (!i || i.from >= r || i.to <= n) {
					let i = new e(n, t.sliceString(n, r));
					return F.set(t, i), i;
				}
				if (i.from == n && i.to == r) return i;
				let { text: a, from: o } = i;
				return o > n && (a = t.sliceString(n, o) + a, o = n), i.to < r && (a += t.sliceString(i.to, r)), F.set(t, new e(o, a)), new e(n, a.slice(n - o, r - o));
			}
		}, L = class {
			constructor(e, t, n, r, i) {
				this.text = e, this.to = i, this.done = !1, this.value = M, this.matchPos = y(e, r), this.re = new RegExp(t, N + (n?.ignoreCase ? "i" : "")), this.test = n?.test, this.flat = I.get(e, r, this.chunkEnd(r + 5e3));
			}
			chunkEnd(e) {
				return e >= this.to ? this.to : this.text.lineAt(e).to;
			}
			next() {
				for (;;) {
					let e = this.re.lastIndex = this.matchPos - this.flat.from, t = this.re.exec(this.flat.text);
					if (t && !t[0] && t.index == e && (this.re.lastIndex = e + 1, t = this.re.exec(this.flat.text)), t) {
						let e = this.flat.from + t.index, n = e + t[0].length;
						if (this.flat.to >= this.to || t.index + t[0].length <= this.flat.text.length - 10) {
							if (this.matchPos = y(this.text, n + +(e == n)), this.test && !this.test(e, n, t)) continue;
							return this.value = {
								from: e,
								to: n,
								precise: !0,
								match: t
							}, this;
						}
					}
					if (this.flat.to == this.to) return this.done = !0, this;
					this.flat = I.get(this.text, this.flat.from, this.chunkEnd(this.flat.from + this.flat.text.length * 2));
				}
			}
		}, typeof Symbol < "u" && (P.prototype[Symbol.iterator] = L.prototype[Symbol.iterator] = function() {
			return this;
		}), _e = (e) => {
			let t = ie(e, "cm-goto-line");
			if (t) {
				let e = t.dom.querySelector("input[type=text]");
				return e && e.select(), !0;
			}
			let { state: n } = e, r = String(n.doc.lineAt(e.state.selection.main.head).number), { close: i, result: a } = ne(e, {
				class: "cm-goto-line",
				label: n.phrase("Go to line"),
				input: {
					type: "text",
					name: "line",
					value: r
				},
				focus: !0,
				submitLabel: n.phrase("go")
			});
			return a.then((t) => {
				let r = t && /^([+-])?(\d+)?(:\d+)?(%)?$/.exec(t.elements.line.value);
				if (!r) {
					e.dispatch({ effects: i });
					return;
				}
				let a = n.doc.lineAt(n.selection.main.head), [, o, s, c, u] = r, d = c ? +c.slice(1) : 0, f = s ? +s : a.number;
				if (s && u) {
					let e = f / 100;
					o && (e = e * (o == "-" ? -1 : 1) + a.number / n.doc.lines), f = Math.round(n.doc.lines * e);
				} else s && o && (f = f * (o == "-" ? -1 : 1) + a.number);
				let p = n.doc.line(Math.max(1, Math.min(n.doc.lines, f))), m = l.cursor(p.from + Math.max(0, Math.min(d, p.length)));
				e.dispatch({
					effects: [i, _.scrollIntoView(m.from, { y: "center" })],
					selection: m
				});
			}), !0;
		}, ve = {
			highlightWordAroundCursor: !1,
			minSelectionLength: 1,
			maxMatches: 100,
			wholeWords: !1
		}, R = /*@__PURE__*/ i.define({ combine(e) {
			return r(e, ve, {
				highlightWordAroundCursor: (e, t) => e || t,
				minSelectionLength: Math.min,
				maxMatches: Math.min
			});
		} }), ye = /*@__PURE__*/ v.mark({ class: "cm-selectionMatch" }), be = /*@__PURE__*/ v.mark({ class: "cm-selectionMatch cm-selectionMatch-main" }), z = /*@__PURE__*/ re.fromClass(class {
			constructor(e) {
				this.decorations = this.getDeco(e);
			}
			update(e) {
				(e.selectionSet || e.docChanged || e.viewportChanged) && (this.decorations = this.getDeco(e.view));
			}
			getDeco(e) {
				let t = e.state.facet(R), { state: n } = e, r = n.selection;
				if (r.ranges.length > 1) return v.none;
				let i = r.main, a, o = null;
				if (i.empty) {
					if (!t.highlightWordAroundCursor) return v.none;
					let e = n.wordAt(i.head);
					if (!e) return v.none;
					o = n.charCategorizer(i.head), a = n.sliceDoc(e.from, e.to);
				} else {
					let e = i.to - i.from;
					if (e < t.minSelectionLength || e > 200) return v.none;
					if (t.wholeWords) {
						if (a = n.sliceDoc(i.from, i.to), o = n.charCategorizer(i.head), !(le(o, n, i.from, i.to) && ue(o, n, i.from, i.to))) return v.none;
					} else if (a = n.sliceDoc(i.from, i.to), !a) return v.none;
				}
				let s = [];
				for (let r of e.visibleRanges) {
					let e = new j(n.doc, a, r.from, r.to);
					for (; !e.next().done;) {
						let { from: r, to: a } = e.value;
						if ((!o || le(o, n, r, a)) && (i.empty && r <= i.from && a >= i.to ? s.push(be.range(r, a)) : (r >= i.to || a <= i.from) && s.push(ye.range(r, a)), s.length > t.maxMatches)) return v.none;
					}
				}
				return v.set(s);
			}
		}, { decorations: (e) => e.decorations }), xe = /*@__PURE__*/ _.baseTheme({
			".cm-selectionMatch": { backgroundColor: "#99ff7780" },
			".cm-searchMatch .cm-selectionMatch": { backgroundColor: "transparent" }
		}), Se = ({ state: e, dispatch: t }) => {
			let { selection: n } = e, r = l.create(n.ranges.map((t) => e.wordAt(t.head) || l.cursor(t.head)), n.mainIndex);
			return !r.eq(n) && (t(e.update({ selection: r })), !0);
		}, Ce = ({ state: e, dispatch: t }) => {
			let { ranges: n } = e.selection;
			if (n.some((e) => e.from === e.to)) return Se({
				state: e,
				dispatch: t
			});
			let r = e.sliceDoc(n[0].from, n[0].to);
			if (e.selection.ranges.some((t) => e.sliceDoc(t.from, t.to) != r)) return !1;
			let i = de(e, r);
			return i ? (t(e.update({
				selection: e.selection.addRange(l.range(i.from, i.to), !1),
				effects: _.scrollIntoView(i.to)
			})), !0) : !1;
		}, B = /*@__PURE__*/ i.define({ combine(e) {
			return r(e, {
				top: !1,
				caseSensitive: !1,
				literal: !1,
				regexp: !1,
				wholeWord: !1,
				createPanel: (e) => new Ne(e),
				scrollToMatch: (e) => _.scrollIntoView(e)
			});
		} }), V = class {
			constructor(e) {
				this.search = e.search, this.caseSensitive = !!e.caseSensitive, this.literal = !!e.literal, this.regexp = !!e.regexp, this.replace = e.replace || "", this.valid = !!this.search && (!this.regexp || se(this.search)), this.unquoted = this.unquote(this.search), this.wholeWord = !!e.wholeWord, this.test = e.test;
			}
			unquote(e) {
				return this.literal ? e : e.replace(/\\([nrt\\])/g, (e, t) => t == "n" ? "\n" : t == "r" ? "\r" : t == "t" ? "	" : "\\");
			}
			eq(e) {
				return this.search == e.search && this.replace == e.replace && this.caseSensitive == e.caseSensitive && this.regexp == e.regexp && this.wholeWord == e.wholeWord && this.test == e.test;
			}
			create() {
				return this.regexp ? new Te(this) : new we(this);
			}
			getCursor(e, t = 0, n) {
				let r = e.doc ? e : u.create({ doc: e });
				return n ??= r.doc.length, this.regexp ? x(this, r, t, n) : b(this, r, t, n);
			}
		}, H = class {
			constructor(e) {
				this.spec = e;
			}
		}, we = class extends H {
			constructor(e) {
				super(e);
			}
			nextMatch(e, t, n) {
				let r = b(this.spec, e, n, e.doc.length).nextOverlapping();
				if (r.done) {
					let n = Math.min(e.doc.length, t + this.spec.unquoted.length);
					r = b(this.spec, e, 0, n).nextOverlapping();
				}
				return r.done || r.value.from == t && r.value.to == n ? null : r.value;
			}
			prevMatchInRange(e, t, n) {
				for (let r = n;;) {
					let n = Math.max(t, r - 1e4 - this.spec.unquoted.length), i = b(this.spec, e, n, r), a = null;
					for (; !i.nextOverlapping().done;) a = i.value;
					if (a) return a;
					if (n == t) return null;
					r -= 1e4;
				}
			}
			prevMatch(e, t, n) {
				let r = this.prevMatchInRange(e, 0, t);
				return r ||= this.prevMatchInRange(e, Math.max(0, n - this.spec.unquoted.length), e.doc.length), r && (r.from != t || r.to != n) ? r : null;
			}
			getReplacement(e) {
				return this.spec.unquote(this.spec.replace);
			}
			matchAll(e, t) {
				let n = b(this.spec, e, 0, e.doc.length), r = [];
				for (; !n.next().done;) {
					if (r.length >= t) return null;
					r.push(n.value);
				}
				return r;
			}
			highlight(e, t, n, r) {
				let i = b(this.spec, e, Math.max(0, t - this.spec.unquoted.length), Math.min(n + this.spec.unquoted.length, e.doc.length));
				for (; !i.next().done;) r(i.value.from, i.value.to);
			}
		}, Te = class extends H {
			nextMatch(e, t, n) {
				let r = x(this.spec, e, n, e.doc.length).next();
				return r.done && (r = x(this.spec, e, 0, t).next()), r.done ? null : r.value;
			}
			prevMatchInRange(e, t, n) {
				for (let r = 1;; r++) {
					let i = Math.max(t, n - r * 1e4), a = x(this.spec, e, i, n), o = null;
					for (; !a.next().done;) o = a.value;
					if (o && (i == t || o.from > i + 10)) return o;
					if (i == t) return null;
				}
			}
			prevMatch(e, t, n) {
				return this.prevMatchInRange(e, 0, t) || this.prevMatchInRange(e, n, e.doc.length);
			}
			getReplacement(e) {
				return this.spec.unquote(this.spec.replace).replace(/\$([$&]|\d+)/g, (t, n) => {
					if (n == "&") return e.match[0];
					if (n == "$") return "$";
					for (let t = n.length; t > 0; t--) {
						let r = +n.slice(0, t);
						if (r > 0 && r < e.match.length) return e.match[r] + n.slice(t);
					}
					return t;
				});
			}
			matchAll(e, t) {
				let n = x(this.spec, e, 0, e.doc.length), r = [];
				for (; !n.next().done;) {
					if (r.length >= t) return null;
					r.push(n.value);
				}
				return r;
			}
			highlight(e, t, n, r) {
				let i = x(this.spec, e, Math.max(0, t - 250), Math.min(n + 250, e.doc.length));
				for (; !i.next().done;) r(i.value.from, i.value.to);
			}
		}, U = /*@__PURE__*/ c.define(), W = /*@__PURE__*/ c.define(), G = /*@__PURE__*/ o.define({
			create(e) {
				return new K(E(e).create(), null);
			},
			update(e, t) {
				for (let n of t.effects) n.is(U) ? e = new K(n.value.create(), e.panel) : n.is(W) && (e = new K(e.query, n.value ? T : null));
				return e;
			},
			provide: (e) => te.from(e, (e) => e.panel)
		}), K = class {
			constructor(e, t) {
				this.query = e, this.panel = t;
			}
		}, Ee = /*@__PURE__*/ v.mark({ class: "cm-searchMatch" }), De = /*@__PURE__*/ v.mark({ class: "cm-searchMatch cm-searchMatch-selected" }), Oe = /*@__PURE__*/ re.fromClass(class {
			constructor(e) {
				this.view = e, this.decorations = this.highlight(e.state.field(G));
			}
			update(e) {
				let t = e.state.field(G);
				(t != e.startState.field(G) || e.docChanged || e.selectionSet || e.viewportChanged) && (this.decorations = this.highlight(t));
			}
			highlight({ query: e, panel: t }) {
				if (!t || !e.spec.valid) return v.none;
				let { view: n } = this, r = new a();
				for (let t = 0, i = n.visibleRanges, a = i.length; t < a; t++) {
					let { from: o, to: s } = i[t];
					for (; t < a - 1 && s > i[t + 1].from - 500;) s = i[++t].to;
					e.highlight(n.state, o, s, (e, t) => {
						let i = n.state.selection.ranges.some((n) => n.from == e && n.to == t);
						r.add(e, t, i ? De : Ee);
					});
				}
				return r.finish();
			}
		}, { decorations: (e) => e.decorations }), q = /*@__PURE__*/ w((e, { query: t }) => {
			let { to: n } = e.state.selection.main, r = t.nextMatch(e.state, n, n);
			if (!r) return !1;
			let i = l.single(r.from, r.to), a = e.state.facet(B);
			return e.dispatch({
				selection: i,
				effects: [k(e, r), a.scrollToMatch(i.main, e)],
				userEvent: "select.search"
			}), D(e), !0;
		}), J = /*@__PURE__*/ w((e, { query: t }) => {
			let { state: n } = e, { from: r } = n.selection.main, i = t.prevMatch(n, r, r);
			if (!i) return !1;
			let a = l.single(i.from, i.to), o = e.state.facet(B);
			return e.dispatch({
				selection: a,
				effects: [k(e, i), o.scrollToMatch(a.main, e)],
				userEvent: "select.search"
			}), D(e), !0;
		}), ke = /*@__PURE__*/ w((e, { query: t }) => {
			let n = t.matchAll(e.state, 1e3);
			return !n || !n.length ? !1 : (e.dispatch({
				selection: l.create(n.map((e) => l.range(e.from, e.to))),
				userEvent: "select.search.matches"
			}), !0);
		}), Ae = ({ state: e, dispatch: t }) => {
			let n = e.selection;
			if (n.ranges.length > 1 || n.main.empty) return !1;
			let { from: r, to: i } = n.main, a = [], o = 0;
			for (let t = new j(e.doc, e.sliceDoc(r, i)); !t.next().done;) {
				if (a.length > 1e3) return !1;
				t.value.from == r && (o = a.length), a.push(l.range(t.value.from, t.value.to));
			}
			return t(e.update({
				selection: l.create(a, o),
				userEvent: "select.search.matches"
			})), !0;
		}, Y = /*@__PURE__*/ w((e, { query: t }) => {
			let { state: n } = e, { from: r, to: i } = n.selection.main;
			if (n.readOnly) return !1;
			let a = t.nextMatch(n, r, r);
			if (!a) return !1;
			let o = a, s = [], c, u, d = [];
			o.precise ? o.from == r && o.to == i && (u = n.toText(t.getReplacement(o)), s.push({
				from: o.from,
				to: o.to,
				insert: u
			}), o = t.nextMatch(n, o.from, o.to), d.push(_.announce.of(n.phrase("replaced match on line $", n.doc.lineAt(r).number) + "."))) : o = t.nextMatch(n, o.from, o.to);
			let f = e.state.changes(s);
			return o && (c = l.single(o.from, o.to).map(f), d.push(k(e, o)), d.push(n.facet(B).scrollToMatch(c.main, e))), e.dispatch({
				changes: f,
				selection: c,
				effects: d,
				userEvent: "input.replace"
			}), !0;
		}), je = /*@__PURE__*/ w((e, { query: t }) => {
			if (e.state.readOnly) return !1;
			let n = [];
			for (let r of t.matchAll(e.state, 1e9)) {
				let { from: e, to: i, precise: a } = r;
				a && n.push({
					from: e,
					to: i,
					insert: t.getReplacement(r)
				});
			}
			if (!n.length) return !1;
			let r = e.state.phrase("replaced $ matches", n.length) + ".";
			return e.dispatch({
				changes: n,
				effects: _.announce.of(r),
				userEvent: "input.replace.all"
			}), !0;
		}), X = (e) => {
			let t = e.state.field(G, !1);
			if (t && t.panel) {
				let n = ge(e);
				if (n && n != e.root.activeElement) {
					let r = E(e.state, t.query.spec);
					r.valid && e.dispatch({ effects: U.of(r) }), n.focus(), n.select();
				}
			} else e.dispatch({ effects: [W.of(!0), t ? U.of(E(e.state, t.query.spec)) : c.appendConfig.of(Fe)] });
			return !0;
		}, Z = (e) => {
			let t = e.state.field(G, !1);
			if (!t || !t.panel) return !1;
			let n = g(e, T);
			return n && n.dom.contains(e.root.activeElement) && e.focus(), e.dispatch({ effects: W.of(!1) }), !0;
		}, Me = [
			{
				key: "Mod-f",
				run: X,
				scope: "editor search-panel"
			},
			{
				key: "F3",
				run: q,
				shift: J,
				scope: "editor search-panel",
				preventDefault: !0
			},
			{
				key: "Mod-g",
				run: q,
				shift: J,
				scope: "editor search-panel",
				preventDefault: !0
			},
			{
				key: "Escape",
				run: Z,
				scope: "editor search-panel"
			},
			{
				key: "Mod-Shift-l",
				run: Ae
			},
			{
				key: "Mod-Alt-g",
				run: _e
			},
			{
				key: "Mod-d",
				run: Ce,
				preventDefault: !0
			}
		], Ne = class {
			constructor(e) {
				this.view = e;
				let t = this.query = e.state.field(G).query.spec;
				this.commit = this.commit.bind(this), this.searchField = h("input", {
					value: t.search,
					placeholder: O(e, "Find"),
					"aria-label": O(e, "Find"),
					class: "cm-textfield",
					name: "search",
					form: "",
					"main-field": "true",
					onchange: this.commit,
					onkeyup: this.commit
				}), this.replaceField = h("input", {
					value: t.replace,
					placeholder: O(e, "Replace"),
					"aria-label": O(e, "Replace"),
					class: "cm-textfield",
					name: "replace",
					form: "",
					onchange: this.commit,
					onkeyup: this.commit
				}), this.caseField = h("input", {
					type: "checkbox",
					name: "case",
					form: "",
					checked: t.caseSensitive,
					onchange: this.commit
				}), this.reField = h("input", {
					type: "checkbox",
					name: "re",
					form: "",
					checked: t.regexp,
					onchange: this.commit
				}), this.wordField = h("input", {
					type: "checkbox",
					name: "word",
					form: "",
					checked: t.wholeWord,
					onchange: this.commit
				});
				function n(e, t, n) {
					return h("button", {
						class: "cm-button",
						name: e,
						onclick: t,
						type: "button"
					}, n);
				}
				this.dom = h("div", {
					onkeydown: (e) => this.keydown(e),
					class: "cm-search"
				}, [
					this.searchField,
					n("next", () => q(e), [O(e, "next")]),
					n("prev", () => J(e), [O(e, "previous")]),
					n("select", () => ke(e), [O(e, "all")]),
					h("label", null, [this.caseField, O(e, "match case")]),
					h("label", null, [this.reField, O(e, "regexp")]),
					h("label", null, [this.wordField, O(e, "by word")]),
					...e.state.readOnly ? [] : [
						h("br"),
						this.replaceField,
						n("replace", () => Y(e), [O(e, "replace")]),
						n("replaceAll", () => je(e), [O(e, "replace all")])
					],
					h("button", {
						name: "close",
						onclick: () => Z(e),
						"aria-label": O(e, "close"),
						type: "button"
					}, ["×"])
				]);
			}
			commit() {
				let e = new V({
					search: this.searchField.value,
					caseSensitive: this.caseField.checked,
					regexp: this.reField.checked,
					wholeWord: this.wordField.checked,
					replace: this.replaceField.value
				});
				e.eq(this.query) || (this.query = e, this.view.dispatch({ effects: U.of(e) }));
			}
			keydown(e) {
				ae(this.view, e, "search-panel") ? e.preventDefault() : e.keyCode == 13 && e.target == this.searchField ? (e.preventDefault(), (e.shiftKey ? J : q)(this.view)) : e.keyCode == 13 && e.target == this.replaceField && (e.preventDefault(), Y(this.view));
			}
			update(e) {
				for (let t of e.transactions) for (let e of t.effects) e.is(U) && !e.value.eq(this.query) && this.setQuery(e.value);
			}
			setQuery(e) {
				this.query = e, this.searchField.value = e.search, this.replaceField.value = e.replace, this.caseField.checked = e.caseSensitive, this.reField.checked = e.regexp, this.wordField.checked = e.wholeWord;
			}
			mount() {
				this.searchField.select();
			}
			get pos() {
				return 80;
			}
			get top() {
				return this.view.state.facet(B).top;
			}
		}, Q = 30, $ = /[\s\.,:;?!]/, Pe = /*@__PURE__*/ _.baseTheme({
			".cm-panel.cm-search": {
				padding: "2px 6px 4px",
				position: "relative",
				"& [name=close]": {
					position: "absolute",
					top: "0",
					right: "4px",
					backgroundColor: "inherit",
					border: "none",
					font: "inherit",
					padding: 0,
					margin: 0
				},
				"& input, & button, & label": { margin: ".2em .6em .2em 0" },
				"& input[type=checkbox]": { marginRight: ".2em" },
				"& label": {
					fontSize: "80%",
					whiteSpace: "pre"
				}
			},
			"&light .cm-searchMatch": { backgroundColor: "#ffff0054" },
			"&dark .cm-searchMatch": { backgroundColor: "#00ffff8a" },
			"&light .cm-searchMatch-selected": { backgroundColor: "#ff6a0054" },
			"&dark .cm-searchMatch-selected": { backgroundColor: "#ff00ff8a" }
		}), Fe = [
			G,
			/*@__PURE__*/ d.low(Oe),
			Pe
		];
	})))();
}
export { Ie as n, Me as r, ce as t };
