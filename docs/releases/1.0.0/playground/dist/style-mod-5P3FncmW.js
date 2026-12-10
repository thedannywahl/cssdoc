import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/style-mod@4.1.5/node_modules/style-mod/src/style-mod.js
function t(e) {
	if (/^@/.test(e)) return [e];
	let t = [], n = 0, r = null, i = 0, a = 0;
	for (let o = 0; o < e.length; o++) {
		let s = e[o];
		s == "\\" ? o++ : s == "\"" || s == "'" ? s == r ? r = !1 : r ||= s : (s == "[" || s == "(") && !r ? n++ : (s == "]" || s == ")") && !r ? n-- : s == "," && !n && !r && (t.push(e.slice(a, i)), a = o + 1), /\S/.test(s) ? i = o + 1 : o == a && a++;
	}
	return t.push(e.slice(a, i)), t;
}
var n, r, i, a, o, s, c;
function l() {
	return (l = e((() => {
		n = "ͼ", r = typeof Symbol > "u" ? "__ͼ" : Symbol.for(n), i = typeof Symbol > "u" ? "__styleSet" + Math.floor(Math.random() * 1e8) : Symbol("styleSet"), a = typeof globalThis < "u" ? globalThis : typeof window < "u" ? window : {}, o = class {
			constructor(e, n) {
				this.rules = [];
				let { finish: r } = n || {};
				function i(e, n, a, o) {
					let s = [], c = /^@(\w+)\b/.exec(e[0]), l = c && c[1] == "keyframes";
					if (c && n == null) return a.push(e[0] + ";");
					for (let r in n) {
						let o = n[r];
						if (/&/.test(r)) i(r.split(/,\s*/).map((t) => e.map((e) => t.replace(/&/, e))).reduce((e, t) => e.concat(t)), o, a);
						else if (o && typeof o == "object") {
							if (!c) throw RangeError("The value of a property (" + r + ") should be a primitive value.");
							i(t(r), o, s, l);
						} else o != null && (/^--/.test(r) || (r = r.replace(/_.*/, "").replace(/[A-Z]/g, (e) => "-" + e.toLowerCase())), s.push(r + ": " + o + ";"));
					}
					(s.length || l) && a.push((r && !c && !o ? e.map(r) : e).join(", ") + " {" + s.join(" ") + "}");
				}
				for (let n in e) i(t(n), e[n], this.rules);
			}
			getRules() {
				return this.rules.join("\n");
			}
			static newName() {
				let e = a[r] || 1;
				return a[r] = e + 1, n + e.toString(36);
			}
			static mount(e, t, n) {
				let r = e[i], a = n && n.nonce;
				r ? a && r.setNonce(a) : r = new c(e, a), r.mount(Array.isArray(t) ? t : [t], e);
			}
		}, s = /* @__PURE__ */ new Map(), c = class {
			constructor(e, t) {
				let n = e.ownerDocument || e, r = n.defaultView;
				if (!e.head && e.adoptedStyleSheets && r.CSSStyleSheet) {
					let t = s.get(n);
					if (t) return e[i] = t;
					this.sheet = new r.CSSStyleSheet(), s.set(n, this);
				} else this.styleTag = n.createElement("style"), t && this.styleTag.setAttribute("nonce", t);
				this.modules = [], e[i] = this;
			}
			mount(e, t) {
				let n = this.sheet, r = 0, i = 0, a = !1;
				for (let t = 0; t < e.length; t++) {
					let o = e[t], s = this.modules.indexOf(o);
					if (s < i && s > -1 && (this.modules.splice(s, 1), a = !0, i--, s = -1), s == -1) {
						if (this.modules.splice(i++, 0, o), a = !0, n) for (let e = 0; e < o.rules.length; e++) n.insertRule(o.rules[e], r++);
					} else {
						for (; i < s;) r += this.modules[i++].rules.length;
						r += o.rules.length, i++;
					}
				}
				if (n) t.adoptedStyleSheets.indexOf(this.sheet) < 0 && (t.adoptedStyleSheets = [this.sheet, ...t.adoptedStyleSheets]);
				else {
					if (a) {
						let e = "";
						for (let t = 0; t < this.modules.length; t++) e += this.modules[t].getRules() + "\n";
						this.styleTag.textContent = e;
					}
					let e = t.head || t;
					this.styleTag.parentNode != e && e.insertBefore(this.styleTag, e.firstChild);
				}
			}
			setNonce(e) {
				this.styleTag && this.styleTag.getAttribute("nonce") != e && this.styleTag.setAttribute("nonce", e);
			}
		};
	})))();
}
export { l as n, o as t };
