import { n as e, r as t } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/lib/decode.mjs
function n(e) {
	let t = i[e];
	if (t) return t;
	t = i[e] = [];
	for (let e = 0; e < 128; e++) {
		let n = String.fromCharCode(e);
		t.push(n);
	}
	for (let n = 0; n < e.length; n++) {
		let r = e.charCodeAt(n);
		t[r] = "%" + ("0" + r.toString(16).toUpperCase()).slice(-2);
	}
	return t;
}
function r(e, t) {
	typeof t != "string" && (t = r.defaultChars);
	let i = n(t);
	return e.replace(/(%[a-f0-9]{2})+/gi, function(e) {
		let t = "";
		for (let n = 0, r = e.length; n < r; n += 3) {
			let a = parseInt(e.slice(n + 1, n + 3), 16);
			if (a < 128) t += i[a];
			else {
				if ((a & 224) == 192 && n + 3 < r) {
					let r = parseInt(e.slice(n + 4, n + 6), 16);
					if ((r & 192) == 128) {
						let e = a << 6 & 1984 | r & 63;
						t += e < 128 ? "��" : String.fromCharCode(e), n += 3;
						continue;
					}
				}
				if ((a & 240) == 224 && n + 6 < r) {
					let r = parseInt(e.slice(n + 4, n + 6), 16), i = parseInt(e.slice(n + 7, n + 9), 16);
					if ((r & 192) == 128 && (i & 192) == 128) {
						let e = a << 12 & 61440 | r << 6 & 4032 | i & 63;
						t += e < 2048 || e >= 55296 && e <= 57343 ? "���" : String.fromCharCode(e), n += 6;
						continue;
					}
				}
				if ((a & 248) == 240 && n + 9 < r) {
					let r = parseInt(e.slice(n + 4, n + 6), 16), i = parseInt(e.slice(n + 7, n + 9), 16), o = parseInt(e.slice(n + 10, n + 12), 16);
					if ((r & 192) == 128 && (i & 192) == 128 && (o & 192) == 128) {
						let e = a << 18 & 1835008 | r << 12 & 258048 | i << 6 & 4032 | o & 63;
						e < 65536 || e > 1114111 ? t += "����" : (e -= 65536, t += String.fromCharCode(55296 + (e >> 10), 56320 + (e & 1023))), n += 9;
						continue;
					}
				}
				t += "�";
			}
		}
		return t;
	});
}
var i;
function a() {
	return (a = e((() => {
		i = {}, r.defaultChars = ";/?:@&=+$,#", r.componentChars = "";
	})))();
}
// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/lib/encode.mjs
function o(e) {
	let t = c[e];
	if (t) return t;
	t = c[e] = [];
	for (let e = 0; e < 128; e++) {
		let n = String.fromCharCode(e);
		/^[0-9a-z]$/i.test(n) ? t.push(n) : t.push("%" + ("0" + e.toString(16).toUpperCase()).slice(-2));
	}
	for (let n = 0; n < e.length; n++) t[e.charCodeAt(n)] = e[n];
	return t;
}
function s(e, t, n) {
	typeof t != "string" && (n = t, t = s.defaultChars), n === void 0 && (n = !0);
	let r = o(t), i = "";
	for (let t = 0, a = e.length; t < a; t++) {
		let o = e.charCodeAt(t);
		if (n && o === 37 && t + 2 < a && /^[0-9a-f]{2}$/i.test(e.slice(t + 1, t + 3))) i += e.slice(t, t + 3), t += 2;
		else if (o < 128) i += r[o];
		else if (o >= 55296 && o <= 57343) {
			if (o >= 55296 && o <= 56319 && t + 1 < a) {
				let n = e.charCodeAt(t + 1);
				if (n >= 56320 && n <= 57343) {
					i += encodeURIComponent(e[t] + e[t + 1]), t++;
					continue;
				}
			}
			i += "%EF%BF%BD";
		} else i += encodeURIComponent(e[t]);
	}
	return i;
}
var c;
function l() {
	return (l = e((() => {
		c = {}, s.defaultChars = ";/?:@&=+$,-_.!~*'()#", s.componentChars = "-_.!~*'()";
	})))();
}
// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/lib/format.mjs
function u(e) {
	let t = "";
	return t += e.protocol || "", t += e.slashes ? "//" : "", t += e.auth ? e.auth + "@" : "", e.hostname && e.hostname.indexOf(":") !== -1 ? t += "[" + e.hostname + "]" : t += e.hostname || "", t += e.port ? ":" + e.port : "", t += e.pathname || "", t += e.search || "", t += e.hash || "";
}
function d() {
	return (d = e((() => {})))();
}
// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/lib/parse.mjs
function f() {
	this.protocol = null, this.slashes = null, this.auth = null, this.port = null, this.hostname = null, this.hash = null, this.search = null, this.pathname = null;
}
function p(e, t) {
	if (e && e instanceof f) return e;
	let n = new f();
	return n.parse(e, t), n;
}
var m, h, g, _, v, y, b, x, S, C, w, T;
function E() {
	return (E = e((() => {
		m = /^([a-z0-9.+-]+:)/i, h = /:[0-9]*$/, g = /^(\/\/?(?!\/)[^\?\s]*)(\?[^\s]*)?$/, _ = [
			"{",
			"}",
			"|",
			"\\",
			"^",
			"`",
			"<",
			">",
			"\"",
			"`",
			" ",
			"\r",
			"\n",
			"	"
		], v = ["'"].concat(_), y = [
			"%",
			"/",
			"?",
			";",
			"#"
		].concat(v), b = [
			"/",
			"?",
			"#"
		], x = 255, S = /^[+a-z0-9A-Z_-]{0,63}$/, C = /^([+a-z0-9A-Z_-]{0,63})(.*)$/, w = {
			javascript: !0,
			"javascript:": !0
		}, T = {
			http: !0,
			https: !0,
			ftp: !0,
			gopher: !0,
			file: !0,
			"http:": !0,
			"https:": !0,
			"ftp:": !0,
			"gopher:": !0,
			"file:": !0
		}, f.prototype.parse = function(e, t) {
			let n, r, i, a = e;
			if (a = a.trim(), !t && e.split("#").length === 1) {
				let e = g.exec(a);
				if (e) return this.pathname = e[1], e[2] && (this.search = e[2]), this;
			}
			let o = m.exec(a);
			if (o && (o = o[0], n = o.toLowerCase(), this.protocol = o, a = a.substr(o.length)), (t || o || a.match(/^\/\/[^@\/]+@[^@\/]+/)) && (i = a.substr(0, 2) === "//", i && !(o && w[o]) && (a = a.substr(2), this.slashes = !0)), !w[o] && (i || o && !T[o])) {
				let e = -1;
				for (let t = 0; t < b.length; t++) r = a.indexOf(b[t]), r !== -1 && (e === -1 || r < e) && (e = r);
				let t, n;
				n = e === -1 ? a.lastIndexOf("@") : a.lastIndexOf("@", e), n !== -1 && (t = a.slice(0, n), a = a.slice(n + 1), this.auth = t), e = -1;
				for (let t = 0; t < y.length; t++) r = a.indexOf(y[t]), r !== -1 && (e === -1 || r < e) && (e = r);
				e === -1 && (e = a.length), a[e - 1] === ":" && e--;
				let i = a.slice(0, e);
				a = a.slice(e), this.parseHost(i), this.hostname = this.hostname || "";
				let o = this.hostname[0] === "[" && this.hostname[this.hostname.length - 1] === "]";
				if (!o) {
					let e = this.hostname.split(/\./);
					for (let t = 0, n = e.length; t < n; t++) {
						let n = e[t];
						if (n && !n.match(S)) {
							let r = "";
							for (let e = 0, t = n.length; e < t; e++) n.charCodeAt(e) > 127 ? r += "x" : r += n[e];
							if (!r.match(S)) {
								let r = e.slice(0, t), i = e.slice(t + 1), o = n.match(C);
								o && (r.push(o[1]), i.unshift(o[2])), i.length && (a = i.join(".") + a), this.hostname = r.join(".");
								break;
							}
						}
					}
				}
				this.hostname.length > x && (this.hostname = ""), o && (this.hostname = this.hostname.substr(1, this.hostname.length - 2));
			}
			let s = a.indexOf("#");
			s !== -1 && (this.hash = a.substr(s), a = a.slice(0, s));
			let c = a.indexOf("?");
			return c !== -1 && (this.search = a.substr(c), a = a.slice(0, c)), a && (this.pathname = a), T[n] && this.hostname && !this.pathname && (this.pathname = ""), this;
		}, f.prototype.parseHost = function(e) {
			let t = h.exec(e);
			t && (t = t[0], t !== ":" && (this.port = t.substr(1)), e = e.substr(0, e.length - t.length)), e && (this.hostname = e);
		};
	})))();
}
// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/index.mjs
var D = /* @__PURE__ */ t({
	decode: () => r,
	encode: () => s,
	format: () => u,
	parse: () => p
});
function O() {
	return (O = e((() => {
		a(), l(), E();
	})))();
}
export { u as a, l as c, p as i, r as l, D as n, d as o, E as r, s, O as t, a as u };
