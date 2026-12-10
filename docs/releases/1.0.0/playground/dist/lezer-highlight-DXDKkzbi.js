import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { r as t, u as n } from "./lezer-common-j80OP3Cl.js";
// node_modules/.pnpm/@lezer+highlight@1.2.5/node_modules/@lezer/highlight/dist/index.js
function r(e, t) {
	return e.length == t.length && e.every((e, n) => e == t[n]);
}
function i(e) {
	let t = [[]];
	for (let n = 0; n < e.length; n++) for (let r = 0, i = t.length; r < i; r++) t.push(t[r].concat(e[n]));
	return t.sort((e, t) => t.length - e.length);
}
function a(e) {
	let t = Object.create(null);
	for (let n in e) {
		let r = e[n];
		Array.isArray(r) || (r = [r]);
		for (let e of n.split(" ")) if (e) {
			let n = [], i = 2, a = e;
			for (let t = 0;;) {
				if (a == "..." && t > 0 && t + 3 == e.length) {
					i = 1;
					break;
				}
				let r = /^"(?:[^"\\]|\\.)*?"|[^\/!]+/.exec(a);
				if (!r) throw RangeError("Invalid path: " + e);
				if (n.push(r[0] == "*" ? "" : r[0][0] == "\"" ? JSON.parse(r[0]) : r[0]), t += r[0].length, t == e.length) break;
				let o = e[t++];
				if (t == e.length && o == "!") {
					i = 0;
					break;
				}
				if (o != "/") throw RangeError("Invalid path: " + e);
				a = e.slice(t);
			}
			let o = n.length - 1, s = n[o];
			if (!s) throw RangeError("Invalid path: " + e);
			t[s] = new h(r, i, o > 0 ? n.slice(0, o) : null).sort(t[s]);
		}
	}
	return m.add(t);
}
function o(e, t) {
	let n = Object.create(null);
	for (let t of e) if (!Array.isArray(t.tag)) n[t.tag.id] = t.class;
	else for (let e of t.tag) n[e.id] = t.class;
	let { scope: r, all: i = null } = t || {};
	return {
		style: (e) => {
			let t = i;
			for (let r of e) for (let e of r.set) {
				let r = n[e.id];
				if (r) {
					t = t ? t + " " + r : r;
					break;
				}
			}
			return t;
		},
		scope: r
	};
}
function s(e, t) {
	let n = null;
	for (let r of e) {
		let e = r.style(t);
		e && (n = n ? n + " " + e : e);
	}
	return n;
}
function c(e, t, n, r = 0, i = e.length) {
	let a = new g(r, Array.isArray(t) ? t : [t], n);
	a.highlightRange(e.cursor(), r, i, "", a.highlighters), a.flush(i);
}
function l(e) {
	let t = e.type.prop(m);
	for (; t && t.context && !e.matchContext(t.context);) t = t.next;
	return t || null;
}
var u, d, f, p, m, h, g, _, v, y, b, x, S, C, w, T, E, D, O, k, A, j, M;
function N() {
	return (N = e((() => {
		n(), u = 0, d = class e {
			constructor(e, t, n, r) {
				this.name = e, this.set = t, this.base = n, this.modified = r, this.id = u++;
			}
			toString() {
				let { name: e } = this;
				for (let t of this.modified) t.name && (e = `${t.name}(${e})`);
				return e;
			}
			static define(t, n) {
				let r = typeof t == "string" ? t : "?";
				if (t instanceof e && (n = t), n?.base) throw Error("Can not derive from a modified tag");
				let i = new e(r, [], null, []);
				if (i.set.push(i), n) for (let e of n.set) i.set.push(e);
				return i;
			}
			static defineModifier(e) {
				let t = new p(e);
				return (e) => e.modified.indexOf(t) > -1 ? e : p.get(e.base || e, e.modified.concat(t).sort((e, t) => e.id - t.id));
			}
		}, f = 0, p = class e {
			constructor(e) {
				this.name = e, this.instances = [], this.id = f++;
			}
			static get(t, n) {
				if (!n.length) return t;
				let a = n[0].instances.find((e) => e.base == t && r(n, e.modified));
				if (a) return a;
				let o = [], s = new d(t.name, o, t, n);
				for (let e of n) e.instances.push(s);
				let c = i(n);
				for (let n of t.set) if (!n.modified.length) for (let t of c) o.push(e.get(n, t));
				return s;
			}
		}, m = new t({ combine(e, t) {
			let n, r, i;
			for (; e || t;) {
				if (!e || t && e.depth <= t.depth ? (i = t, t = t.next) : (i = e, e = e.next), n && n.mode == i.mode && !i.context && !n.context) continue;
				let a = new h(i.tags, i.mode, i.context);
				n ? n.next = a : r = a, n = a;
			}
			return r;
		} }), h = class {
			constructor(e, t, n, r) {
				this.tags = e, this.mode = t, this.context = n, this.next = r;
			}
			get opaque() {
				return this.mode == 0;
			}
			get inherit() {
				return this.mode == 1;
			}
			sort(e) {
				return !e || e.depth < this.depth ? (this.next = e, this) : (e.next = this.sort(e.next), e);
			}
			get depth() {
				return this.context ? this.context.length : 0;
			}
		}, h.empty = new h([], 2, null), g = class {
			constructor(e, t, n) {
				this.at = e, this.highlighters = t, this.span = n, this.class = "";
			}
			startSpan(e, t) {
				t != this.class && (this.flush(e), e > this.at && (this.at = e), this.class = t);
			}
			flush(e) {
				e > this.at && this.class && this.span(this.at, e, this.class);
			}
			highlightRange(e, n, r, i, a) {
				let { type: o, from: c, to: u } = e;
				if (c >= r || u <= n) return;
				o.isTop && (a = this.highlighters.filter((e) => !e.scope || e.scope(o)));
				let d = i, f = l(e) || h.empty, p = s(a, f.tags);
				if (p && (d && (d += " "), d += p, f.mode == 1 && (i += (i ? " " : "") + p)), this.startSpan(Math.max(n, c), d), f.opaque) return;
				let m = e.tree && e.tree.prop(t.mounted);
				if (m && m.overlay) {
					let t = e.node.enter(m.overlay[0].from + c, 1), o = this.highlighters.filter((e) => !e.scope || e.scope(m.tree.type)), s = e.firstChild();
					for (let l = 0, f = c;; l++) {
						let p = l < m.overlay.length ? m.overlay[l] : null, h = p ? p.from + c : u, g = Math.max(n, f), _ = Math.min(r, h);
						if (g < _ && s) for (; e.from < _ && (this.highlightRange(e, g, _, i, a), this.startSpan(Math.min(_, e.to), d), !(e.to >= h || !e.nextSibling())););
						if (!p || h > r) break;
						f = p.to + c, f > n && (this.highlightRange(t.cursor(), Math.max(n, p.from + c), Math.min(r, f), "", o), this.startSpan(Math.min(r, f), d));
					}
					s && e.parent();
				} else if (e.firstChild()) {
					m && (i = "");
					do
						if (!(e.to <= n)) {
							if (e.from >= r) break;
							this.highlightRange(e, n, r, i, a), this.startSpan(Math.min(r, e.to), d);
						}
					while (e.nextSibling());
					e.parent();
				}
			}
		}, _ = d.define, v = _(), y = _(), b = _(y), x = _(y), S = _(), C = _(S), w = _(S), T = _(), E = _(T), D = _(), O = _(), k = _(), A = _(k), j = _(), M = {
			comment: v,
			lineComment: _(v),
			blockComment: _(v),
			docComment: _(v),
			name: y,
			variableName: _(y),
			typeName: b,
			tagName: _(b),
			propertyName: x,
			attributeName: _(x),
			className: _(y),
			labelName: _(y),
			namespace: _(y),
			macroName: _(y),
			literal: S,
			string: C,
			docString: _(C),
			character: _(C),
			attributeValue: _(C),
			number: w,
			integer: _(w),
			float: _(w),
			bool: _(S),
			regexp: _(S),
			escape: _(S),
			color: _(S),
			url: _(S),
			keyword: D,
			self: _(D),
			null: _(D),
			atom: _(D),
			unit: _(D),
			modifier: _(D),
			operatorKeyword: _(D),
			controlKeyword: _(D),
			definitionKeyword: _(D),
			moduleKeyword: _(D),
			operator: O,
			derefOperator: _(O),
			arithmeticOperator: _(O),
			logicOperator: _(O),
			bitwiseOperator: _(O),
			compareOperator: _(O),
			updateOperator: _(O),
			definitionOperator: _(O),
			typeOperator: _(O),
			controlOperator: _(O),
			punctuation: k,
			separator: _(k),
			bracket: A,
			angleBracket: _(A),
			squareBracket: _(A),
			paren: _(A),
			brace: _(A),
			content: T,
			heading: E,
			heading1: _(E),
			heading2: _(E),
			heading3: _(E),
			heading4: _(E),
			heading5: _(E),
			heading6: _(E),
			contentSeparator: _(T),
			list: _(T),
			quote: _(T),
			emphasis: _(T),
			strong: _(T),
			link: _(T),
			monospace: _(T),
			strikethrough: _(T),
			inserted: _(),
			deleted: _(),
			changed: _(),
			invalid: _(),
			meta: j,
			documentMeta: _(j),
			annotation: _(j),
			processingInstruction: _(j),
			definition: d.defineModifier("definition"),
			constant: d.defineModifier("constant"),
			function: d.defineModifier("function"),
			standard: d.defineModifier("standard"),
			local: d.defineModifier("local"),
			special: d.defineModifier("special")
		};
		for (let e in M) {
			let t = M[e];
			t instanceof d && (t.name = e);
		}
		o([
			{
				tag: M.link,
				class: "tok-link"
			},
			{
				tag: M.heading,
				class: "tok-heading"
			},
			{
				tag: M.emphasis,
				class: "tok-emphasis"
			},
			{
				tag: M.strong,
				class: "tok-strong"
			},
			{
				tag: M.keyword,
				class: "tok-keyword"
			},
			{
				tag: M.atom,
				class: "tok-atom"
			},
			{
				tag: M.bool,
				class: "tok-bool"
			},
			{
				tag: M.url,
				class: "tok-url"
			},
			{
				tag: M.labelName,
				class: "tok-labelName"
			},
			{
				tag: M.inserted,
				class: "tok-inserted"
			},
			{
				tag: M.deleted,
				class: "tok-deleted"
			},
			{
				tag: M.literal,
				class: "tok-literal"
			},
			{
				tag: M.string,
				class: "tok-string"
			},
			{
				tag: M.number,
				class: "tok-number"
			},
			{
				tag: [
					M.regexp,
					M.escape,
					M.special(M.string)
				],
				class: "tok-string2"
			},
			{
				tag: M.variableName,
				class: "tok-variableName"
			},
			{
				tag: M.local(M.variableName),
				class: "tok-variableName tok-local"
			},
			{
				tag: M.definition(M.variableName),
				class: "tok-variableName tok-definition"
			},
			{
				tag: M.special(M.variableName),
				class: "tok-variableName2"
			},
			{
				tag: M.definition(M.propertyName),
				class: "tok-propertyName tok-definition"
			},
			{
				tag: M.typeName,
				class: "tok-typeName"
			},
			{
				tag: M.namespace,
				class: "tok-namespace"
			},
			{
				tag: M.className,
				class: "tok-className"
			},
			{
				tag: M.macroName,
				class: "tok-macroName"
			},
			{
				tag: M.propertyName,
				class: "tok-propertyName"
			},
			{
				tag: M.operator,
				class: "tok-operator"
			},
			{
				tag: M.comment,
				class: "tok-comment"
			},
			{
				tag: M.meta,
				class: "tok-meta"
			},
			{
				tag: M.invalid,
				class: "tok-invalid"
			},
			{
				tag: M.punctuation,
				class: "tok-punctuation"
			}
		]);
	})))();
}
export { M as a, o as i, N as n, a as r, c as t };
