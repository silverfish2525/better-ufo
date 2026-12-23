import type { IsEmptyURLResult, IsNonEmptyURLResult, IsRelative } from "../_types";

/**
 * Checks for `./` or `../` at the start.
 *
 * @example
 *
 * ```js
 * isRelative("./foo"); // true
 * isRelative("foo"); // false
 * ```
 *
 * @group checks
 */
export function isRelative<const S extends string>(input: S): IsRelative<S>;
export function isRelative(input: string): boolean;
export function isRelative(input: string): boolean {
  return /^\.{1,2}\//u.test(input);
}

/**
 * Checks for an empty URL or `/`.
 *
 * @example
 *
 * ```js
 * isEmptyURL("/"); // true
 * ```
 *
 * @group checks
 */
export function isEmptyURL<const S extends string>(url: S): IsEmptyURLResult<S>;
export function isEmptyURL(url: string): boolean;
export function isEmptyURL(url: string): boolean {
  return url === "" || url === "/";
}

/**
 * The opposite of `isEmptyURL`.
 *
 * @example
 *
 * ```js
 * isNonEmptyURL("/foo"); // true
 * ```
 *
 * @group checks
 */
export function isNonEmptyURL<const S extends string>(url: S): IsNonEmptyURLResult<S>;
export function isNonEmptyURL(url: string): boolean;
export function isNonEmptyURL(url: string): boolean {
  return !isEmptyURL(url);
}
