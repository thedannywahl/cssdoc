import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { T as t, o as n } from "./codemirror-state-BxyWgW5z.js";
import { n as r, o as i, u as a } from "./lezer-common-j80OP3Cl.js";
import { r as o, y as s } from "./codemirror-view-BTPHo2ee.js";
import { E as c, S as l, d as u, h as d, i as f, l as p, p as m, r as h, s as g, u as _, v, w as y } from "./codemirror-language-B_IFfHJq.js";
import { n as b, t as x } from "./lezer-javascript-Co1E924S.js";
import { c as S, i as C, o as w, s as T } from "./codemirror-autocomplete-D_9IBauY.js";
// node_modules/.pnpm/@codemirror+lang-javascript@6.2.5/node_modules/@codemirror/lang-javascript/dist/index.js
function E(e) {
	return (t, n) => {
		let r = t.node.getChild("VariableDefinition");
		return r && n(r, e), !0;
	};
}
function D(e, t) {
	let n = P.get(t);
	if (n) return n;
	let i = [], a = !0;
	function o(t, n) {
		let r = e.sliceString(t.from, t.to);
		i.push({
			label: r,
			type: n
		});
	}
	return t.cursor(r.IncludeAnonymous).iterate((t) => {
		if (a) a = !1;
		else if (t.name) {
			let e = L[t.name];
			if (e && e(t, o) || F.has(t.name)) return !1;
		} else if (t.to - t.from > 8192) {
			for (let n of D(e, t.node)) i.push(n);
			return !1;
		}
	}), P.set(t, i), i;
}
function O(e) {
	let t = c(e.state).resolveInner(e.pos, -1);
	if (z.indexOf(t.name) > -1) return null;
	let n = t.name == "VariableName" || t.to - t.from < 20 && R.test(e.state.sliceDoc(t.from, t.to));
	if (!n && !e.explicit) return null;
	let r = [];
	for (let n = t; n; n = n.parent) F.has(n.name) && (r = r.concat(D(e.state.doc, n)));
	return {
		options: r,
		from: n ? t.from : e.pos,
		validFor: R
	};
}
function k(e = {}) {
	let t = e.jsx ? e.typescript ? W : U : e.typescript ? H : B, n = e.typescript ? N.concat(q) : M.concat(K);
	return new f(t, [
		B.data.of({ autocomplete: w(z, C(n)) }),
		B.data.of({ autocomplete: O }),
		e.jsx ? Y : []
	]);
}
function A(e) {
	for (;;) {
		if (e.name == "JSXOpenTag" || e.name == "JSXSelfClosingTag" || e.name == "JSXFragmentTag") return e;
		if (e.name == "JSXEscape" || !e.parent) return null;
		e = e.parent;
	}
}
function j(e, t, n = e.length) {
	for (let r = t?.firstChild; r; r = r.nextSibling) if (r.name == "JSXIdentifier" || r.name == "JSXBuiltin" || r.name == "JSXNamespacedName" || r.name == "JSXMemberExpression") return e.sliceString(r.from, Math.min(r.to, n));
	return "";
}
var M, N, P, F, I, L, R, z, B, V, H, U, W, G, K, q, J, Y;
function X() {
	return (X = e((() => {
		x(), l(), t(), s(), T(), a(), M = [
			/*@__PURE__*/ S("function ${name}(${params}) {\n	${}\n}", {
				label: "function",
				detail: "definition",
				type: "keyword"
			}),
			/*@__PURE__*/ S("for (let ${index} = 0; ${index} < ${bound}; ${index}++) {\n	${}\n}", {
				label: "for",
				detail: "loop",
				type: "keyword"
			}),
			/*@__PURE__*/ S("for (let ${name} of ${collection}) {\n	${}\n}", {
				label: "for",
				detail: "of loop",
				type: "keyword"
			}),
			/*@__PURE__*/ S("do {\n	${}\n} while (${})", {
				label: "do",
				detail: "loop",
				type: "keyword"
			}),
			/*@__PURE__*/ S("while (${}) {\n	${}\n}", {
				label: "while",
				detail: "loop",
				type: "keyword"
			}),
			/*@__PURE__*/ S("try {\n	${}\n} catch (${error}) {\n	${}\n}", {
				label: "try",
				detail: "/ catch block",
				type: "keyword"
			}),
			/*@__PURE__*/ S("if (${}) {\n	${}\n}", {
				label: "if",
				detail: "block",
				type: "keyword"
			}),
			/*@__PURE__*/ S("if (${}) {\n	${}\n} else {\n	${}\n}", {
				label: "if",
				detail: "/ else block",
				type: "keyword"
			}),
			/*@__PURE__*/ S("class ${name} {\n	constructor(${params}) {\n		${}\n	}\n}", {
				label: "class",
				detail: "definition",
				type: "keyword"
			}),
			/*@__PURE__*/ S("import {${names}} from \"${module}\"\n${}", {
				label: "import",
				detail: "named",
				type: "keyword"
			}),
			/*@__PURE__*/ S("import ${name} from \"${module}\"\n${}", {
				label: "import",
				detail: "default",
				type: "keyword"
			})
		], N = /*@__PURE__*/ M.concat([
			/*@__PURE__*/ S("interface ${name} {\n	${}\n}", {
				label: "interface",
				detail: "definition",
				type: "keyword"
			}),
			/*@__PURE__*/ S("type ${name} = ${type}", {
				label: "type",
				detail: "definition",
				type: "keyword"
			}),
			/*@__PURE__*/ S("enum ${name} {\n	${}\n}", {
				label: "enum",
				detail: "definition",
				type: "keyword"
			})
		]), P = /*@__PURE__*/ new i(), F = /*@__PURE__*/ new Set([
			"Script",
			"Block",
			"FunctionExpression",
			"FunctionDeclaration",
			"ArrowFunction",
			"MethodDeclaration",
			"ForStatement"
		]), I = ["FunctionDeclaration"], L = {
			FunctionDeclaration: /*@__PURE__*/ E("function"),
			ClassDeclaration: /*@__PURE__*/ E("class"),
			ClassExpression: () => !0,
			EnumDeclaration: /*@__PURE__*/ E("constant"),
			TypeAliasDeclaration: /*@__PURE__*/ E("type"),
			NamespaceDeclaration: /*@__PURE__*/ E("namespace"),
			VariableDefinition(e, t) {
				e.matchContext(I) || t(e, "variable");
			},
			TypeDefinition(e, t) {
				t(e, "type");
			},
			__proto__: null
		}, R = /^[\w$\xa1-\uffff][\w$\d\xa1-\uffff]*$/, z = [
			"TemplateString",
			"String",
			"RegExp",
			"LineComment",
			"BlockComment",
			"VariableDefinition",
			"TypeDefinition",
			"Label",
			"PropertyDefinition",
			"PropertyName",
			"PrivatePropertyDefinition",
			"PrivatePropertyName",
			"JSXText",
			"JSXAttributeValue",
			"JSXOpenTag",
			"JSXCloseTag",
			"JSXSelfClosingTag",
			".",
			"?."
		], B = /*@__PURE__*/ h.define({
			name: "javascript",
			parser: /*@__PURE__*/ b.configure({ props: [/*@__PURE__*/ v.add({
				IfStatement: /*@__PURE__*/ g({ except: /^\s*({|else\b)/ }),
				TryStatement: /*@__PURE__*/ g({ except: /^\s*({|catch\b|finally\b)/ }),
				LabeledStatement: u,
				SwitchBody: (e) => {
					let t = e.textAfter, n = /^\s*\}/.test(t), r = /^\s*(case|default)\b/.test(t);
					return e.baseIndent + (n ? 0 : r ? 1 : 2) * e.unit;
				},
				Block: /*@__PURE__*/ _({ closing: "}" }),
				ArrowFunction: (e) => e.baseIndent + e.unit,
				"TemplateString BlockComment": () => null,
				"Statement Property": /*@__PURE__*/ g({ except: /^\s*{/ }),
				JSXElement(e) {
					let t = /^\s*<\//.test(e.textAfter);
					return e.lineIndent(e.node.from) + (t ? 0 : e.unit);
				},
				JSXEscape(e) {
					let t = /\s*\}/.test(e.textAfter);
					return e.lineIndent(e.node.from) + (t ? 0 : e.unit);
				},
				"JSXOpenTag JSXSelfClosingTag"(e) {
					return e.column(e.node.from) + e.unit;
				}
			}), /*@__PURE__*/ d.add({
				"Block ClassBody SwitchBody EnumBody ObjectExpression ArrayExpression ObjectType": m,
				BlockComment(e) {
					return {
						from: e.from + 2,
						to: e.to - 2
					};
				},
				JSXElement(e) {
					let t = e.firstChild;
					if (!t || t.name == "JSXSelfClosingTag") return null;
					let n = e.lastChild;
					return {
						from: t.to,
						to: n.type.isError ? e.to : n.from
					};
				},
				"JSXSelfClosingTag JSXOpenTag"(e) {
					let t = e.firstChild?.nextSibling, n = e.lastChild;
					return !t || t.type.isError ? null : {
						from: t.to,
						to: n.type.isError ? e.to : n.from
					};
				}
			})] }),
			languageData: {
				closeBrackets: { brackets: [
					"(",
					"[",
					"{",
					"'",
					"\"",
					"`"
				] },
				commentTokens: {
					line: "//",
					block: {
						open: "/*",
						close: "*/"
					}
				},
				indentOnInput: /^\s*(?:case |default:|\{|\}|<\/)$/,
				wordChars: "$"
			}
		}), V = {
			test: (e) => /^JSX/.test(e.name),
			facet: /*@__PURE__*/ p({ commentTokens: { block: {
				open: "{/*",
				close: "*/}"
			} } })
		}, H = /*@__PURE__*/ B.configure({ dialect: "ts" }, "typescript"), U = /*@__PURE__*/ B.configure({
			dialect: "jsx",
			props: [/*@__PURE__*/ y.add((e) => e.isTop ? [V] : void 0)]
		}), W = /*@__PURE__*/ B.configure({
			dialect: "jsx ts",
			props: [/*@__PURE__*/ y.add((e) => e.isTop ? [V] : void 0)]
		}, "typescript"), G = (e) => ({
			label: e,
			type: "keyword"
		}), K = /*@__PURE__*/ "break case const continue default delete export extends false finally in instanceof let new return static super switch this throw true typeof var yield".split(" ").map(G), q = /*@__PURE__*/ K.concat(/*@__PURE__*/ [
			"declare",
			"implements",
			"private",
			"protected",
			"public"
		].map(G)), J = typeof navigator == "object" && /*@__PURE__*/ /Android\b/.test(navigator.userAgent), Y = /*@__PURE__*/ o.inputHandler.of((e, t, r, i, a) => {
			if ((J ? e.composing : e.compositionStarted) || e.state.readOnly || t != r || i != ">" && i != "/" || !B.isActiveAt(e.state, t, -1)) return !1;
			let o = a(), { state: s } = o, l = s.changeByRange((e) => {
				let { head: t } = e, r = c(s).resolveInner(t - 1, -1), a;
				if (r.name == "JSXStartTag" && (r = r.parent), !(s.doc.sliceString(t - 1, t) != i || r.name == "JSXAttributeValue" && r.to > t)) {
					if (i == ">" && r.name == "JSXFragmentTag") return {
						range: e,
						changes: {
							from: t,
							insert: "</>"
						}
					};
					if (i == "/" && r.name == "JSXStartCloseTag") {
						let e = r.parent, i = e.parent;
						if (i && e.from == t - 2 && ((a = j(s.doc, i.firstChild, t)) || i.firstChild?.name == "JSXFragmentTag")) {
							let e = `${a}>`;
							return {
								range: n.cursor(t + e.length, -1),
								changes: {
									from: t,
									insert: e
								}
							};
						}
					} else if (i == ">") {
						let n = A(r);
						if (n && n.name == "JSXOpenTag" && !/^\/?>|^<\//.test(s.doc.sliceString(t, t + 2)) && (a = j(s.doc, n, t))) return {
							range: e,
							changes: {
								from: t,
								insert: `</${a}>`
							}
						};
					}
				}
				return { range: e };
			});
			return !l.changes.empty && (e.dispatch([o, s.update(l, {
				userEvent: "input.complete",
				scrollIntoView: !0
			})]), !0);
		});
	})))();
}
export { W as a, U as i, k as n, H as o, B as r, X as t };
