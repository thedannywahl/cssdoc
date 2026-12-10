import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { a as t, d as n, i as r, l as i, o as a, s as o, u as s } from "./WorkspacePlayground-oYJhGFvR.js";
import { a as c, r as l, t as u, y as d } from "./codemirror-view-BTPHo2ee.js";
import { E as f, S as p } from "./codemirror-language-B_IFfHJq.js";
// syntaxes/cssdoc/codemirror/dist/index.mjs
function m(e) {
	return v.includes(e) || e === "member" || e === "memberOf" ? "record" : e === "modifier" ? "modifier" : y.has(e) ? "part" : b.has(e) ? "property" : e === "ref" ? "ref" : "keyword";
}
function h(e) {
	return e === "structureSelector" ? "part" : e === "structureAtRule" ? "tag" : "punct";
}
function g(e) {
	switch (e) {
		case "emphasis": return "markdown-emphasis";
		case "strong": return "markdown-strong";
		case "heading": return "markdown-heading";
		case "link": return "markdown-link";
		default: return "markdown";
	}
}
function _(e) {
	if (e.role.startsWith("structure")) return h(e.role);
	if (e.role === "markdown") return g(e.markdownKind);
	switch (e.role) {
		case "inlineTag":
		case "blockTag": return "tag";
		case "inlinePunctuation":
		case "divider": return "punct";
		case "inlineContent": return "link";
		case "property": return "property";
		default: return;
	}
}
var v, y, b, x, S, C;
function w() {
	return (w = e((() => {
		p(), d(), o(), n(), v = s("record"), y = /* @__PURE__ */ new Set([
			...i("part-name"),
			"selector",
			"pseudo"
		]), b = /* @__PURE__ */ new Set([...i("custom-property"), ...i("custom-property-list")]), x = (e, n) => {
			let i = r(e, !0), o = i.length > 0 || e.startsWith("/*") && !e.startsWith("/**") ? a(e, n) : t(e, n), s = i.map((e) => ({
				from: e.start,
				to: e.end,
				type: e.role === "directive" ? "keyword" : e.role === "directiveTag" ? "tag" : "rule"
			}));
			for (let e of o) {
				let t = e.role === "argument" ? m(e.tag) : _(e);
				t && s.push({
					from: e.start,
					to: e.end,
					type: t
				});
			}
			return s.toSorted((e, t) => e.from - t.from);
		}, S = (e) => c.fromClass(class {
			decorations;
			constructor(e) {
				this.decorations = this.generateDecorations(e);
			}
			update(e) {
				(e.docChanged || e.viewportChanged || f(e.startState) !== f(e.state)) && (this.decorations = this.generateDecorations(e.view));
			}
			generateDecorations(t) {
				let n = [], r = /* @__PURE__ */ new Set();
				for (let { from: i, to: a } of t.visibleRanges) f(t.state).iterate({
					from: i,
					to: a,
					enter(i) {
						if (i.name !== "Comment" || r.has(i.from)) return;
						r.add(i.from);
						let a = t.state.doc.sliceString(i.from, i.to);
						for (let t of x(a, e)) {
							let e = u.mark({ class: `cm-cssdoc-${t.type}` });
							n.push(e.range(i.from + t.from, i.from + t.to));
						}
					}
				});
				return u.set(n, !0);
			}
		}, { decorations: (e) => e.decorations }), C = (e) => [S(e), l.baseTheme({
			".cm-cssdoc-tag": { color: "#d73a49" },
			".cm-cssdoc-modifier": { color: "#6f42c1" },
			".cm-cssdoc-part": { color: "#005cc5" },
			".cm-cssdoc-property": { color: "#24292e" },
			".cm-cssdoc-link": {
				color: "#0366d6",
				textDecoration: "underline"
			},
			".cm-cssdoc-punct": { color: "#6a737d" },
			".cm-cssdoc-ref": { color: "#032f62" },
			".cm-cssdoc-record": {
				color: "#24292e",
				fontWeight: "bold"
			},
			".cm-cssdoc-keyword": { color: "#d73a49" },
			".cm-cssdoc-rule": { color: "#6f42c1" },
			".cm-cssdoc-markdown": { color: "#6a737d" },
			".cm-cssdoc-markdown-emphasis": { fontStyle: "italic" },
			".cm-cssdoc-markdown-strong": { fontWeight: "bold" },
			".cm-cssdoc-markdown-heading": { fontWeight: "bold" },
			".cm-cssdoc-markdown-link": {
				color: "#0366d6",
				textDecoration: "underline"
			}
		})];
	})))();
}
w();
export { C as cssdocHighlight, x as tokenizeComment };
