import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { T as t, b as n, c as r, d as i, f as a, h as o, m as s, s as c, u as l, x as u } from "./codemirror-state-BxyWgW5z.js";
import { a as d, c as f, l as p, n as ee, r as m, s as te, u as ne } from "./lezer-common-j80OP3Cl.js";
import { a as h, i as re, n as ie, r as ae, t as oe } from "./lezer-highlight-DXDKkzbi.js";
import { n as se, t as ce } from "./style-mod-5P3FncmW.js";
import { S as le, a as g, i as ue, m as de, n as fe, o as pe, r as _, t as v, y as me } from "./codemirror-view-BTPHo2ee.js";
// node_modules/.pnpm/@codemirror+language@6.13.1/node_modules/@codemirror/language/dist/index.js
function he(e) {
	return r.define({ combine: e ? (t) => t.concat(e) : void 0 });
}
function ge(e, t, n) {
	let r = e.facet(P), i = y(e).topNode;
	if (!r || r.allowsNesting) for (let e = i; e; e = e.enter(t, n, ee.ExcludeBuffers | ee.EnterBracketed)) e.type.isTop && (i = e);
	return i;
}
function y(e) {
	let t = e.field(k.state, !1);
	return t ? t.tree : f.empty;
}
function _e(e, t, n) {
	return p.applyChanges(e, [{
		fromA: t,
		toA: n,
		fromB: t,
		toB: n
	}]);
}
function ve(e) {
	let t = e.facet(F);
	return t.charCodeAt(0) == 9 ? e.tabSize * t.length : t.length;
}
function ye(e, t) {
	let n = "", r = e.tabSize, i = e.facet(F)[0];
	if (i == "	") {
		for (; t >= r;) n += "	", t -= r;
		i = " ";
	}
	for (let e = 0; e < t; e++) n += i;
	return n;
}
function be(e, t) {
	e instanceof c && (e = new I(e));
	for (let n of e.state.facet(nt)) {
		let r = n(e, t);
		if (r !== void 0) return r;
	}
	let n = y(e.state);
	return n.length >= t ? xe(e, n, t) : null;
}
function xe(e, t, n) {
	let r = t.resolveStack(n), i = t.resolveInner(n, -1).resolve(n, 0).enterUnfinishedNodesBefore(n);
	if (i != r.node) {
		let e = [];
		for (let t = i; t && !(t.from < r.node.from || t.to > r.node.to || t.from == r.node.from && t.type == r.node.type); t = t.parent) e.push(t);
		for (let t = e.length - 1; t >= 0; t--) r = {
			node: e[t],
			next: r
		};
	}
	return Se(r, e, n);
}
function Se(e, t, n) {
	for (let r = e; r; r = r.next) {
		let e = we(r.node);
		if (e) return e(rt.create(t, n, r));
	}
	return 0;
}
function Ce(e) {
	return e.pos == e.options.simulateBreak && e.options.simulateDoubleBreak;
}
function we(e) {
	let t = e.type.prop(L);
	if (t) return t;
	let n = e.firstChild, r;
	if (n && (r = n.type.prop(m.closedBy))) {
		let t = e.lastChild, n = t && r.indexOf(t.name) > -1;
		return (e) => ke(e, !0, 1, void 0, n && !Ce(e) ? t.from : void 0);
	}
	return e.parent == null ? Te : null;
}
function Te() {
	return 0;
}
function Ee(e, t) {
	for (let n = t; n; n = n.parent) if (e == n) return !0;
	return !1;
}
function De(e) {
	let t = e.node, n = t.childAfter(t.from), r = t.lastChild;
	if (!n) return null;
	let i = e.options.simulateBreak, a = e.state.doc.lineAt(n.from), o = i == null || i <= a.from ? a.to : Math.min(a.to, i);
	for (let e = n.to;;) {
		let i = t.childAfter(e);
		if (!i || i == r) return null;
		if (!i.type.isSkipped) {
			if (i.from >= o) return null;
			let e = /^ */.exec(a.text.slice(n.to - a.from))[0].length;
			return {
				from: n.from,
				to: n.to + e
			};
		}
		e = i.to;
	}
}
function Oe({ closing: e, align: t = !0, units: n = 1 }) {
	return (r) => ke(r, t, n, e);
}
function ke(e, t, n, r, i) {
	let a = e.textAfter, o = a.match(/^\s*/)[0].length, s = r && a.slice(o, o + r.length) == r || i == e.pos + o, c = t ? De(e) : null;
	return c ? s ? e.column(c.from) : e.column(c.to) : e.baseIndent + (s ? 0 : e.unit * n);
}
function Ae({ except: e, units: t = 1 } = {}) {
	return (n) => {
		let r = e && e.test(n.textAfter);
		return n.baseIndent + (r ? 0 : t * n.unit);
	};
}
function je() {
	return c.transactionFilter.of((e) => {
		if (!e.docChanged || !e.isUserEvent("input.type") && !e.isUserEvent("input.complete")) return e;
		let t = e.startState.languageDataAt("indentOnInput", e.startState.selection.main.head);
		if (!t.length) return e;
		let n = e.newDoc, { head: r } = e.newSelection.main, i = n.lineAt(r);
		if (r > i.from + at) return e;
		let a = n.sliceString(i.from, r);
		if (!t.some((e) => e.test(a))) return e;
		let { state: o } = e, s = -1, c = [];
		for (let { head: e } of o.selection.ranges) {
			let t = o.doc.lineAt(e);
			if (t.from == s) continue;
			s = t.from;
			let n = be(o, t.from);
			if (n == null) continue;
			let r = /^\s*/.exec(t.text)[0], i = ye(o, n);
			r != i && c.push({
				from: t.from,
				to: t.from + r.length,
				insert: i
			});
		}
		return c.length ? [e, {
			changes: c,
			sequential: !0
		}] : e;
	});
}
function Me(e) {
	let t = e.firstChild, n = e.lastChild;
	return t && t.to < n.from ? {
		from: t.to,
		to: n.type.isError ? e.to : n.from
	} : null;
}
function Ne(e, t, n) {
	let r = y(e);
	if (r.length < n) return null;
	let i = r.resolveStack(n, 1), a = null;
	for (let o = i; o; o = o.next) {
		let i = o.node;
		if (i.to <= n || i.from > n) continue;
		if (a && i.from < t) break;
		let s = i.type.prop(R);
		if (s && (i.to < r.length - 50 || r.length == e.doc.length || !Pe(i))) {
			let r = s(i, e);
			r && r.from <= n && r.from >= t && r.to > n && (a = r);
		}
	}
	return a;
}
function Pe(e) {
	let t = e.lastChild;
	return t && t.to == e.to && t.type.isError;
}
function b(e, t, n) {
	for (let r of e.facet(ot)) {
		let i = r(e, t, n);
		if (i) return i;
	}
	return Ne(e, t, n);
}
function Fe(e, t) {
	let n = t.mapPos(e.from, 1), r = t.mapPos(e.to, -1);
	return n >= r ? void 0 : {
		from: n,
		to: r
	};
}
function Ie(e) {
	let t = [];
	for (let { head: n } of e.state.selection.ranges) t.some((e) => e.from <= n && e.to >= n) || t.push(e.lineBlockAt(n));
	return t;
}
function Le(e, t, n = t) {
	let r = !1;
	return e.between(t, n, (e, i) => {
		e < n && i > t && (r = !0);
	}), r ? e.update({
		filterFrom: t,
		filterTo: n,
		filter: (e, r) => e >= n || r <= t
	}) : e;
}
function x(e, t, n) {
	var r;
	let i = null;
	return (r = e.field(V, !1)) == null || r.between(t, n, (e, t) => {
		(!i || i.from > e) && (i = {
			from: e,
			to: t
		});
	}), i;
}
function Re(e, t, n) {
	let r = !1;
	return e.between(t, t, (e, i) => {
		e == t && i == n && (r = !0);
	}), r;
}
function ze(e, t) {
	return e.field(V, !1) ? t : t.concat(s.appendConfig.of(Ve()));
}
function Be(e, t, n = !0) {
	let r = e.state.doc.lineAt(t.from).number, i = e.state.doc.lineAt(t.to).number;
	return _.announce.of(`${e.state.phrase(n ? "Folded lines" : "Unfolded lines")} ${r} ${e.state.phrase("to")} ${i}.`);
}
function Ve(e) {
	let t = [V, ht];
	return e && t.push(H.of(e)), t;
}
function He(e, t) {
	let { state: n } = e, r = n.facet(H), i = (t) => {
		let n = e.lineBlockAt(e.posAtDOM(t.target)), r = x(e.state, n.from, n.to);
		r && e.dispatch({ effects: B.of(r) }), t.preventDefault();
	};
	if (r.placeholderDOM) return r.placeholderDOM(e, i, t);
	let a = document.createElement("span");
	return a.textContent = r.placeholderText, a.setAttribute("aria-label", n.phrase("folded code")), a.title = n.phrase("unfold"), a.className = "cm-foldPlaceholder", a.onclick = i, a;
}
function Ue(e = {}) {
	let t = {
		...mt,
		...e
	}, n = new W(t, !0), r = new W(t, !1), o = g.fromClass(class {
		constructor(e) {
			this.from = e.viewport.from, this.markers = this.buildMarkers(e);
		}
		update(e) {
			(e.docChanged || e.viewportChanged || e.startState.facet(P) != e.state.facet(P) || e.startState.field(V, !1) != e.state.field(V, !1) || y(e.startState) != y(e.state) || t.foldingChanged(e)) && (this.markers = this.buildMarkers(e.view));
		}
		buildMarkers(e) {
			let t = new a();
			for (let i of e.viewportLineBlocks) {
				let a = x(e.state, i.from, i.to) ? r : b(e.state, i.from, i.to) ? n : null;
				a && t.add(i.from, i.from, a);
			}
			return t.finish();
		}
	}), { domEventHandlers: s } = t;
	return [
		o,
		de({
			class: "cm-foldGutter",
			markers(e) {
				return e.plugin(o)?.markers || i.empty;
			},
			initialSpacer() {
				return new W(t, !1);
			},
			domEventHandlers: {
				...s,
				click: (e, t, n) => {
					if (s.click && s.click(e, t, n)) return !0;
					let r = x(e.state, t.from, t.to);
					if (r) return e.dispatch({ effects: B.of(r) }), !0;
					let i = b(e.state, t.from, t.to);
					return i ? (e.dispatch({ effects: z.of(i) }), !0) : !1;
				}
			}
		}),
		Ve()
	];
}
function S(e) {
	let t = e.facet(K);
	return t.length ? t : e.facet(q);
}
function We(e, t) {
	let n = [_t], r;
	return e instanceof G && (e.module && n.push(_.styleModule.of(e.module)), r = e.themeType), t?.fallback ? n.push(q.of(e)) : r ? n.push(K.computeN([_.darkTheme], (t) => t.facet(_.darkTheme) == (r == "dark") ? [e] : [])) : n.push(K.of(e)), n;
}
function Ge(e) {
	let t = [], n = e.matched ? bt : xt;
	return t.push(n.range(e.start.from, e.start.to)), e.end && t.push(n.range(e.end.from, e.end.to)), t;
}
function Ke(e) {
	let t = [], n = e.facet(X);
	for (let r of e.selection.ranges) {
		if (!r.empty) continue;
		let i = T(e, r.head, -1, n) || r.head > 0 && T(e, r.head - 1, 1, n) || n.afterCursor && (T(e, r.head, 1, n) || r.head < e.doc.length && T(e, r.head + 1, -1, n));
		i && (t = t.concat(n.renderMatch(i, e)));
	}
	return v.set(t, !0);
}
function qe(e = {}) {
	return [X.of(e), St];
}
function C(e, t, n) {
	let r = e.prop(t < 0 ? m.openedBy : m.closedBy);
	if (r) return r;
	if (e.name.length == 1) {
		let r = n.indexOf(e.name);
		if (r > -1 && r % 2 == +(t < 0)) return [n[r + t]];
	}
	return null;
}
function w(e) {
	let t = e.type.prop(Z);
	return t ? t(e.node) : e;
}
function T(e, t, n, r = {}) {
	let i = r.maxScanDistance || J, a = r.brackets || Y, o = y(e), s = o.resolveInner(t, n);
	for (let r = s; r; r = r.parent) {
		let i = C(r.type, n, a);
		if (i && r.from < r.to) {
			let o = w(r);
			if (o && (n > 0 ? t >= o.from && t < o.to : t > o.from && t <= o.to)) return Je(e, t, n, r, o, i, a);
		}
	}
	return Ye(e, t, n, o, s.type, i, a);
}
function Je(e, t, n, r, i, a, o) {
	let s = r.parent, c = {
		from: i.from,
		to: i.to
	}, l = 0, u = s?.cursor();
	if (u && (n < 0 ? u.childBefore(r.from) : u.childAfter(r.to))) do
		if (n < 0 ? u.to <= r.from : u.from >= r.to) {
			if (l == 0 && a.indexOf(u.type.name) > -1 && u.from < u.to) {
				let e = w(u);
				return {
					start: c,
					end: e ? {
						from: e.from,
						to: e.to
					} : void 0,
					matched: !0
				};
			}
			if (C(u.type, n, o)) l++;
			else if (C(u.type, -n, o)) {
				if (l == 0) {
					let e = w(u);
					return {
						start: c,
						end: e && e.from < e.to ? {
							from: e.from,
							to: e.to
						} : void 0,
						matched: !1
					};
				}
				l--;
			}
		}
	while (n < 0 ? u.prevSibling() : u.nextSibling());
	return {
		start: c,
		matched: !1
	};
}
function Ye(e, t, n, r, i, a, o) {
	if (n < 0 ? !t : t == e.doc.length) return null;
	let s = n < 0 ? e.sliceDoc(t - 1, t) : e.sliceDoc(t, t + 1), c = o.indexOf(s);
	if (c < 0 || c % 2 == 0 != n > 0) return null;
	let l = {
		from: n < 0 ? t - 1 : t,
		to: n > 0 ? t + 1 : t
	}, u = e.doc.iterRange(t, n > 0 ? e.doc.length : 0), d = 0;
	for (let e = 0; !u.next().done && e <= a;) {
		let a = u.value;
		n < 0 && (e += a.length);
		let s = t + e * n;
		for (let e = n > 0 ? 0 : a.length - 1, t = n > 0 ? a.length : -1; e != t; e += n) {
			let t = o.indexOf(a[e]);
			if (!(t < 0 || r.resolveInner(s + e, 1).type != i)) {
				if (t % 2 == 0 == n > 0) d++;
				else if (d == 1) return {
					start: l,
					end: {
						from: s + e,
						to: s + e + 1
					},
					matched: t >> 1 == c >> 1
				};
				else d--;
			}
		}
		n > 0 && (e += a.length);
	}
	return u.done ? {
		start: l,
		matched: !1
	} : null;
}
function E(e, t) {
	wt.indexOf(e) > -1 || (wt.push(e), console.warn(t));
}
function Xe(e, t) {
	let n = [];
	for (let r of t.split(" ")) {
		let t = [];
		for (let n of r.split(".")) {
			let r = e[n] || h[n];
			r ? typeof r == "function" ? t.length ? t = t.map(r) : E(n, `Modifier ${n} used at start of tag`) : t.length ? E(n, `Tag ${n} used as modifier`) : t = Array.isArray(r) ? r : [r] : E(n, `Unknown highlighting tag ${n}`);
		}
		for (let e of t) n.push(e);
	}
	if (!n.length) return 0;
	let r = t.replace(/ /g, "_"), i = r + " " + n.map((e) => e.id), a = $[i];
	if (a) return a.id;
	let o = $[i] = d.define({
		id: Q.length,
		name: r,
		props: [ae({ [r]: n })]
	});
	return Q.push(o), o.id;
}
var D, O, k, Ze, Qe, A, $e, j, M, N, et, P, tt, nt, F, I, L, rt, it, at, ot, R, z, B, V, st, ct, lt, ut, dt, ft, H, U, pt, mt, W, ht, G, K, q, gt, _t, vt, yt, J, Y, X, bt, xt, St, Z, Ct, Q, wt, $, Tt;
function Et() {
	return (Et = e((() => {
		ne(), t(), me(), ie(), se(), D = /*@__PURE__*/ new m(), O = /*@__PURE__*/ new m(), k = class {
			constructor(e, t, n = [], r = "") {
				this.data = e, this.name = r, c.prototype.hasOwnProperty("tree") || Object.defineProperty(c.prototype, "tree", { get() {
					return y(this);
				} }), this.parser = t, this.extension = [P.of(this), c.languageData.of((e, t, n) => {
					let r = ge(e, t, n), i = r.type.prop(D);
					if (!i) return [];
					let a = e.facet(i), o = r.type.prop(O);
					if (o) {
						let i = r.resolve(t - r.from, n);
						for (let t of o) if (t.test(i, e)) {
							let n = e.facet(t.facet);
							return t.type == "replace" ? n : n.concat(a);
						}
					}
					return a;
				})].concat(n);
			}
			isActiveAt(e, t, n = -1) {
				return ge(e, t, n).type.prop(D) == this.data;
			}
			findRegions(e) {
				let t = e.facet(P);
				if (t?.data == this.data) return [{
					from: 0,
					to: e.doc.length
				}];
				if (!t || !t.allowsNesting) return [];
				let n = [], r = (e, t) => {
					if (e.prop(D) == this.data) {
						n.push({
							from: t,
							to: t + e.length
						});
						return;
					}
					let i = e.prop(m.mounted);
					if (i) {
						if (i.tree.prop(D) == this.data) {
							if (i.overlay) for (let e of i.overlay) n.push({
								from: e.from + t,
								to: e.to + t
							});
							else n.push({
								from: t,
								to: t + e.length
							});
							return;
						}
						if (i.overlay) {
							let e = n.length;
							if (r(i.tree, i.overlay[0].from + t), n.length > e) return;
						}
					}
					for (let n = 0; n < e.children.length; n++) {
						let i = e.children[n];
						i instanceof f && r(i, e.positions[n] + t);
					}
				};
				return r(y(e), 0), n;
			}
			get allowsNesting() {
				return !0;
			}
		}, k.setState = /*@__PURE__*/ s.define(), Ze = class e extends k {
			constructor(e, t, n) {
				super(e, t, [], n), this.parser = t;
			}
			static define(t) {
				let n = he(t.languageData);
				return new e(n, t.parser.configure({ props: [D.add((e) => e.isTop ? n : void 0)] }), t.name);
			}
			configure(t, n) {
				return new e(this.data, this.parser.configure(t), n || this.name);
			}
			get allowsNesting() {
				return this.parser.hasWrappers();
			}
		}, Qe = class {
			constructor(e) {
				this.doc = e, this.cursorPos = 0, this.string = "", this.cursor = e.iter();
			}
			get length() {
				return this.doc.length;
			}
			syncTo(e) {
				return this.string = this.cursor.next(e - this.cursorPos).value, this.cursorPos = e + this.string.length, this.cursorPos - this.string.length;
			}
			chunk(e) {
				return this.syncTo(e), this.string;
			}
			get lineChunks() {
				return !0;
			}
			read(e, t) {
				let n = this.cursorPos - this.string.length;
				return e < n || t >= this.cursorPos ? this.doc.sliceString(e, t) : this.string.slice(e - n, t - n);
			}
		}, A = null, $e = class e {
			constructor(e, t, n = [], r, i, a, o, s) {
				this.parser = e, this.state = t, this.fragments = n, this.tree = r, this.treeLen = i, this.viewport = a, this.skipped = o, this.scheduleOn = s, this.parse = null, this.tempSkipped = [];
			}
			static create(t, n, r) {
				return new e(t, n, [], f.empty, 0, r, [], null);
			}
			startParse() {
				return this.parser.startParse(new Qe(this.state.doc), this.fragments);
			}
			work(e, t) {
				return t != null && t >= this.state.doc.length && (t = void 0), this.tree != f.empty && this.isDone(t ?? this.state.doc.length) ? (this.takeTree(), !0) : this.withContext(() => {
					if (typeof e == "number") {
						let t = Date.now() + e;
						e = () => Date.now() > t;
					}
					for (this.parse ||= this.startParse(), t != null && (this.parse.stoppedAt == null || this.parse.stoppedAt > t) && t < this.state.doc.length && this.parse.stopAt(t);;) {
						let n = this.parse.advance();
						if (n) {
							if (this.fragments = this.withoutTempSkipped(p.addTree(n, this.fragments, this.parse.stoppedAt != null)), this.treeLen = this.parse.stoppedAt ?? this.state.doc.length, this.tree = n, this.parse = null, this.treeLen < (t ?? this.state.doc.length)) this.parse = this.startParse();
							else return !0;
						}
						if (e()) return !1;
					}
				});
			}
			takeTree() {
				let e, t;
				this.parse && (e = this.parse.parsedPos) >= this.treeLen && ((this.parse.stoppedAt == null || this.parse.stoppedAt > e) && this.parse.stopAt(e), this.withContext(() => {
					for (; !(t = this.parse.advance()););
				}), this.treeLen = e, this.tree = t, this.fragments = this.withoutTempSkipped(p.addTree(this.tree, this.fragments, !0)), this.parse = null);
			}
			withContext(e) {
				let t = A;
				A = this;
				try {
					return e();
				} finally {
					A = t;
				}
			}
			withoutTempSkipped(e) {
				for (let t; t = this.tempSkipped.pop();) e = _e(e, t.from, t.to);
				return e;
			}
			changes(t, n) {
				let { fragments: r, tree: i, treeLen: a, viewport: o, skipped: s } = this;
				if (this.takeTree(), !t.empty) {
					let e = [];
					if (t.iterChangedRanges((t, n, r, i) => e.push({
						fromA: t,
						toA: n,
						fromB: r,
						toB: i
					})), r = p.applyChanges(r, e), i = f.empty, a = 0, o = {
						from: t.mapPos(o.from, -1),
						to: t.mapPos(o.to, 1)
					}, this.skipped.length) {
						s = [];
						for (let e of this.skipped) {
							let n = t.mapPos(e.from, 1), r = t.mapPos(e.to, -1);
							n < r && s.push({
								from: n,
								to: r
							});
						}
					}
				}
				return new e(this.parser, n, r, i, a, o, s, this.scheduleOn);
			}
			updateViewport(e) {
				if (this.viewport.from == e.from && this.viewport.to == e.to) return !1;
				this.viewport = e;
				let t = this.skipped.length;
				for (let t = 0; t < this.skipped.length; t++) {
					let { from: n, to: r } = this.skipped[t];
					n < e.to && r > e.from && (this.fragments = _e(this.fragments, n, r), this.skipped.splice(t--, 1));
				}
				return this.skipped.length >= t ? !1 : (this.reset(), !0);
			}
			reset() {
				this.parse &&= (this.takeTree(), null);
			}
			skipUntilInView(e, t) {
				this.skipped.push({
					from: e,
					to: t
				});
			}
			static getSkippingParser(e) {
				return new class extends te {
					createParse(t, n, r) {
						let i = r[0].from, a = r[r.length - 1].to;
						return {
							parsedPos: i,
							advance() {
								let t = A;
								if (t) {
									for (let e of r) t.tempSkipped.push(e);
									e && (t.scheduleOn = t.scheduleOn ? Promise.all([t.scheduleOn, e]) : e);
								}
								return this.parsedPos = a, new f(d.none, [], [], a - i);
							},
							stoppedAt: null,
							stopAt() {}
						};
					}
				}();
			}
			isDone(e) {
				e = Math.min(e, this.state.doc.length);
				let t = this.fragments;
				return this.treeLen >= e && t.length && t[0].from == 0 && t[0].to >= e;
			}
			static get() {
				return A;
			}
		}, j = class e {
			constructor(e) {
				this.context = e, this.tree = e.tree;
			}
			apply(t) {
				if (!t.docChanged && this.tree == this.context.tree) return this;
				let n = this.context.changes(t.changes, t.state), r = this.context.treeLen == t.startState.doc.length ? void 0 : Math.max(t.changes.mapPos(this.context.treeLen), n.viewport.to);
				return n.work(20, r) || n.takeTree(), new e(n);
			}
			static init(t) {
				let n = Math.min(3e3, t.doc.length), r = $e.create(t.facet(P).parser, t, {
					from: 0,
					to: n
				});
				return r.work(20, n) || r.takeTree(), new e(r);
			}
		}, k.state = /*@__PURE__*/ o.define({
			create: j.init,
			update(e, t) {
				for (let e of t.effects) if (e.is(k.setState)) return e.value;
				return t.startState.facet(P) == t.state.facet(P) ? e.apply(t) : j.init(t.state);
			}
		}), M = (e) => {
			let t = setTimeout(() => e(), 500);
			return () => clearTimeout(t);
		}, typeof requestIdleCallback < "u" && (M = (e) => {
			let t = -1, n = setTimeout(() => {
				t = requestIdleCallback(e, { timeout: 400 });
			}, 100);
			return () => t < 0 ? clearTimeout(n) : cancelIdleCallback(t);
		}), N = typeof navigator < "u" && navigator.scheduling?.isInputPending ? () => navigator.scheduling.isInputPending() : null, et = /*@__PURE__*/ g.fromClass(class {
			constructor(e) {
				this.view = e, this.working = null, this.workScheduled = 0, this.chunkEnd = -1, this.chunkBudget = -1, this.work = this.work.bind(this), this.scheduleWork();
			}
			update(e) {
				let t = this.view.state.field(k.state).context;
				(t.updateViewport(e.view.viewport) || this.view.viewport.to > t.treeLen) && this.scheduleWork(), (e.docChanged || e.selectionSet) && (this.view.hasFocus && (this.chunkBudget += 50), this.scheduleWork()), this.checkAsyncSchedule(t);
			}
			scheduleWork() {
				if (this.working) return;
				let { state: e } = this.view, t = e.field(k.state);
				t.tree == t.context.tree && t.context.isDone(e.doc.length) || (this.working = M(this.work));
			}
			work(e) {
				this.working = null;
				let t = Date.now();
				if (this.chunkEnd < t && (this.chunkEnd < 0 || this.view.hasFocus) && (this.chunkEnd = t + 3e4, this.chunkBudget = 3e3), this.chunkBudget <= 0) return;
				let { state: n, viewport: { to: r } } = this.view, i = n.field(k.state);
				if (i.tree == i.context.tree && i.context.isDone(r + 1e5)) return;
				let a = Date.now() + Math.min(this.chunkBudget, 100, e && !N ? Math.max(25, e.timeRemaining() - 5) : 1e9), o = i.context.treeLen < r && n.doc.length > r + 1e3, s = i.context.work(() => N && N() || Date.now() > a, r + (o ? 0 : 1e5));
				this.chunkBudget -= Date.now() - t, (s || this.chunkBudget <= 0) && (i.context.takeTree(), this.view.dispatch({ effects: k.setState.of(new j(i.context)) })), this.chunkBudget > 0 && (!s || o) && this.scheduleWork(), this.checkAsyncSchedule(i.context);
			}
			checkAsyncSchedule(e) {
				e.scheduleOn &&= (this.workScheduled++, e.scheduleOn.then(() => this.scheduleWork()).catch((e) => le(this.view.state, e)).then(() => this.workScheduled--), null);
			}
			destroy() {
				this.working && this.working();
			}
			isWorking() {
				return !!(this.working || this.workScheduled > 0);
			}
		}, { eventHandlers: { focus() {
			this.scheduleWork();
		} } }), P = /*@__PURE__*/ r.define({
			combine(e) {
				return e.length ? e[0] : null;
			},
			enables: (e) => [
				k.state,
				et,
				_.contentAttributes.compute([e], (t) => {
					let n = t.facet(e);
					return n && n.name ? { "data-language": n.name } : {};
				})
			]
		}), tt = class {
			constructor(e, t = []) {
				this.language = e, this.support = t, this.extension = [e, t];
			}
		}, nt = /*@__PURE__*/ r.define(), F = /*@__PURE__*/ r.define({ combine: (e) => {
			if (!e.length) return "  ";
			let t = e[0];
			if (!t || /\S/.test(t) || Array.from(t).some((e) => e != t[0])) throw Error("Invalid indent unit: " + JSON.stringify(e[0]));
			return t;
		} }), I = class {
			constructor(e, t = {}) {
				this.state = e, this.options = t, this.unit = ve(e);
			}
			lineAt(e, t = 1) {
				let n = this.state.doc.lineAt(e), { simulateBreak: r, simulateDoubleBreak: i } = this.options;
				return r != null && r >= n.from && r <= n.to ? i && r == e ? {
					text: "",
					from: e
				} : (t < 0 ? r < e : r <= e) ? {
					text: n.text.slice(r - n.from),
					from: r
				} : {
					text: n.text.slice(0, r - n.from),
					from: n.from
				} : n;
			}
			textAfterPos(e, t = 1) {
				if (this.options.simulateDoubleBreak && e == this.options.simulateBreak) return "";
				let { text: n, from: r } = this.lineAt(e, t);
				return n.slice(e - r, Math.min(n.length, e + 100 - r));
			}
			column(e, t = 1) {
				let { text: n, from: r } = this.lineAt(e, t), i = this.countColumn(n, e - r), a = this.options.overrideIndentation ? this.options.overrideIndentation(r) : -1;
				return a > -1 && (i += a - this.countColumn(n, n.search(/\S|$/))), i;
			}
			countColumn(e, t = e.length) {
				return u(e, this.state.tabSize, t);
			}
			lineIndent(e, t = 1) {
				let { text: n, from: r } = this.lineAt(e, t), i = this.options.overrideIndentation;
				if (i) {
					let e = i(r);
					if (e > -1) return e;
				}
				return this.countColumn(n, n.search(/\S|$/));
			}
			get simulatedBreak() {
				return this.options.simulateBreak || null;
			}
		}, L = /*@__PURE__*/ new m(), rt = class e extends I {
			constructor(e, t, n) {
				super(e.state, e.options), this.base = e, this.pos = t, this.context = n;
			}
			get node() {
				return this.context.node;
			}
			static create(t, n, r) {
				return new e(t, n, r);
			}
			get textAfter() {
				return this.textAfterPos(this.pos);
			}
			get baseIndent() {
				return this.baseIndentFor(this.node);
			}
			baseIndentFor(e) {
				let t = this.state.doc.lineAt(e.from);
				for (;;) {
					let n = e.resolve(t.from);
					for (; n.parent && n.parent.from == n.from;) n = n.parent;
					if (Ee(n, e)) break;
					t = this.state.doc.lineAt(n.from);
				}
				return this.lineIndent(t.from);
			}
			continue() {
				return Se(this.context.next, this.base, this.pos);
			}
		}, it = (e) => e.baseIndent, at = 200, ot = /*@__PURE__*/ r.define(), R = /*@__PURE__*/ new m(), z = /*@__PURE__*/ s.define({ map: Fe }), B = /*@__PURE__*/ s.define({ map: Fe }), V = /*@__PURE__*/ o.define({
			create() {
				return v.none;
			},
			update(e, t) {
				t.isUserEvent("delete") && t.changes.iterChangedRanges((t, n) => e = Le(e, t, n)), e = e.map(t.changes);
				let n = [];
				for (let r of t.effects) r.is(z) && !Re(e, r.value.from, r.value.to) ? n.push(r.value) : r.is(B) && (e = e.update({
					filter: (e, t) => r.value.from != e || r.value.to != t,
					filterFrom: r.value.from,
					filterTo: r.value.to
				}));
				if (n.length) {
					let { preparePlaceholder: r } = t.state.facet(H), i = n.map((e) => (r ? v.replace({ widget: new pt(r(t.state, e)) }) : U).range(e.from, e.to));
					e = e.update({ add: i });
				}
				return t.selection && (e = Le(e, t.selection.main.head)), e;
			},
			provide: (e) => _.decorations.from(e),
			toJSON(e, t) {
				let n = [];
				return e.between(0, t.doc.length, (e, t) => {
					n.push(e, t);
				}), n;
			},
			fromJSON(e) {
				if (!Array.isArray(e) || e.length % 2) throw RangeError("Invalid JSON for fold state");
				let t = [];
				for (let n = 0; n < e.length;) {
					let r = e[n++], i = e[n++];
					if (typeof r != "number" || typeof i != "number") throw RangeError("Invalid JSON for fold state");
					t.push(U.range(r, i));
				}
				return v.set(t, !0);
			}
		}), st = (e) => {
			for (let t of Ie(e)) {
				let n = b(e.state, t.from, t.to);
				if (n) return e.dispatch({ effects: ze(e.state, [z.of(n), Be(e, n)]) }), !0;
			}
			return !1;
		}, ct = (e) => {
			if (!e.state.field(V, !1)) return !1;
			let t = [];
			for (let n of Ie(e)) {
				let r = x(e.state, n.from, n.to);
				r && t.push(B.of(r), Be(e, r, !1));
			}
			return t.length && e.dispatch({ effects: t }), t.length > 0;
		}, lt = (e) => {
			let { state: t } = e, n = [];
			for (let r = 0; r < t.doc.length;) {
				let i = e.lineBlockAt(r), a = b(t, i.from, i.to);
				a && n.push(z.of(a)), r = (a ? e.lineBlockAt(a.to) : i).to + 1;
			}
			return n.length && e.dispatch({ effects: ze(e.state, n) }), !!n.length;
		}, ut = (e) => {
			let t = e.state.field(V, !1);
			if (!t || !t.size) return !1;
			let n = [];
			return t.between(0, e.state.doc.length, (e, t) => {
				n.push(B.of({
					from: e,
					to: t
				}));
			}), e.dispatch({ effects: n }), !0;
		}, dt = [
			{
				key: "Ctrl-Shift-[",
				mac: "Cmd-Alt-[",
				run: st
			},
			{
				key: "Ctrl-Shift-]",
				mac: "Cmd-Alt-]",
				run: ct
			},
			{
				key: "Ctrl-Alt-[",
				run: lt
			},
			{
				key: "Ctrl-Alt-]",
				run: ut
			}
		], ft = {
			placeholderDOM: null,
			preparePlaceholder: null,
			placeholderText: "…"
		}, H = /*@__PURE__*/ r.define({ combine(e) {
			return n(e, ft);
		} }), U = /*@__PURE__*/ v.replace({ widget: /*@__PURE__*/ new class extends pe {
			toDOM(e) {
				return He(e, null);
			}
		}() }), pt = class extends pe {
			constructor(e) {
				super(), this.value = e;
			}
			eq(e) {
				return this.value == e.value;
			}
			toDOM(e) {
				return He(e, this.value);
			}
		}, mt = {
			openText: "⌄",
			closedText: "›",
			markerDOM: null,
			domEventHandlers: {},
			foldingChanged: () => !1
		}, W = class extends ue {
			constructor(e, t) {
				super(), this.config = e, this.open = t;
			}
			eq(e) {
				return this.config == e.config && this.open == e.open;
			}
			toDOM(e) {
				if (this.config.markerDOM) return this.config.markerDOM(this.open);
				let t = document.createElement("span");
				return t.textContent = this.open ? this.config.openText : this.config.closedText, t.title = e.state.phrase(this.open ? "Fold line" : "Unfold line"), t;
			}
		}, ht = /*@__PURE__*/ _.baseTheme({
			".cm-foldPlaceholder": {
				backgroundColor: "#eee",
				border: "1px solid #ddd",
				color: "#888",
				borderRadius: ".2em",
				margin: "0 1px",
				padding: "0 1px",
				cursor: "pointer"
			},
			".cm-foldGutter span": {
				padding: "0 1px",
				cursor: "pointer"
			}
		}), G = class e {
			constructor(e, t) {
				this.specs = e;
				let n;
				function r(e) {
					let t = ce.newName();
					return (n ||= Object.create(null))["." + t] = e, t;
				}
				let i = typeof t.all == "string" ? t.all : t.all ? r(t.all) : void 0, a = t.scope;
				this.scope = a instanceof k ? (e) => e.prop(D) == a.data : a ? (e) => e == a : void 0, this.style = re(e.map((e) => ({
					tag: e.tag,
					class: e.class || r(Object.assign({}, e, { tag: null }))
				})), { all: i }).style, this.module = n ? new ce(n) : null, this.themeType = t.themeType;
			}
			static define(t, n) {
				return new e(t, n || {});
			}
		}, K = /*@__PURE__*/ r.define(), q = /*@__PURE__*/ r.define({ combine(e) {
			return e.length ? [e[0]] : null;
		} }), gt = class {
			constructor(e) {
				this.markCache = Object.create(null), this.tree = y(e.state), this.decorations = this.buildDeco(e, S(e.state)), this.decoratedTo = e.viewport.to;
			}
			update(e) {
				let t = y(e.state), n = S(e.state), r = n != S(e.startState), { viewport: i } = e.view, a = e.changes.mapPos(this.decoratedTo, 1);
				t.length < i.to && !r && t.type == this.tree.type && a >= i.to ? (this.decorations = this.decorations.map(e.changes), this.decoratedTo = a) : (t != this.tree || e.viewportChanged || r) && (this.tree = t, this.decorations = this.buildDeco(e.view, n), this.decoratedTo = i.to);
			}
			buildDeco(e, t) {
				if (!t || !this.tree.length) return v.none;
				let n = new a();
				for (let { from: r, to: i } of e.visibleRanges) oe(this.tree, t, (e, t, r) => {
					n.add(e, t, this.markCache[r] || (this.markCache[r] = v.mark({ class: r })));
				}, r, i);
				return n.finish();
			}
		}, _t = /*@__PURE__*/ l.high(/*@__PURE__*/ g.fromClass(gt, { decorations: (e) => e.decorations })), vt = /*@__PURE__*/ G.define([
			{
				tag: h.meta,
				color: "#404740"
			},
			{
				tag: h.link,
				textDecoration: "underline"
			},
			{
				tag: h.heading,
				textDecoration: "underline",
				fontWeight: "bold"
			},
			{
				tag: h.emphasis,
				fontStyle: "italic"
			},
			{
				tag: h.strong,
				fontWeight: "bold"
			},
			{
				tag: h.strikethrough,
				textDecoration: "line-through"
			},
			{
				tag: h.keyword,
				color: "#708"
			},
			{
				tag: [
					h.atom,
					h.bool,
					h.url,
					h.contentSeparator,
					h.labelName
				],
				color: "#219"
			},
			{
				tag: [h.literal, h.inserted],
				color: "#164"
			},
			{
				tag: [h.string, h.deleted],
				color: "#a11"
			},
			{
				tag: [
					h.regexp,
					h.escape,
					/*@__PURE__*/ h.special(h.string)
				],
				color: "#e40"
			},
			{
				tag: /*@__PURE__*/ h.definition(h.variableName),
				color: "#00f"
			},
			{
				tag: /*@__PURE__*/ h.local(h.variableName),
				color: "#30a"
			},
			{
				tag: [h.typeName, h.namespace],
				color: "#085"
			},
			{
				tag: h.className,
				color: "#167"
			},
			{
				tag: [/*@__PURE__*/ h.special(h.variableName), h.macroName],
				color: "#256"
			},
			{
				tag: /*@__PURE__*/ h.definition(h.propertyName),
				color: "#00c"
			},
			{
				tag: h.comment,
				color: "#940"
			},
			{
				tag: h.invalid,
				color: "#f00"
			}
		]), yt = /*@__PURE__*/ _.baseTheme({
			"&.cm-focused .cm-matchingBracket": { backgroundColor: "#328c8252" },
			"&.cm-focused .cm-nonmatchingBracket": { backgroundColor: "#bb555544" }
		}), J = 1e4, Y = "()[]{}", X = /*@__PURE__*/ r.define({ combine(e) {
			return n(e, {
				afterCursor: !0,
				brackets: Y,
				maxScanDistance: J,
				renderMatch: Ge
			});
		} }), bt = /*@__PURE__*/ v.mark({ class: "cm-matchingBracket" }), xt = /*@__PURE__*/ v.mark({ class: "cm-nonmatchingBracket" }), St = [/* @__PURE__ */ g.fromClass(class {
			constructor(e) {
				this.paused = !1, this.decorations = Ke(e.state);
			}
			update(e) {
				(e.docChanged || e.selectionSet || this.paused) && (e.view.composing ? (this.decorations = this.decorations.map(e.changes), this.paused = !0) : (this.decorations = Ke(e.state), this.paused = !1));
			}
		}, { decorations: (e) => e.decorations }), yt], Z = /*@__PURE__*/ new m(), Ct = /*@__PURE__*/ Object.create(null), Q = [d.none], wt = [], $ = /*@__PURE__*/ Object.create(null), Tt = /*@__PURE__*/ Object.create(null);
		for (let [e, t] of [
			["variable", "variableName"],
			["variable-2", "variableName.special"],
			["string-2", "string.special"],
			["def", "variableName.definition"],
			["tag", "tagName"],
			["attribute", "attributeName"],
			["type", "typeName"],
			["builtin", "variableName.standard"],
			["qualifier", "modifier"],
			["error", "invalid"],
			["header", "heading"],
			["property", "propertyName"]
		]) Tt[e] = /*@__PURE__*/ Xe(Ct, t);
		fe.RTL, fe.LTR;
	})))();
}
export { T as C, y as E, Et as S, We as T, be as _, qe as a, ye as b, vt as c, it as d, Ue as f, ve as g, R as h, tt as i, he as l, dt as m, I as n, Z as o, Me as p, Ze as r, Ae as s, G as t, Oe as u, L as v, O as w, F as x, je as y };
