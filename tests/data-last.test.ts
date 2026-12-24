import { describe, expect, it } from "@effect/vitest";
import * as Function from "effect/Function";
import * as Result from "effect/Result";

import {
  encodeQueryItem,
  filterQuery,
  isEqual,
  isSamePath,
  withBase,
  withFragment,
  withHost,
  withPort,
  withProtocol,
  withQuery,
  withoutBase,
} from "../src";

const keep = (key: string) => key !== "b";

describe("data-last forms", () => {
  it("withBase", () => {
    expect(withBase("/foo", "/api")).toBe("/api/foo");
    expect(Function.pipe("/foo", withBase("/api"))).toBe("/api/foo");
    expect(Function.pipe("//host/x", withBase("/", { allowProtocolRelative: true }))).toBe(
      "//host/x"
    );
  });

  it("withoutBase", () => {
    expect(withoutBase("/api/foo", "/api")).toBe("/foo");
    expect(Function.pipe("/api/foo", withoutBase("/api"))).toBe("/foo");
  });

  it("withQuery", () => {
    expect(withQuery("/foo", { a: "1" })).toBe("/foo?a=1");
    expect(Function.pipe("/foo", withQuery({ a: "1" }))).toBe("/foo?a=1");
  });

  it("filterQuery", () => {
    const input = "/x?a=1&b=2";

    expect(filterQuery(input, keep)).toBe("/x?a=1");
    expect(Function.pipe(input, filterQuery(keep))).toBe("/x?a=1");
  });

  it("withFragment", () => {
    expect(withFragment("/foo", "bar")).toBe("/foo#bar");
    expect(Function.pipe("/foo", withFragment("bar"))).toBe("/foo#bar");
  });

  it("withHost", () => {
    expect(withHost("http://a.com/x", "b.com")).toBe("http://b.com/x");
    expect(Function.pipe("http://a.com/x", withHost("b.com"))).toBe("http://b.com/x");
  });

  it("withPort", () => {
    expect(withPort("http://a.com/x", 8080)).toStrictEqual(Result.succeed("http://a.com:8080/x"));
    expect(Function.pipe("http://a.com/x", withPort(8080))).toStrictEqual(
      Result.succeed("http://a.com:8080/x")
    );
  });

  it("withProtocol", () => {
    expect(withProtocol("http://a.com", "https://")).toBe("https://a.com");
    expect(Function.pipe("http://a.com", withProtocol("https://"))).toBe("https://a.com");
  });

  it("isSamePath", () => {
    expect(isSamePath("/foo/", "/foo")).toBe(true);
    expect(Function.pipe("/foo/", isSamePath("/foo"))).toBe(true);
    expect(Function.pipe("foo", isSamePath("/foo"))).toBe(false);
  });

  it("isEqual", () => {
    expect(isEqual("foo", "/foo")).toBe(true);
    expect(Function.pipe("foo", isEqual("/foo"))).toBe(true);
    expect(Function.pipe("foo", isEqual("/foo", { leadingSlash: true }))).toBe(false);
    expect(isEqual("foo", "/foo", { leadingSlash: true })).toBe(false);
  });

  it("encodeQueryItem", () => {
    const absent = undefined;

    expect(encodeQueryItem("k", ["a", "b"])).toBe("k=a&k=b");
    expect(Function.pipe("k", encodeQueryItem(["a", "b"]))).toBe("k=a&k=b");
    expect(encodeQueryItem("k", absent)).toBe("");
    expect(Function.pipe("k", encodeQueryItem(absent))).toBe("");
  });
});
