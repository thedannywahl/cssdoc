import { t as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/source-map-js@1.3.0/node_modules/source-map-js/lib/base64.js
var t = /* @__PURE__ */ e(((e) => {
	var t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".split("");
	e.encode = function(e) {
		if (0 <= e && e < t.length) return t[e];
		throw TypeError("Must be between 0 and 63: " + e);
	}, e.decode = function(e) {
		var t = 65, n = 90, r = 97, i = 122, a = 48;
		return t <= e && e <= n ? e - t : r <= e && e <= i ? e - r + 26 : a <= e && e <= 57 ? e - a + 52 : e == 43 ? 62 : e == 47 ? 63 : -1;
	};
})), n = /* @__PURE__ */ e(((e) => {
	var n = t(), r = 5, i = 1 << r, a = i - 1, o = i;
	function s(e) {
		return e < 0 ? (-e << 1) + 1 : e << 1;
	}
	function c(e) {
		var t = (e & 1) == 1, n = e >>> 1;
		return t ? -n : n;
	}
	e.encode = function(e) {
		var t = "", i, c = s(e);
		do
			i = c & a, c >>>= r, c > 0 && (i |= o), t += n.encode(i);
		while (c > 0);
		return t;
	}, e.decode = function(e, t, i) {
		var s = e.length, l = 0, u = 0, d, f;
		do {
			if (t >= s) throw Error("Expected more digits in base 64 VLQ value.");
			if (f = n.decode(e.charCodeAt(t++)), f === -1) throw Error("Invalid base64 digit: " + e.charAt(t - 1));
			d = !!(f & o), f &= a, l += f << u, u += r;
		} while (d);
		i.value = c(l), i.rest = t;
	};
})), r = /* @__PURE__ */ e(((e) => {
	e.getArg = function(e, t, n) {
		if (t in e) return e[t];
		if (arguments.length === 3) return n;
		throw Error("\"" + t + "\" is a required argument.");
	};
	var t = /^(?:([\w+\-.]+):)?\/\/(?:(\w+:\w+)@)?([\w.-]*)(?::(\d+))?(.*)$/, n = /^data:.+\,.+$/;
	function r(e) {
		var n = e.match(t);
		return n ? {
			scheme: n[1],
			auth: n[2],
			host: n[3],
			port: n[4],
			path: n[5]
		} : null;
	}
	e.urlParse = r;
	function i(e) {
		var t = "";
		return e.scheme && (t += e.scheme + ":"), t += "//", e.auth && (t += e.auth + "@"), e.host && (t += e.host), e.port && (t += ":" + e.port), e.path && (t += e.path), t;
	}
	e.urlGenerate = i;
	var a = 32;
	function o(e) {
		var t = [];
		return function(n) {
			for (var r = 0; r < t.length; r++) if (t[r].input === n) {
				var i = t[0];
				return t[0] = t[r], t[r] = i, t[0].result;
			}
			var o = e(n);
			return t.unshift({
				input: n,
				result: o
			}), t.length > a && t.pop(), o;
		};
	}
	var s = o(function(t) {
		var n = t, a = r(t);
		if (a) {
			if (!a.path) return t;
			n = a.path;
		}
		for (var o = e.isAbsolute(n), s = [], c = 0, l = 0;;) {
			if (c = l, l = n.indexOf("/", c), l === -1) {
				s.push(n.slice(c));
				break;
			}
			for (s.push(n.slice(c, l)); l < n.length && n[l] === "/";) l++;
		}
		for (var u, d = 0, l = s.length - 1; l >= 0; l--) u = s[l], u === "." ? s.splice(l, 1) : u === ".." ? d++ : d > 0 && (u === "" ? (s.splice(l + 1, d), d = 0) : (s.splice(l, 2), d--));
		return n = s.join("/"), n === "" && (n = o ? "/" : "."), a ? (a.path = n, i(a)) : n;
	});
	e.normalize = s;
	function c(e, t) {
		e === "" && (e = "."), t === "" && (t = ".");
		var a = r(t), o = r(e);
		if (o && (e = o.path || "/"), a && !a.scheme) return o && (a.scheme = o.scheme), i(a);
		if (a || t.match(n)) return t;
		if (o && !o.host && !o.path) return o.host = t, i(o);
		var c = t.charAt(0) === "/" ? t : s(e.replace(/\/+$/, "") + "/" + t);
		return o ? (o.path = c, i(o)) : c;
	}
	e.join = c, e.isAbsolute = function(e) {
		return e.charAt(0) === "/" || t.test(e);
	}, e.relative = function(e, t) {
		e === "" && (e = "."), e = e.replace(/\/$/, "");
		for (var n = 0; t.indexOf(e + "/") !== 0;) {
			var r = e.lastIndexOf("/");
			if (r < 0 || (e = e.slice(0, r), e.match(/^([^\/]+:\/)?\/*$/))) return t;
			++n;
		}
		return Array(n + 1).join("../") + t.substr(e.length + 1);
	};
	var l = (function() {
		return !("__proto__" in Object.create(null));
	})();
	function u(e) {
		return e;
	}
	function d(e) {
		return p(e) ? "$" + e : e;
	}
	e.toSetString = l ? u : d;
	function f(e) {
		return p(e) ? e.slice(1) : e;
	}
	e.fromSetString = l ? u : f;
	function p(e) {
		if (!e) return !1;
		var t = e.length;
		if (t < 9 || e.charCodeAt(t - 1) !== 95 || e.charCodeAt(t - 2) !== 95 || e.charCodeAt(t - 3) !== 111 || e.charCodeAt(t - 4) !== 116 || e.charCodeAt(t - 5) !== 111 || e.charCodeAt(t - 6) !== 114 || e.charCodeAt(t - 7) !== 112 || e.charCodeAt(t - 8) !== 95 || e.charCodeAt(t - 9) !== 95) return !1;
		for (var n = t - 10; n >= 0; n--) if (e.charCodeAt(n) !== 36) return !1;
		return !0;
	}
	e.compareByOriginalPositions = function(e, t, n) {
		var r = m(e.source, t.source);
		return r !== 0 || (r = e.originalLine - t.originalLine, r !== 0) || (r = e.originalColumn - t.originalColumn, r !== 0 || n) || (r = e.generatedColumn - t.generatedColumn, r !== 0) || (r = e.generatedLine - t.generatedLine, r !== 0) ? r : m(e.name, t.name);
	}, e.compareByOriginalPositionsNoSource = function(e, t, n) {
		var r = e.originalLine - t.originalLine;
		return r !== 0 || (r = e.originalColumn - t.originalColumn, r !== 0 || n) || (r = e.generatedColumn - t.generatedColumn, r !== 0) || (r = e.generatedLine - t.generatedLine, r !== 0) ? r : m(e.name, t.name);
	}, e.compareByGeneratedPositionsDeflated = function(e, t, n) {
		var r = e.generatedLine - t.generatedLine;
		return r !== 0 || (r = e.generatedColumn - t.generatedColumn, r !== 0 || n) || (r = m(e.source, t.source), r !== 0) || (r = e.originalLine - t.originalLine, r !== 0) || (r = e.originalColumn - t.originalColumn, r !== 0) ? r : m(e.name, t.name);
	}, e.compareByGeneratedPositionsDeflatedNoLine = function(e, t, n) {
		var r = e.generatedColumn - t.generatedColumn;
		return r !== 0 || n || (r = m(e.source, t.source), r !== 0) || (r = e.originalLine - t.originalLine, r !== 0) || (r = e.originalColumn - t.originalColumn, r !== 0) ? r : m(e.name, t.name);
	};
	function m(e, t) {
		return e === t ? 0 : e === null ? 1 : t === null ? -1 : e > t ? 1 : -1;
	}
	e.compareByGeneratedPositionsInflated = function(e, t) {
		var n = e.generatedLine - t.generatedLine;
		return n !== 0 || (n = e.generatedColumn - t.generatedColumn, n !== 0) || (n = m(e.source, t.source), n !== 0) || (n = e.originalLine - t.originalLine, n !== 0) || (n = e.originalColumn - t.originalColumn, n !== 0) ? n : m(e.name, t.name);
	}, e.parseSourceMapInput = function(e) {
		return JSON.parse(e.replace(/^\)]}'[^\n]*\n/, ""));
	}, e.computeSourceURL = function(e, t, n) {
		if (t ||= "", e && (e[e.length - 1] !== "/" && t[0] !== "/" && (e += "/"), t = e + t), n) {
			var a = r(n);
			if (!a) throw Error("sourceMapURL could not be parsed");
			if (a.path) {
				var o = a.path.lastIndexOf("/");
				o >= 0 && (a.path = a.path.substring(0, o + 1));
			}
			t = c(i(a), t);
		}
		return s(t);
	};
})), i = /* @__PURE__ */ e(((e) => {
	var t = r(), n = Object.prototype.hasOwnProperty, i = typeof Map < "u";
	function a() {
		this._array = [], this._set = i ? /* @__PURE__ */ new Map() : Object.create(null);
	}
	a.fromArray = function(e, t) {
		for (var n = new a(), r = 0, i = e.length; r < i; r++) n.add(e[r], t);
		return n;
	}, a.prototype.size = function() {
		return i ? this._set.size : Object.getOwnPropertyNames(this._set).length;
	}, a.prototype.add = function(e, r) {
		var a = i ? e : t.toSetString(e), o = i ? this.has(e) : n.call(this._set, a), s = this._array.length;
		(!o || r) && this._array.push(e), o || (i ? this._set.set(e, s) : this._set[a] = s);
	}, a.prototype.has = function(e) {
		if (i) return this._set.has(e);
		var r = t.toSetString(e);
		return n.call(this._set, r);
	}, a.prototype.indexOf = function(e) {
		if (i) {
			var r = this._set.get(e);
			if (r >= 0) return r;
		} else {
			var a = t.toSetString(e);
			if (n.call(this._set, a)) return this._set[a];
		}
		throw Error("\"" + e + "\" is not in the set.");
	}, a.prototype.at = function(e) {
		if (e >= 0 && e < this._array.length) return this._array[e];
		throw Error("No element indexed by " + e);
	}, a.prototype.toArray = function() {
		return this._array.slice();
	}, e.ArraySet = a;
})), a = /* @__PURE__ */ e(((e) => {
	var t = r();
	function n(e, n) {
		var r = e.generatedLine, i = n.generatedLine, a = e.generatedColumn, o = n.generatedColumn;
		return i > r || i == r && o >= a || t.compareByGeneratedPositionsInflated(e, n) <= 0;
	}
	function i() {
		this._array = [], this._sorted = !0, this._last = {
			generatedLine: -1,
			generatedColumn: 0
		};
	}
	i.prototype.unsortedForEach = function(e, t) {
		this._array.forEach(e, t);
	}, i.prototype.add = function(e) {
		n(this._last, e) ? (this._last = e, this._array.push(e)) : (this._sorted = !1, this._array.push(e));
	}, i.prototype.toArray = function() {
		return this._sorted ||= (this._array.sort(t.compareByGeneratedPositionsInflated), !0), this._array;
	}, e.MappingList = i;
})), o = /* @__PURE__ */ e(((e) => {
	var t = n(), o = r(), s = i().ArraySet, c = a().MappingList;
	function l(e) {
		e ||= {}, this._file = o.getArg(e, "file", null), this._sourceRoot = o.getArg(e, "sourceRoot", null), this._skipValidation = o.getArg(e, "skipValidation", !1), this._ignoreInvalidMapping = o.getArg(e, "ignoreInvalidMapping", !1), this._sources = new s(), this._names = new s(), this._mappings = new c(), this._sourcesContents = null, this._ignoredSources = null, this._fromSourceMapContents = null;
	}
	l.prototype._version = 3, l.fromSourceMap = function(e, t) {
		var n = e.sourceRoot, r = new l(Object.assign(t || {}, {
			file: e.file,
			sourceRoot: n
		}));
		e.eachMapping(function(e) {
			var t = { generated: {
				line: e.generatedLine,
				column: e.generatedColumn
			} };
			e.source != null && (t.source = e.source, n != null && (t.source = o.relative(n, t.source)), t.original = {
				line: e.originalLine,
				column: e.originalColumn
			}, e.name != null && (t.name = e.name)), r.addMapping(t);
		});
		var i = [];
		(e.ignoreList || []).forEach(function(e) {
			i[e] = !0;
		});
		var a = Object.create(null);
		return e.sources.forEach(function(t, s) {
			var c = t;
			n != null && (c = o.relative(n, t)), r._sources.has(c) || r._sources.add(c);
			var l = e.sourceContentFor(t, !0);
			if (l != null && r.setSourceContent(t, l), i[s] && r._setIgnored(c), n != null) {
				var u = o.toSetString(c);
				l == null && Object.prototype.hasOwnProperty.call(a, u) || (a[u] = l ?? null);
			}
		}), n != null && (r._fromSourceMapContents = a), r;
	}, l.prototype.addMapping = function(e) {
		var t = o.getArg(e, "generated"), n = o.getArg(e, "original", null), r = o.getArg(e, "source", null), i = o.getArg(e, "name", null);
		(this._skipValidation || this._validateMapping(t, n, r, i) !== !1) && (r != null && (r = String(r), this._sources.has(r) || this._sources.add(r)), i != null && (i = String(i), this._names.has(i) || this._names.add(i)), this._mappings.add({
			generatedLine: t.line,
			generatedColumn: t.column,
			originalLine: n != null && n.line,
			originalColumn: n != null && n.column,
			source: r,
			name: i
		}));
	}, l.prototype.setSourceContent = function(e, t) {
		this._fromSourceMapContents = null;
		var n = e;
		this._sourceRoot != null && (n = o.relative(this._sourceRoot, n)), t == null ? this._sourcesContents && (delete this._sourcesContents[o.toSetString(n)], Object.keys(this._sourcesContents).length === 0 && (this._sourcesContents = null)) : (this._sourcesContents ||= Object.create(null), this._sourcesContents[o.toSetString(n)] = t);
	}, l.prototype._setIgnored = function(e) {
		this._ignoredSources ||= Object.create(null), this._ignoredSources[o.toSetString(e)] = !0;
	}, l.prototype.applySourceMap = function(e, t, n) {
		this._fromSourceMapContents = null;
		var r = t;
		if (t == null) {
			if (e.file == null) throw Error("SourceMapGenerator.prototype.applySourceMap requires either an explicit source file, or the source map's \"file\" property. Both were omitted.");
			r = e.file;
		}
		var i = this._sourceRoot;
		i != null && (r = o.relative(i, r));
		var a = new s(), c = new s();
		this._mappings.unsortedForEach(function(t) {
			if (t.source === r && t.originalLine != null) {
				var s = e.originalPositionFor({
					line: t.originalLine,
					column: t.originalColumn
				});
				s.source != null && (t.source = s.source, n != null && (t.source = o.join(n, t.source)), i != null && (t.source = o.relative(i, t.source)), t.originalLine = s.line, t.originalColumn = s.column, s.name != null && (t.name = s.name));
			}
			var l = t.source;
			l != null && !a.has(l) && a.add(l);
			var u = t.name;
			u != null && !c.has(u) && c.add(u);
		}, this), this._sources = a, this._names = c, e.sources.forEach(function(t) {
			var r = e.sourceContentFor(t, !0);
			r != null && (n != null && (t = o.join(n, t)), i != null && (t = o.relative(i, t)), this.setSourceContent(t, r));
		}, this);
	}, l.prototype._validateMapping = function(e, t, n, r) {
		if (t && typeof t.line != "number" && typeof t.column != "number") {
			var i = "original.line and original.column are not numbers -- you probably meant to omit the original mapping entirely and only map the generated position. If so, pass null for the original mapping instead of an object with empty or null values.";
			if (this._ignoreInvalidMapping) return typeof console < "u" && console.warn && console.warn(i), !1;
			throw Error(i);
		}
		if (!(e && "line" in e && "column" in e && e.line > 0 && e.column >= 0 && !t && !n && !r) && !(e && "line" in e && "column" in e && t && "line" in t && "column" in t && e.line > 0 && e.column >= 0 && t.line > 0 && t.column >= 0 && n)) {
			var i = "Invalid mapping: " + JSON.stringify({
				generated: e,
				source: n,
				original: t,
				name: r
			});
			if (this._ignoreInvalidMapping) return typeof console < "u" && console.warn && console.warn(i), !1;
			throw Error(i);
		}
	}, l.prototype._serializeMappings = function() {
		for (var e = 0, n = 1, r = 0, i = 0, a = 0, s = 0, c = "", l, u, d, f, p = this._mappings.toArray(), m = 0, h = p.length; m < h; m++) {
			if (u = p[m], l = "", u.generatedLine !== n) {
				e = 0;
				var g = u.generatedLine - n;
				l += g === 1 ? ";" : ";".repeat(g), n = u.generatedLine;
			} else if (m > 0) {
				if (!o.compareByGeneratedPositionsInflated(u, p[m - 1])) continue;
				l += ",";
			}
			l += t.encode(u.generatedColumn - e), e = u.generatedColumn, u.source != null && (f = this._sources.indexOf(u.source), l += t.encode(f - s), s = f, l += t.encode(u.originalLine - 1 - i), i = u.originalLine - 1, l += t.encode(u.originalColumn - r), r = u.originalColumn, u.name != null && (d = this._names.indexOf(u.name), l += t.encode(d - a), a = d)), c += l;
		}
		return c;
	}, l.prototype._generateSourcesContent = function(e, t) {
		return e.map(function(e) {
			if (!this._sourcesContents) return null;
			var n = this._fromSourceMapContents;
			if (n) {
				var r = o.toSetString(e);
				if (Object.prototype.hasOwnProperty.call(n, r)) return n[r];
			}
			t != null && (e = o.relative(t, e));
			var i = o.toSetString(e);
			return Object.prototype.hasOwnProperty.call(this._sourcesContents, i) ? this._sourcesContents[i] : null;
		}, this);
	}, l.prototype._generateIgnoreList = function(e) {
		var t = [];
		if (!this._ignoredSources) return t;
		for (var n = 0; n < e.length; n++) o.toSetString(e[n]) in this._ignoredSources && t.push(n);
		return t;
	}, l.prototype.toJSON = function() {
		var e = {
			version: this._version,
			sources: this._sources.toArray(),
			names: this._names.toArray(),
			mappings: this._serializeMappings()
		};
		if (this._file != null && (e.file = this._file), this._sourceRoot != null && (e.sourceRoot = this._sourceRoot), this._sourcesContents && (e.sourcesContent = this._generateSourcesContent(e.sources, e.sourceRoot)), this._ignoredSources) {
			var t = this._generateIgnoreList(e.sources);
			t.length > 0 && (e.ignoreList = t);
		}
		return e;
	}, l.prototype.toString = function() {
		return JSON.stringify(this.toJSON());
	}, e.SourceMapGenerator = l;
}));
export { o as t };
