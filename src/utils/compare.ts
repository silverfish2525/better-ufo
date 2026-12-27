import * as Array from "effect/Array";
import * as Predicate from "effect/Predicate";

import type { IsEqualResult, NoOptions } from "../_types";
import * as DataLast from "./_data-last";
import * as Normalize from "./normalize";
import * as Slash from "./slash";

/** Each option makes the comparison strict about one difference. */
export interface CompareURLOptions {
  /** `/a b` and `/a%20b` are different. */
  encoding?: boolean;
  /** `a` and `/a` are different. */
  leadingSlash?: boolean;
  /** `/a` and `/a/` are different. */
  trailingSlash?: boolean;
}

const canonical = (url: string, options: CompareURLOptions): string => {
  const encoded = options.encoding === true ? url : Normalize.normalizeURL(url);

  const trailing =
    options.trailingSlash === true ? encoded : Slash.withoutTrailingSlash(encoded, true);

  return options.leadingSlash === true ? trailing : Slash.withLeadingSlash(trailing);
};

const equalURLs = (a: string, b: string, options: CompareURLOptions = {}): boolean =>
  a === b || canonical(a, options) === canonical(b, options);

const samePath = (a: string, b: string): boolean => equalURLs(a, b, { leadingSlash: true });

// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- The rule wants `options?` in the pipe form, but then `isEqual(a, undefined)` has the type of a function.
export function isEqual<const B extends string>(
  b: B
): <const A extends string>(a: A) => IsEqualResult<A, B, NoOptions>;
export function isEqual<const B extends string, const Options extends CompareURLOptions>(
  b: B,
  options: Options
): <const A extends string>(a: A) => IsEqualResult<A, B, Options>;
export function isEqual(b: string): (a: string) => boolean;
/**
 * Checks if two URLs mean the same. Differences in encoding and in the slashes around the path do
 * not count, unless an option makes them count.
 *
 * An encoded delimiter is not the delimiter: `/a%2Fb` and `/a/b` are different.
 *
 * @example
 *
 * ```js
 * isEqual("/foo bar", "foo%20bar/"); // true
 * isEqual("/foo/?a=1", "/foo?a=1"); // true
 * isEqual("/foo", "foo", { leadingSlash: true }); // false
 * ```
 *
 * @group checks
 */
export function isEqual<
  const A extends string,
  const B extends string,
  const Options extends CompareURLOptions = NoOptions,
>(a: A, b: B, options?: Options): IsEqualResult<A, B, Options>;
export function isEqual(a: string, b: string, options?: CompareURLOptions): boolean;
export function isEqual(
  aOrB: string,
  ...rest: readonly [bOrOptions?: string | CompareURLOptions, options?: CompareURLOptions]
): boolean | ((a: string) => boolean) {
  const [bOrOptions, options] = rest;

  if (Predicate.isString(bOrOptions)) {
    return equalURLs(aOrB, bOrOptions, options);
  }

  // JavaScript can pass a missing URL, and a returned function would be truthy.
  if (Array.isReadonlyArrayNonEmpty(rest) && !Predicate.isObject(bOrOptions)) {
    return false;
  }

  return (a) => equalURLs(a, aOrB, bOrOptions);
}

export function isSamePath<const B extends string>(
  b: B
): <const A extends string>(a: A) => IsEqualResult<A, B, { leadingSlash: true }>;
export function isSamePath(b: string): (a: string) => boolean;
/**
 * `isEqual`, with a leading slash that counts.
 *
 * @example
 *
 * ```js
 * isSamePath("/foo", "/foo/"); // true
 * isSamePath("/foo", "foo"); // false
 * ```
 *
 * @group checks
 */
export function isSamePath<const A extends string, const B extends string>(
  a: A,
  b: B
): IsEqualResult<A, B, { leadingSlash: true }>;
export function isSamePath(a: string, b: string): boolean;
export function isSamePath(
  ...parameters: DataLast.DataLastArguments<string>
): boolean | ((a: string) => boolean) {
  return DataLast.applyDataLast(parameters, samePath);
}
