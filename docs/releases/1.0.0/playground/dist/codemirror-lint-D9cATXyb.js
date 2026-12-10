import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { T as t, b as n, c as r, f as i, h as a, m as o } from "./codemirror-state-BxyWgW5z.js";
import { n as s, t as c } from "./crelt-DW0QSryH.js";
import { E as l, f as u, o as d, r as f, s as p, t as m, v as h, y as g } from "./codemirror-view-BTPHo2ee.js";
// node_modules/.pnpm/@codemirror+lint@6.9.8/node_modules/@codemirror/lint/dist/index.js
function _(e, t = null, n = 0) {
	let r = null;
	return e.between(n, 1e9, (e, n, { spec: i }) => {
		if (!(t && i.diagnostics.indexOf(t) < 0)) {
			if (!r) r = new k(e, n, t || i.diagnostics[0]);
			else if (i.diagnostics.indexOf(r.diagnostic) < 0) return !1;
			else r = new k(r.from, n, r.diagnostic);
		}
	}), r;
}
function v(e, t) {
	let n = t.pos, r = t.end || n, i = e.state.facet(B).hideOn(e, n, r);
	if (i != null) return i;
	let a = e.startState.doc.lineAt(t.pos);
	return !!(e.effects.some((e) => e.is(j)) || e.changes.touchesRange(a.from, Math.max(a.to, r)));
}
function y(e, t) {
	return e.field(P, !1) ? t : t.concat(o.appendConfig.of(K));
}
function b(e, t, n) {
	let { diagnostics: r } = e.state.field(P), i, a = -1, o = -1;
	r.between(t - +(n < 0), t + +(n > 0), (e, r, { spec: s }) => {
		if (t >= e && t <= r && (e == r || (t > e || n > 0) && (t < r || n < 0))) return i = s.diagnostics, a = e, o = r, !1;
	});
	let s = e.state.facet(B).tooltipFilter;
	return i && s && (i = s(i, e.state)), i ? {
		pos: a,
		end: o,
		above: !0,
		create() {
			return { dom: x(e, i) };
		}
	} : null;
}
function x(e, t) {
	return c("ul", { class: "cm-tooltip-lint" }, t.map((t) => w(e, t, !1)));
}
function S(e, t) {
	return e ? t ? (n, r) => t(e(n, r), r) : e : t;
}
function C(e) {
	let t = [];
	if (e) e: for (let { name: n } of e) {
		for (let e = 0; e < n.length; e++) {
			let r = n[e];
			if (/[a-zA-Z]/.test(r) && !t.some((e) => e.toLowerCase() == r.toLowerCase())) {
				t.push(r);
				continue e;
			}
		}
		t.push("");
	}
	return t;
}
function w(e, t, n) {
	let r = n ? C(t.actions) : [];
	return c("li", { class: "cm-diagnostic cm-diagnostic-" + t.severity }, c("span", { class: "cm-diagnosticText" }, t.renderMessage ? t.renderMessage(e) : t.message), t.actions?.map((n, i) => {
		let a = 0, o = (r) => {
			if (r.preventDefault(), a > Date.now() - 100) return;
			let i = _(e.state.field(P).diagnostics, t);
			i && n.apply(e, i.from, i.to), a = Date.now();
		}, { name: s } = n, l = r[i] ? s.indexOf(r[i]) : -1, u = l < 0 ? s : [
			s.slice(0, l),
			c("u", s.slice(l, l + 1)),
			s.slice(l + 1)
		], d = n.markClass ? " " + n.markClass : "";
		return c("button", {
			type: "button",
			class: "cm-diagnosticAction" + d,
			onclick: o,
			onmousedown: o,
			"aria-label": ` Action: ${s}${l < 0 ? "" : ` (access key "${r[i]})"`}.`
		}, u);
	}), t.source && c("div", { class: "cm-diagnosticSource" }, t.source));
}
function T(e, t = "viewBox=\"0 0 40 40\"") {
	return `url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" ${t}>${encodeURIComponent(e)}</svg>')`;
}
function E(e) {
	return T(`<path d="m0 2.5 l2 -1.5 l1 0 l2 1.5 l1 0" stroke="${e}" fill="none" stroke-width=".7"/>`, "width=\"6\" height=\"3\"");
}
function D(e) {
	return e == "error" ? 4 : e == "warning" ? 3 : e == "info" ? 2 : 1;
}
function O(e) {
	let t = "hint", n = 1;
	for (let r of e) {
		let e = D(r.severity);
		e > n && (n = e, t = r.severity);
	}
	return t;
}
var k, A, j, M, N, P, F, I, L, R, z, B, V, H, U, W, G, K;
function q() {
	return (q = e((() => {
		g(), t(), s(), k = class {
			constructor(e, t, n) {
				this.from = e, this.to = t, this.diagnostic = n;
			}
		}, A = class e {
			constructor(e, t, n) {
				this.diagnostics = e, this.panel = t, this.selected = n;
			}
			static init(t, n, r) {
				let a = r.facet(B).markerFilter;
				a && (t = a(t, r));
				let o = t.slice().sort((e, t) => e.from - t.from || e.to - t.to), s = new i(), c = [], l = 0, u = r.doc.iter(), d = 0, f = r.doc.length;
				for (let e = 0;;) {
					let t = e == o.length ? null : o[e];
					if (!t && !c.length) break;
					let n, r;
					if (c.length) n = l, r = c.reduce((e, t) => Math.min(e, t.to), t && t.from > n ? t.from : 1e8);
					else {
						if (n = t.from, n > f) break;
						r = t.to, c.push(t), e++;
					}
					for (; e < o.length;) {
						let t = o[e];
						if (t.from == n && (t.to > t.from || t.to == n)) c.push(t), e++, r = Math.min(t.to, r);
						else {
							r = Math.min(t.from, r);
							break;
						}
					}
					r = Math.min(r, f);
					let i = !1;
					if (c.some((e) => e.from == n && (e.to == r || r == f)) && (i = n == r, !i && r - n < 10)) {
						let e = n - (d + u.value.length);
						e > 0 && (u.next(e), d = n);
						for (let e = n;;) {
							if (e >= r) {
								i = !0;
								break;
							}
							if (!u.lineBreak && d + u.value.length > e) break;
							e = d + u.value.length, d += u.value.length, u.next();
						}
					}
					let a = O(c);
					if (i) s.add(n, n, m.widget({
						widget: new V(a),
						diagnostics: c.slice()
					}));
					else {
						let e = c.reduce((e, t) => t.markClass ? e + " " + t.markClass : e, "");
						s.add(n, r, m.mark({
							class: "cm-lintRange cm-lintRange-" + a + e,
							diagnostics: c.slice(),
							inclusiveEnd: c.some((e) => e.to > r)
						}));
					}
					if (l = r, l == f) break;
					for (let e = 0; e < c.length; e++) c[e].to <= l && c.splice(e--, 1);
				}
				let p = s.finish();
				return new e(p, n, _(p));
			}
		}, j = /*@__PURE__*/ o.define(), M = /*@__PURE__*/ o.define(), N = /*@__PURE__*/ o.define(), P = /*@__PURE__*/ a.define({
			create() {
				return new A(m.none, null, null);
			},
			update(e, t) {
				if (t.docChanged && e.diagnostics.size) {
					let n = e.diagnostics.map(t.changes), r = null, i = e.panel;
					if (e.selected) {
						let i = t.changes.mapPos(e.selected.from, 1);
						r = _(n, e.selected.diagnostic, i) || _(n, null, i);
					}
					!n.size && i && t.state.facet(B).autoPanel && (i = null), e = new A(n, i, r);
				}
				for (let n of t.effects) if (n.is(j)) {
					let r = t.state.facet(B).autoPanel ? n.value.length ? U.open : null : e.panel;
					e = A.init(n.value, r, t.state);
				} else n.is(M) ? e = new A(e.diagnostics, n.value ? U.open : null, e.selected) : n.is(N) && (e = new A(e.diagnostics, e.panel, n.value));
				return e;
			},
			provide: (e) => [l.from(e, (e) => e.panel), f.decorations.from(e, (e) => e.diagnostics)]
		}), F = /*@__PURE__*/ m.mark({ class: "cm-lintRange cm-lintRange-active" }), I = (e) => {
			let t = e.state.field(P, !1);
			t && t.panel || e.dispatch({ effects: y(e.state, [M.of(!0)]) });
			let n = u(e, U.open);
			return n && n.dom.querySelector(".cm-panel-lint ul").focus(), !0;
		}, L = (e) => {
			let t = e.state.field(P, !1);
			return !t || !t.panel ? !1 : (e.dispatch({ effects: M.of(!1) }), !0);
		}, R = (e) => {
			let t = e.state.field(P, !1);
			if (!t) return !1;
			let n = e.state.selection.main, r = _(t.diagnostics, null, n.to + 1);
			return !r && (r = _(t.diagnostics, null, 0), !r || r.from == n.from && r.to == n.to) ? !1 : (e.dispatch({
				selection: {
					anchor: r.from,
					head: r.to
				},
				scrollIntoView: !0
			}), p(e, r.from, 1, {
				tooltip: G,
				until: (e) => e.docChanged || e.newSelection.main.head < r.from || e.newSelection.main.head > r.to
			}), !0);
		}, z = [{
			key: "Mod-Shift-m",
			run: I,
			preventDefault: !0
		}, {
			key: "F8",
			run: R
		}], B = /*@__PURE__*/ r.define({ combine(e) {
			return {
				sources: e.map((e) => e.source).filter((e) => e != null),
				...n(e.map((e) => e.config), {
					delay: 750,
					markerFilter: null,
					tooltipFilter: null,
					needsRefresh: null,
					hideOn: () => null
				}, {
					delay: Math.max,
					markerFilter: S,
					tooltipFilter: S,
					needsRefresh: (e, t) => e ? t ? (n) => e(n) || t(n) : e : t,
					hideOn: (e, t) => e ? t ? (n, r, i) => e(n, r, i) || t(n, r, i) : e : t,
					autoPanel: (e, t) => e || t
				})
			};
		} }), V = class extends d {
			constructor(e) {
				super(), this.sev = e;
			}
			eq(e) {
				return e.sev == this.sev;
			}
			toDOM() {
				return c("span", { class: "cm-lintPoint cm-lintPoint-" + this.sev });
			}
		}, H = class {
			constructor(e, t) {
				this.diagnostic = t, this.id = "item_" + Math.floor(Math.random() * 0xffffffff).toString(16), this.dom = w(e, t, !0), this.dom.id = this.id, this.dom.setAttribute("role", "option");
			}
		}, U = class e {
			constructor(e) {
				this.view = e, this.items = [];
				let t = (t) => {
					if (!(t.ctrlKey || t.altKey || t.metaKey)) {
						if (t.keyCode == 27) L(this.view), this.view.focus();
						else if (t.keyCode == 38 || t.keyCode == 33) this.moveSelection((this.selectedIndex - 1 + this.items.length) % this.items.length);
						else if (t.keyCode == 40 || t.keyCode == 34) this.moveSelection((this.selectedIndex + 1) % this.items.length);
						else if (t.keyCode == 36) this.moveSelection(0);
						else if (t.keyCode == 35) this.moveSelection(this.items.length - 1);
						else if (t.keyCode == 13) this.view.focus();
						else if (t.keyCode >= 65 && t.keyCode <= 90 && this.selectedIndex >= 0) {
							let { diagnostic: n } = this.items[this.selectedIndex], r = C(n.actions);
							for (let i = 0; i < r.length; i++) if (r[i].toUpperCase().charCodeAt(0) == t.keyCode) {
								let t = _(this.view.state.field(P).diagnostics, n);
								t && n.actions[i].apply(e, t.from, t.to);
							}
						} else return;
						t.preventDefault();
					}
				}, n = (e) => {
					for (let t = 0; t < this.items.length; t++) this.items[t].dom.contains(e.target) && this.moveSelection(t);
				};
				this.list = c("ul", {
					tabIndex: 0,
					role: "listbox",
					"aria-label": this.view.state.phrase("Diagnostics"),
					onkeydown: t,
					onclick: n
				}), this.dom = c("div", { class: "cm-panel-lint" }, this.list, c("button", {
					type: "button",
					name: "close",
					"aria-label": this.view.state.phrase("close"),
					onclick: () => L(this.view)
				}, "×")), this.update();
			}
			get selectedIndex() {
				let e = this.view.state.field(P).selected;
				if (!e) return -1;
				for (let t = 0; t < this.items.length; t++) if (this.items[t].diagnostic == e.diagnostic) return t;
				return -1;
			}
			update() {
				let { diagnostics: e, selected: t } = this.view.state.field(P), n = 0, r = !1, i = null, a = /* @__PURE__ */ new Set();
				for (e.between(0, this.view.state.doc.length, (e, o, { spec: s }) => {
					for (let e of s.diagnostics) {
						if (a.has(e)) continue;
						a.add(e);
						let o = -1, s;
						for (let t = n; t < this.items.length; t++) if (this.items[t].diagnostic == e) {
							o = t;
							break;
						}
						o < 0 ? (s = new H(this.view, e), this.items.splice(n, 0, s), r = !0) : (s = this.items[o], o > n && (this.items.splice(n, o - n), r = !0)), t && s.diagnostic == t.diagnostic ? s.dom.hasAttribute("aria-selected") || (s.dom.setAttribute("aria-selected", "true"), i = s) : s.dom.hasAttribute("aria-selected") && s.dom.removeAttribute("aria-selected"), n++;
					}
				}); n < this.items.length && !(this.items.length == 1 && this.items[0].diagnostic.from < 0);) r = !0, this.items.pop();
				this.items.length == 0 && (this.items.push(new H(this.view, {
					from: -1,
					to: -1,
					severity: "info",
					message: this.view.state.phrase("No diagnostics")
				})), r = !0), i ? (this.list.setAttribute("aria-activedescendant", i.id), this.view.requestMeasure({
					key: this,
					read: () => ({
						sel: i.dom.getBoundingClientRect(),
						panel: this.list.getBoundingClientRect()
					}),
					write: ({ sel: e, panel: t }) => {
						let n = t.height / this.list.offsetHeight;
						e.top < t.top ? this.list.scrollTop -= (t.top - e.top) / n : e.bottom > t.bottom && (this.list.scrollTop += (e.bottom - t.bottom) / n);
					}
				})) : this.selectedIndex < 0 && this.list.removeAttribute("aria-activedescendant"), r && this.sync();
			}
			sync() {
				let e = this.list.firstChild;
				function t() {
					let t = e;
					e = t.nextSibling, t.remove();
				}
				for (let n of this.items) if (n.dom.parentNode == this.list) {
					for (; e != n.dom;) t();
					e = n.dom.nextSibling;
				} else this.list.insertBefore(n.dom, e);
				for (; e;) t();
			}
			moveSelection(e) {
				if (this.selectedIndex < 0) return;
				let t = _(this.view.state.field(P).diagnostics, this.items[e].diagnostic);
				t && this.view.dispatch({
					selection: {
						anchor: t.from,
						head: t.to
					},
					scrollIntoView: !0,
					effects: N.of(t)
				});
			}
			static open(t) {
				return new e(t);
			}
		}, W = /*@__PURE__*/ f.baseTheme({
			".cm-diagnostic": {
				padding: "3px 6px 3px 8px",
				marginLeft: "-1px",
				display: "block",
				whiteSpace: "pre-wrap"
			},
			".cm-diagnostic-error": { borderLeft: "5px solid #d11" },
			".cm-diagnostic-warning": { borderLeft: "5px solid orange" },
			".cm-diagnostic-info": { borderLeft: "5px solid #999" },
			".cm-diagnostic-hint": { borderLeft: "5px solid #66d" },
			".cm-diagnosticAction": {
				font: "inherit",
				border: "none",
				padding: "2px 4px",
				backgroundColor: "#444",
				color: "white",
				borderRadius: "3px",
				marginLeft: "8px",
				cursor: "pointer"
			},
			".cm-diagnosticSource": {
				fontSize: "70%",
				opacity: .7
			},
			".cm-lintRange": {
				backgroundPosition: "left bottom",
				backgroundRepeat: "repeat-x",
				paddingBottom: "0.7px"
			},
			".cm-lintRange-error": { backgroundImage: /*@__PURE__*/ E("#f11") },
			".cm-lintRange-warning": { backgroundImage: /*@__PURE__*/ E("orange") },
			".cm-lintRange-info": { backgroundImage: /*@__PURE__*/ E("#999") },
			".cm-lintRange-hint": { backgroundImage: /*@__PURE__*/ E("#66d") },
			".cm-lintRange-active": { backgroundColor: "#ffdd9980" },
			".cm-tooltip-lint": {
				padding: 0,
				margin: 0
			},
			".cm-lintPoint": {
				position: "relative",
				"&:after": {
					content: "\"\"",
					position: "absolute",
					bottom: 0,
					left: "-2px",
					borderLeft: "3px solid transparent",
					borderRight: "3px solid transparent",
					borderBottom: "4px solid #d11"
				}
			},
			".cm-lintPoint-warning": { "&:after": { borderBottomColor: "orange" } },
			".cm-lintPoint-info": { "&:after": { borderBottomColor: "#999" } },
			".cm-lintPoint-hint": { "&:after": { borderBottomColor: "#66d" } },
			".cm-panel.cm-panel-lint": {
				position: "relative",
				"& ul": {
					maxHeight: "100px",
					overflowY: "auto",
					"& [aria-selected]": {
						backgroundColor: "#ddd",
						"& u": { textDecoration: "underline" }
					},
					"&:focus [aria-selected]": {
						background_fallback: "#bdf",
						backgroundColor: "Highlight",
						color_fallback: "white",
						color: "HighlightText"
					},
					"& u": { textDecoration: "none" },
					padding: 0,
					margin: 0
				},
				"& [name=close]": {
					position: "absolute",
					top: "0",
					right: "2px",
					background: "inherit",
					border: "none",
					font: "inherit",
					padding: 0,
					margin: 0
				}
			},
			"&dark .cm-lintRange-active": { backgroundColor: "#86714a80" },
			"&dark .cm-panel.cm-panel-lint ul": { "& [aria-selected]": { backgroundColor: "#2e343e" } }
		}), G = /*@__PURE__*/ h(b, { hideOn: v }), K = [
			P,
			/*@__PURE__*/ f.decorations.compute([P], (e) => {
				let { selected: t, panel: n } = e.field(P);
				return !t || !n || t.from == t.to ? m.none : m.set([F.range(t.from, t.to)]);
			}),
			G,
			W
		];
	})))();
}
export { z as n, q as t };
