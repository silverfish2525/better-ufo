import { describe, expect, it } from "@effect/vitest";
import * as Option from "effect/Option";
import * as Record from "effect/Record";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";

import * as U from "../src";

const picker = (seed: number) => {
  let state = seed;

  return (items: readonly string[]) => {
    state = (state * 16_807) % 2_147_483_647;

    return items[state % items.length] ?? "";
  };
};

const controls = ["", "\t", "\n", "\r", "\u0001", " ", "\u001F"];
const base = "https://base.example/dir/";

const values = () => {
  const pick = picker(9321);

  return Array.from({ length: 500 }, () =>
    Array.from({ length: 8 }, () =>
      pick([
        ...controls,
        "/",
        "\\",
        "//",
        "..",
        ".",
        "%2e",
        "%2F",
        "https:",
        ":",
        "?",
        "#",
        "é",
        "@",
        "test",
        "%",
        "=",
      ])
    ).join("")
  );
};

// The README excludes browser rewrites such as http:example.com from host parsing.
const authorities = function* () {
  const pick = picker(9147);

  for (let i = 0; i < 6000; i += 1) {
    const scheme = pick(["http", "HTTPS", "ws", "wss", "ftp"]);
    const slashes = Array.from({ length: i % 12 }, () => pick(["/", "\\"])).join("");
    const auth = pick(["", "user:p@", "u@a:b@", "x%2Fy@"]);

    const host = pick(["Example.COM", "127.1", "[::1]", "müller.de", "%61.example", "0x7f000001"]);

    const raw = `${scheme}:${slashes}${auth}${host}${pick(["", ":80", ":443", ":8080"])}${pick(["/a//b", "\\path", "/%2F%23?x=%26#f", "/"])}`;
    const at = i % raw.length;
    const input = raw.slice(0, at) + pick(controls) + raw.slice(at);
    const native = URL.parse(input);

    if (native === null) {
      continue;
    }

    yield { input, native, authority: slashes.length >= 2 };
  }
};

const relativeBase = (value: string) => (U.hasProtocol(value) ? [] : [U.withBase(value, "/dir")]);

describe("web URL edits preserve the destination", () => {
  it("keeps the browser host and origin for web authorities", () => {
    const urls = [...authorities()].filter(({ authority }) => authority);

    for (const { input, native } of urls) {
      const parsed = U.parseURL(input);

      expect(
        Option.map(parsed.host, (h) => new URL(`${native.protocol}//${h}`).host)
      ).toStrictEqual(Option.some(native.host));

      expect(URL.parse(U.normalizeURL(input))?.origin).toBe(native.origin);
    }

    expect(urls.length).toBeGreaterThanOrEqual(3000);
  });

  it("preserves the origin with zero or more slashes after a web scheme", () => {
    for (const { input, native } of authorities()) {
      const edits = [
        U.cleanDoubleSlashes(input),
        U.withQuery(input, { x: "1" }),
        U.withFragment(input, "x"),
        U.withoutFragment(input),
        U.withTrailingSlash(input),
        U.withoutTrailingSlash(input),
      ];

      expect(edits.filter((edit) => URL.parse(edit)?.origin !== native.origin)).toStrictEqual([]);
    }
  });

  it("keeps a path on the base origin", () => {
    for (const value of values()) {
      const path = `/dir/${value}`;

      const outputs = [
        ...relativeBase(value),
        U.joinURL("/", value),
        U.joinRelativeURL("/dir", value),
        U.resolveURL("/", value),
        U.withoutBase(path, "/dir"),
        U.withoutHost(path),
        U.withoutProtocol(path),
        Result.getOrElse(U.withPathParameters("/{value}", { value }), () => "/"),
      ];

      expect(
        outputs.filter((output) => URL.parse(output, base)?.origin !== "https://base.example")
      ).toStrictEqual([]);
    }
  });

  it("a parameter cannot add segments or change the host or scheme", () => {
    for (const value of values()) {
      const template = "https://base.example/a/{value}/b";
      const result = U.withPathParameters(template, { value });

      expect(
        Result.match(result, {
          onFailure: Schema.is(U.PathTraversal),
          onSuccess: (path) => {
            const url = new URL(path);

            return [
              url.origin === new URL(template).origin,
              url.pathname.split("/").length === 4,
            ].every(Boolean);
          },
        })
      ).toBe(true);
    }
  });

  it("recognizes script protocols wherever browsers skip controls", () => {
    const pick = picker(522);

    for (const scheme of ["javascript", "vbscript", "data", "blob"]) {
      const raw = `${scheme}:text`;

      for (let i = 0; i <= raw.length; i += 1) {
        for (const control of controls) {
          const text = raw
            .split("")
            .map((c) => pick([c, c.toUpperCase()]))
            .join("");

          const input = text.slice(0, i) + control + text.slice(i);

          expect(U.isScriptProtocol(input)).toBe(new URL(input, base).protocol === `${scheme}:`);
        }
      }
    }
  });

  it("drops prototype keys and preserves query entries on a round trip", () => {
    for (const value of values()) {
      const query = U.parseQuery(`__proto__=x&constructor=x&prototype=x&toString=ok&v=${value}`);

      expect(Object.getPrototypeOf(query)).toBeNull();
      expect(Record.keys(query)).toStrictEqual(["toString", "v"]);
      expect(U.parseQuery(U.stringifyQuery(query))).toStrictEqual(query);
    }
  });
});

const operations = {
  cleanDoubleSlashes: U.cleanDoubleSlashes,
  decode: U.decode,
  decodePath: U.decodePath,
  decodeQueryKey: U.decodeQueryKey,
  decodeQueryValue: U.decodeQueryValue,
  encode: U.encode,
  encodeHash: U.encodeHash,
  encodeHost: U.encodeHost,
  encodeParam: U.encodeParam,
  encodePath: U.encodePath,
  encodeQueryKey: U.encodeQueryKey,
  encodeQueryValue: U.encodeQueryValue,
  getQuery: U.getQuery,
  hasLeadingSlash: U.hasLeadingSlash,
  hasProtocol: U.hasProtocol,
  hasTrailingSlash: U.hasTrailingSlash,
  isEmptyURL: U.isEmptyURL,
  isNonEmptyURL: U.isNonEmptyURL,
  isRelative: U.isRelative,
  isScriptProtocol: U.isScriptProtocol,
  isSpecialScheme: U.isSpecialScheme,
  normalizeURL: U.normalizeURL,
  parseAuth: U.parseAuth,
  parseFilename: U.parseFilename,
  parseHost: U.parseHost,
  parsePath: U.parsePath,
  parseQuery: U.parseQuery,
  parseURL: U.parseURL,
  toURL: U.toURL,
  withHttp: U.withHttp,
  withHttps: U.withHttps,
  withLeadingSlash: U.withLeadingSlash,
  withTrailingSlash: U.withTrailingSlash,
  withoutAuth: U.withoutAuth,
  withoutFragment: U.withoutFragment,
  withoutHost: U.withoutHost,
  withoutLeadingSlash: U.withoutLeadingSlash,
  withoutPort: U.withoutPort,
  withoutProtocol: U.withoutProtocol,
  withoutQuery: U.withoutQuery,
  withoutTrailingSlash: U.withoutTrailingSlash,
  encodeQueryItem: (text: string) => U.encodeQueryItem("x", text),
  filterQuery: (text: string) => U.filterQuery(text, () => true),
  isEqual: (text: string) => U.isEqual(text, "/"),
  isSamePath: (text: string) => U.isSamePath(text, "/"),
  joinRelativeURL: (text: string) => U.joinRelativeURL("/", text),
  joinURL: (text: string) => U.joinURL("/", text),
  resolveURL: (text: string) => U.resolveURL("/", text),
  stringifyParsedURL: (text: string) => U.stringifyParsedURL({ pathname: text }),
  stringifyQuery: (text: string) => U.stringifyQuery({ x: text }),
  withBase: (text: string) => U.withBase(text, "/dir"),
  withFragment: (text: string) => U.withFragment(text, "f"),
  withHost: (text: string) => U.withHost(text, "a"),
  withPathParameters: (text: string) => U.withPathParameters(text, { a: "x" }),
  withPort: (text: string) => U.withPort(text, 80),
  withProtocol: (text: string) => U.withProtocol(text, "https:"),
  withQuery: (text: string) => U.withQuery(text, { x: "1" }),
  withoutBase: (text: string) => U.withoutBase(text, "/dir"),
};

const best = (name: keyof typeof operations, text: string) => {
  const measure = () => {
    const start = performance.now();
    operations[name](text);

    return performance.now() - start;
  };

  return Math.min(measure(), measure(), measure());
};

describe("processing repeated URL text stays fast", () => {
  it.each([
    "a",
    "/",
    "\\",
    ".",
    "../",
    "%",
    "%2",
    "%25",
    "@",
    ":",
    "?",
    "&",
    "=",
    "#",
    "[",
    "{",
    "{a}",
    "é",
    "a.",
    "\t",
    " ",
  ])("bounds growth for %j", (unit) => {
    const long = unit.repeat(Math.ceil(80_000 / unit.length)).slice(0, 80_000);
    const short = long.slice(0, 20_000);

    for (const name of Record.keys(operations)) {
      const small = best(name, short);

      expect(best(name, long)).toBeLessThanOrEqual(Math.max(40, 12 * small));
    }
  });
});
