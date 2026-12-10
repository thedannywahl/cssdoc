import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { a as t, r as n, t as r, y as i } from "./codemirror-view-BTPHo2ee.js";
import { E as a, S as o } from "./codemirror-language-B_IFfHJq.js";
import { i as s, n as c, r as l, t as u } from "./cssdoc-spec-D8XlbEig.js";
import { r as d, t as f } from "./arkregex-BnD2uzsr.js";
import { _ as p, a as m, b as h, c as g, d as _, f as v, g as y, h as b, i as x, l as S, m as C, n as w, o as T, p as E, r as D, s as O, t as k, u as A, v as j, x as M, y as N } from "./cssdoc-regex-BGJ7Z_wh.js";
// node_modules/.pnpm/@cssdoc+codemirror@0.20.1/node_modules/@cssdoc/codemirror/dist/index.mjs
var P, F, I, L, R, z, B, V, H, U, W, G, K, q, J, Y, X, Z, Q;
function $() {
	return ($ = e((() => {
		o(), s(), f(), i(), h(), P = (e) => e.join("|"), F = l("inline"), I = l("record"), L = c("modifier-name"), R = [
			...c("part-name"),
			"selector",
			"pseudo"
		], z = c("custom-property"), B = u.filter((e) => e.kind !== "inline" && e.kind !== "record" && !e.argument && e.name !== "selector" && e.name !== "pseudo").map((e) => e.name), V = d.as(String.raw`@\\w\+`, "g"), H = (e) => `@(?:${P(e)})`, U = (e, t) => e.replace(V, H(t)), W = d.as([
			U(_, F),
			U(b, I),
			...L.length ? [U(v, L)] : [],
			U(E, R),
			U(C, z),
			U(y, ["ref"]),
			`(?<membertag>@(?:memberOf|member))${N}(?:${A}+(?<membername>${k}+)(?:${A}+(?<memberprivate>private)(?!${k}))?)?`,
			`(?<btag>@(?:${P(B)})${N})`,
			`(?<cprop>${j})`
		].join("|"), "dg"), G = {
			inline: "tag",
			itag: "tag",
			itext: "link",
			record: "record",
			rtag: "tag",
			rname: "record",
			modifier: "modifier",
			mtag: "tag",
			mname: "modifier",
			part: "part",
			ptag: "tag",
			pname: "part",
			property: "property",
			proptag: "tag",
			propname: "property",
			ref: "ref",
			reftag: "tag",
			refnum: "ref",
			membertag: "tag",
			membername: "record",
			memberprivate: "keyword",
			btag: "tag",
			cprop: "property"
		}, K = d.as(String.raw`^${T}\s*(cssdoc-${g})([^*]*?)\*/`, "du"), q = d.as(String.raw`\s-\s`, "u"), J = d.as(String.raw`[^\s,]+`, "gu"), Y = (e) => {
			let t = [], n = K.exec(e);
			if (n) {
				let e = n.indices?.[1], r = n.indices?.[2];
				if (!e || !r) throw Error("Missing directive capture indices");
				let [i, a] = e;
				t.push({
					from: i,
					to: a,
					type: "keyword"
				});
				let o = n[2], s = o.search(q), c = s === -1 ? o : o.slice(0, s), l = r[0];
				for (let e of c.matchAll(J)) {
					let n = l + e.index;
					t.push({
						from: n,
						to: n + e[0].length,
						type: "rule"
					});
				}
				return t;
			}
			for (let n of e.matchAll(W)) {
				let r = n.indices?.groups;
				if (r) for (let n of Object.keys(r)) {
					let i = r[n];
					if (i && i[0] !== i[1]) {
						if (n === "inline") {
							let n = e.slice(i[0], i[1]);
							n[0] === x && t.push({
								from: i[0],
								to: i[0] + 1,
								type: "punct"
							});
							let r = n.lastIndexOf(w);
							r !== -1 && t.push({
								from: i[0] + r,
								to: i[1],
								type: "punct"
							});
						}
						t.push({
							from: i[0],
							to: i[1],
							type: G[n]
						});
					}
				}
			}
			for (let n of e.matchAll(M(S))) {
				let r = (n.index ?? 0) + n[0].length, i = e.slice(r).search(M(O)), a = i === -1 ? e.length : r + i, o = e.slice(r, a), s = M(p);
				for (let e of o.matchAll(s)) {
					let n = r + (e.index ?? 0);
					t.push({
						from: n,
						to: n + e[0].length,
						type: "part"
					});
				}
				let c = d.as(`${m}|${D}`, "gu");
				for (let e of o.matchAll(c)) {
					let n = r + (e.index ?? 0);
					t.push({
						from: n,
						to: n + e[0].length,
						type: "punct"
					});
				}
			}
			return t;
		}, X = (e) => Y(e), Z = t.fromClass(class {
			decorations;
			constructor(e) {
				this.decorations = this.generateDecorations(e);
			}
			update(e) {
				(e.docChanged || e.viewportChanged || a(e.startState) !== a(e.state)) && (this.decorations = this.generateDecorations(e.view));
			}
			generateDecorations(e) {
				let t = [], n = /* @__PURE__ */ new Set();
				for (let { from: i, to: o } of e.visibleRanges) a(e.state).iterate({
					from: i,
					to: o,
					enter(i) {
						if (i.name !== "Comment" || n.has(i.from)) return;
						n.add(i.from);
						let a = e.state.doc.sliceString(i.from, i.to);
						for (let e of X(a)) {
							let n = r.mark({ class: `cm-cssdoc-${e.type}` });
							t.push(n.range(i.from + e.from, i.from + e.to));
						}
					}
				});
				return r.set(t, !0);
			}
		}, { decorations: (e) => e.decorations }), Q = () => [Z, n.baseTheme({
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
			".cm-cssdoc-rule": { color: "#6f42c1" }
		})];
	})))();
}
$();
export { Q as cssdocHighlight, Y as tokenizeComment };
