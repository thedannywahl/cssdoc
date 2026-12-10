import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { a as t, n, r, s as i, t as a } from "./uc.micro-DluYlhDS.js";
// node_modules/.pnpm/linkify-it@6.1.0/node_modules/linkify-it/build/index.mjs
function o() {
	let e = d.split("|");
	return u.split("|").forEach((t) => {
		let n = t.indexOf(":"), r = t.slice(0, n);
		for (let i of t.slice(n + 1)) e.push(r + i);
	}), e;
}
var s, c, l, u, d, f, p, m;
function h() {
	return (h = e((() => {
		i(), s = class {
			src_Any = a.source;
			src_Cc = n.source;
			src_Z = t.source;
			src_P = r.source;
			src_ZPCc = [
				this.src_Z,
				this.src_P,
				this.src_Cc
			].join("|");
			src_ZCc = [this.src_Z, this.src_Cc].join("|");
			cache = {};
			opts = {
				maxLength: 1e4,
				urlAuth: !1,
				schema_names: []
			};
			constructor(e = {}) {
				this.opts = {
					...this.opts,
					...e
				};
			}
			set(e = {}) {
				return this.opts = {
					...this.opts,
					...e
				}, this.cache = {}, this;
			}
			escapeRE(e) {
				return e.replace(/[.?*+^$[\]\\(){}|-]/g, "\\$&");
			}
			nestedPairRE(e, t, n = 4) {
				let r = this.escapeRE(e), i = this.escapeRE(t), a = `(?:(?!${this.src_ZCc}|${r}|${i}).)`, o = `${r}${a}{0,1000}${i}`;
				for (let e = 2; e <= n; e++) o = `${r}(?:${a}|${o}){0,1000}${i}`;
				return o;
			}
			get_text_separators() {
				return this.cache.text_separators ??= /[><\uff5c]/;
			}
			get_pseudo_letter() {
				return this.cache.src_pseudo_letter ??= RegExp(`(?:(?!${this.get_text_separators().source}|${this.src_ZPCc})${this.src_Any})`);
			}
			get_ipv4_addr() {
				return this.cache.src_ip4 ??= /* @__PURE__ */ RegExp("(?:(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9][0-9]|[0-9])[.]){3}(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9][0-9]|[0-9])");
			}
			get_ipv6_addr() {
				let e = "[0-9A-Fa-f]{1,4}", t = `(?:(?:${e}:${e})|${this.get_ipv4_addr().source})`;
				return this.cache.src_ip6_addr ??= RegExp(`(?:(?:${e}:){6}${t}|::(?:${e}:){5}${t}|(?:${e})?::(?:${e}:){4}${t}|(?:(?:${e}:){0,1}${e})?::(?:${e}:){3}${t}|(?:(?:${e}:){0,2}${e})?::(?:${e}:){2}${t}|(?:(?:${e}:){0,3}${e})?::${e}:${t}|(?:(?:${e}:){0,4}${e})?::${t}|(?:(?:${e}:){0,5}${e})?::${e}|(?:(?:${e}:){0,6}${e})?::)`);
			}
			get_ipv6_url_host() {
				return this.cache.src_ip6_host ??= RegExp(`\\[${this.get_ipv6_addr().source}\\]`);
			}
			get_ipv6_mail_host() {
				return this.cache.src_ipv6_mail_host ??= RegExp(`\\[IPv6:${this.get_ipv6_addr().source}\\]`);
			}
			get_auth() {
				return this.cache.src_auth ??= RegExp(`(?:(?:(?!${this.src_ZCc}|[@/\\[\\]()]).){1,50}@)?`);
			}
			get_port() {
				return this.cache.src_port ??= /* @__PURE__ */ RegExp("(?::(?:6(?:[0-4]\\d{3}|5(?:[0-4]\\d{2}|5(?:[0-2]\\d|3[0-5])))|[1-5]?\\d{1,4}))?");
			}
			get_host_terminator() {
				return this.cache.src_host_terminator ??= RegExp(`(?=$|${this.get_text_separators().source}|${this.src_ZPCc})(?!${this.opts["---"] ? "-(?!--)|" : "-|"}_|:\\d|\\.-|\\.(?!$|${this.src_ZPCc}))`);
			}
			get_path_terminator() {
				return this.cache.src_path_terminator ??= RegExp(`${this.src_ZPCc}|${this.get_text_separators().source}`);
			}
			get_path() {
				return this.cache.src_path ??= RegExp(`(?:[/?#](?:${this.nestedPairRE("[", "]")}|${this.nestedPairRE("(", ")")}|${this.nestedPairRE("{", "}")}|\\"(?:(?!${this.src_ZCc}|["]).){1,100}\\"|\\'(?:(?!${this.src_ZCc}|[']).){1,100}\\'|\\'(?=${this.get_pseudo_letter().source}|[-])|\\.{2,20}[:]?[a-zA-Z0-9%/&]|\\.(?!${this.src_ZCc}|[.]|$)|` + (this.opts["---"] ? "\\-(?!--(?:[^-]|$))(?:-{0,19})|" : "\\-{1,20}|") + `,(?!${this.src_ZCc}|$)|;(?!${this.src_ZCc}|$)|\\!{1,20}(?!${this.src_ZCc}|[!]|$)|\\?(?!${this.src_ZCc}|[?]|$)|` + this.get_path_extra().source + `[\\\\/:%@#&=_~*]|(?!${this.get_path_terminator().source}).){1,${this.opts.maxLength}}|\\/)?`);
			}
			get_mail_name() {
				return this.cache.src_mail_name ??= /* @__PURE__ */ RegExp("[-!#$%&'*+/=?^_`{|}~a-zA-Z0-9](?:[-!#$%&'*+/=?^_`{|}~a-zA-Z0-9]|[.](?=[-!#$%&'*+/=?^_`{|}~a-zA-Z0-9])){0,63}");
			}
			get_xn() {
				return this.cache.src_xn ??= /* @__PURE__ */ RegExp("xn--[a-z0-9\\-]{1,59}");
			}
			get_tld() {
				if (this.cache.tld) return this.cache.tld;
				let e = [...new Set(this.opts.tlds || [])].sort().reverse().join("|");
				return this.cache.tld = RegExp(`${e || "$#none#$"}|${this.get_xn().source}`), this.cache.tld;
			}
			get_domain_root() {
				return this.cache.src_domain_root ??= RegExp("(?:" + this.get_xn().source + `|${this.get_pseudo_letter().source}{1,63})`);
			}
			get_domain() {
				return this.cache.src_domain ??= RegExp("(?:" + this.get_xn().source + `|(?:${this.get_pseudo_letter().source})|(?:${this.get_pseudo_letter().source}(?:-|${this.get_pseudo_letter().source}){0,61}${this.get_pseudo_letter().source}))`);
			}
			get_url_host_port() {
				return this.cache.url_host_port ??= RegExp("(?:" + this.get_ipv6_url_host().source + `|(?:(?:(?:${this.get_domain().source})\\.){0,10}${this.get_domain().source}))` + this.get_port().source + this.get_host_terminator().source);
			}
			get_fuzzy_url_host_port() {
				return this.cache.fuzzy_url_host_port ??= RegExp("(?:" + (this.opts.fuzzyIP ? this.get_ipv4_addr().source + "|" : "") + `(?:(?:(?:${this.get_domain().source})\\.){1,10}(?:${this.get_tld().source})))` + this.get_host_terminator().source);
			}
			get_mail_host() {
				return this.cache.src_mail_host ??= RegExp("(?:" + this.get_ipv6_mail_host().source + `|(?:(?:(?:${this.get_domain().source})\\.){0,4}${this.get_domain().source}))` + this.get_host_terminator().source);
			}
			get_fuzzy_mail_host() {
				return this.cache.src_fuzzy_mail_host ??= RegExp("(?:" + this.get_ipv6_mail_host().source + `|(?:(?:(?:${this.get_domain().source})[.]){1,4}${this.get_domain_root().source}))` + this.get_host_terminator().source);
			}
			get_path_extra() {
				return this.cache.src_path_extra ??= /* @__PURE__ */ RegExp("");
			}
			get_fuzzy_mail_host_search() {
				return this.cache.mail_fuzzy_host_search ??= RegExp(`@${this.get_fuzzy_mail_host().source}`, "ig");
			}
			get_fuzzy_link_search() {
				return this.cache.link_fuzzy_search ??= RegExp(`(^|(?![.:/\\-_@])(?:[$+<=>^\`|\uff5c]|${this.src_ZPCc}))(?:(?![$+<=>^\`|\uff5c])${this.get_fuzzy_url_host_port().source}${this.get_path().source})`, "ig");
			}
			get_http_validator() {
				return this.cache.http_validator ??= RegExp("\\/\\/" + (this.opts.urlAuth ? this.get_auth().source : "") + this.get_url_host_port().source + this.get_path().source, "iy");
			}
			get_relative_proto_validator() {
				return this.cache.relative_proto_validator ??= RegExp((this.opts.urlAuth ? this.get_auth().source : "") + `(?:localhost|${this.get_ipv6_url_host().source}|(?:(?:${this.get_domain().source})[.]){1,10}${this.get_domain_root().source})` + this.get_port().source + this.get_host_terminator().source + this.get_path().source, "iy");
			}
			get_mail_name_validator() {
				return this.cache.mail_name_validator ??= RegExp(`(?:^|${this.get_text_separators().source}|"|\\(|${this.src_ZCc})(${this.get_mail_name().source})$`);
			}
			get_mailto_validator() {
				return this.cache.mailto_validator ??= RegExp(`${this.get_mail_name().source}@${this.get_mail_host().source}`, "iy");
			}
			get_schema_names() {
				return this.cache.schema_names ??= new RegExp((this.opts.schema_names || []).map((e) => this.escapeRE(e)).join("|"));
			}
			get_schema_search() {
				return this.cache.schema_search ??= RegExp(`(^|(?!_)(?:[><\uff5c]|${this.src_ZPCc}))(${this.get_schema_names().source})`, "ig");
			}
			get_schema_at_start() {
				return this.cache.schema_at_start ??= RegExp(`^${this.get_schema_search().source}`, "i");
			}
		}, c = {
			validate: (e, t, n) => {
				let r = n.re.get_http_validator();
				r.lastIndex = t;
				let i = r.exec(e);
				return i ? i[0].length : 0;
			},
			normalize: (e, t) => t.normalize(e)
		}, l = {
			"http:": c,
			"https:": c,
			"ftp:": c,
			"//": {
				validate: function(e, t, n) {
					let r = n.re.get_relative_proto_validator();
					r.lastIndex = t;
					let i = r.exec(e);
					return i ? t >= 3 && e[t - 3] === ":" || t >= 3 && e[t - 3] === "/" ? 0 : i[0].length : 0;
				},
				normalize: (e, t) => t.normalize(e)
			},
			"mailto:": {
				validate: function(e, t, n) {
					let r = n.re.get_mailto_validator();
					r.lastIndex = t;
					let i = r.exec(e);
					return i ? i[0].length : 0;
				},
				normalize: (e, t) => t.normalize(e)
			}
		}, u = "a:cdefgilmnoqrstuwxz|b:abdefghijmnorstvwyz|c:acdfghiklmnoruvwxyz|d:ejkmoz|e:cegrstu|f:ijkmor|g:abdefghilmnpqrstuwy|h:kmnrtu|i:delmnoqrst|j:emop|k:eghimnprwyz|l:abcikrstuvy|m:acdeghklmnopqrstuvwxyz|n:acefgilopruz|o:m|p:aefghklmnrstwy|q:a|r:eosuw|s:abcdeghijklmnortuvxyz|t:cdfghjklmnortvwz|u:agksyz|v:aceginu|w:fs|y:et|z:amw", d = "biz|com|edu|gov|net|org|pro|web|xxx|aero|asia|coop|info|museum|name|shop|рф", f = {
			fuzzyLink: !1,
			fuzzyEmail: !0,
			fuzzyIP: !1,
			"---": !1,
			tlds: o(),
			urlAuth: !1,
			maxLength: 1e4
		}, p = class {
			schema;
			index;
			lastIndex;
			raw;
			text;
			url;
			constructor(e, t, n, r) {
				let i = e.slice(n, r);
				this.schema = t.toLowerCase(), this.index = n, this.lastIndex = r, this.raw = i, this.text = i, this.url = i;
			}
		}, m = class {
			__opts__;
			__schemas__;
			re;
			constructor(e = {}) {
				let { rebuilder: t, ...n } = e;
				this.__opts__ = {
					...f,
					...n
				}, this.__schemas__ = { ...l }, this.re = t || new s(), this.re.set({
					...this.__opts__,
					schema_names: Object.keys(this.__schemas__)
				});
			}
			add(e, t = null) {
				if (!t) delete this.__schemas__[e];
				else {
					let n = {
						normalize: (e, t) => t.normalize(e),
						...t
					};
					this.__schemas__[e] = n;
				}
				return this.re.set({
					...this.__opts__,
					schema_names: Object.keys(this.__schemas__)
				}), this;
			}
			set(e = {}) {
				return this.__opts__ = {
					...this.__opts__,
					...e
				}, this.re.set({
					...this.__opts__,
					schema_names: Object.keys(this.__schemas__)
				}), this;
			}
			test(e) {
				if (!e.length) return !1;
				let t, n;
				for (n = this.re.get_schema_search(), n.lastIndex = 0; (t = n.exec(e)) !== null;) if (this.testSchemaAt(e, t[2], n.lastIndex)) return !0;
				if (this.__opts__.fuzzyLink && this.__schemas__["http:"] && (n = this.re.get_fuzzy_link_search(), n.lastIndex = 0, n.exec(e) !== null)) return !0;
				if (this.__opts__.fuzzyEmail && this.__schemas__["mailto:"] && e.indexOf("@") >= 0) {
					let n = this.re.get_fuzzy_mail_host_search(), r = this.re.get_mail_name_validator();
					for (n.lastIndex = 0; (t = n.exec(e)) !== null;) {
						let n = e.slice(Math.max(0, t.index - 65), t.index);
						if (r.test(n)) return !0;
					}
				}
				return !1;
			}
			testSchemaAt(e, t, n) {
				return this.__schemas__[t.toLowerCase()] ? this.__schemas__[t.toLowerCase()].validate(e.slice(0, n + this.__opts__.maxLength), n, this) : 0;
			}
			match(e) {
				let t = [], n = this.re.get_schema_search(), r, i, a, o, s, c, l = !1, u = !1, d = !1, f = 0;
				if (!e.length) return null;
				for (n.lastIndex = 0, this.__opts__.fuzzyLink && this.__schemas__["http:"] && (r = this.re.get_fuzzy_link_search(), r.lastIndex = 0), this.__opts__.fuzzyEmail && this.__schemas__["mailto:"] && (i = this.re.get_fuzzy_mail_host_search(), i.lastIndex = 0, a = this.re.get_mail_name_validator());;) {
					let m = Math.max(f - 1, 0);
					if (i && a && !d && (!s || s.index < f)) for (i.lastIndex < m && (i.lastIndex = m);;) {
						let t = i.exec(e);
						if (!t) {
							d = !0, s = void 0;
							break;
						}
						let n = a.exec(e.slice(Math.max(0, t.index - 65), t.index));
						if (n) {
							if (s = {
								schema: "mailto:",
								index: t.index - n[1].length,
								lastIndex: t.index + t[0].length
							}, s.index >= f) break;
							i.lastIndex < m && (i.lastIndex = m);
						}
					}
					if (r && !u && (!o || o.index < f)) for (r.lastIndex < m && (r.lastIndex = m);;) {
						let t = r.exec(e);
						if (!t) {
							u = !0, o = void 0;
							break;
						}
						if (o = {
							schema: "",
							index: t.index + t[1].length,
							lastIndex: t.index + t[0].length
						}, o.index >= f) break;
						r.lastIndex < m && (r.lastIndex = m);
					}
					let h = s;
					(!h || o && (o.index < h.index || o.index === h.index && o.lastIndex > h.lastIndex)) && (h = o);
					let g;
					if (!l) for (;;) {
						if (!c) {
							n.lastIndex < m && (n.lastIndex = m);
							let t = n.exec(e);
							if (!t) {
								l = !0;
								break;
							}
							c = {
								schema: t[2],
								index: t.index + t[1].length,
								lastIndex: t.index + t[0].length
							};
						}
						if (c.index < f) {
							c = void 0;
							continue;
						}
						if (h && c.index > h.index) break;
						let t = c;
						c = void 0;
						let r = this.testSchemaAt(e, t.schema, t.lastIndex);
						if (r) {
							g = {
								schema: t.schema,
								index: t.index,
								lastIndex: t.lastIndex + r
							};
							break;
						}
					}
					let _ = g;
					if ((!_ || s && (s.index < _.index || s.index === _.index && s.lastIndex > _.lastIndex)) && (_ = s), (!_ || o && (o.index < _.index || o.index === _.index && o.lastIndex > _.lastIndex)) && (_ = o), !_) break;
					_ === s ? s = void 0 : _ === o && (o = void 0);
					let v = new p(e, _.schema, _.index, _.lastIndex);
					v.schema ? this.__schemas__[v.schema].normalize(v, this) : this.normalize(v), t.push(v), f = _.lastIndex;
				}
				return t.length ? t : null;
			}
			matchAtStart(e) {
				if (!e.length) return null;
				let t = this.re.get_schema_at_start().exec(e);
				if (!t) return null;
				let n = this.testSchemaAt(e, t[2], t[0].length);
				if (!n) return null;
				let r = new p(e, t[2], t.index + t[1].length, t.index + t[0].length + n);
				return this.__schemas__[r.schema].normalize(r, this), r;
			}
			tlds(e, t = !1) {
				return e = Array.isArray(e) ? e : [e], t ? this.__opts__.tlds = this.__opts__.tlds.concat(e) : this.__opts__.tlds = e, this.re.set({
					...this.__opts__,
					schema_names: Object.keys(this.__schemas__)
				}), this;
			}
			normalize(e) {
				e.schema || (e.url = `http://${e.url}`), e.schema === "mailto:" && !/^mailto:/i.test(e.url) && (e.url = `mailto:${e.url}`);
			}
		};
	})))();
}
export { h as n, m as t };
