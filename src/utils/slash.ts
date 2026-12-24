import * as Split from "../_split";
import type {
  HasLeadingSlash,
  HasTrailingSlashResult,
  Refine,
  WithLeadingSlash,
  WithTrailingSlashResult,
  WithoutLeadingSlash,
  WithoutTrailingSlashResult,
} from "../_types";

/** `[path, query and fragment]`, or the whole text as the path. */
const splitPath = (input: string, respectQueryAndFragment: boolean) =>
  respectQueryAndFragment ? Split.splitAt(input, /[?#]/u) : ([input, ""] as const);

/**
 * Checks for a slash at the end. With `true` as the second argument it looks at the end of the path,
 * before the query and fragment.
 *
 * @example
 *
 * ```js
 * hasTrailingSlash("/foo/"); // true
 * hasTrailingSlash("/foo/?a=1", true); // true
 * ```
 *
 * @group slashes
 */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- `f()` returns a result, so no pipe form can take no argument.
export function hasTrailingSlash<
  const S extends string,
  const RespectQueryAndFragment extends boolean = false,
>(
  input: S,
  respectQueryAndFragment?: RespectQueryAndFragment
): HasTrailingSlashResult<S, RespectQueryAndFragment>;
export function hasTrailingSlash(input?: string, respectQueryAndFragment?: boolean): boolean;
export function hasTrailingSlash(input = "", respectQueryAndFragment = false): boolean {
  return splitPath(input, respectQueryAndFragment)[0].endsWith("/");
}

/**
 * Removes one slash from the end. An empty result becomes `/`.
 *
 * @example
 *
 * ```js
 * withoutTrailingSlash("/foo/"); // "/foo"
 * withoutTrailingSlash("/foo/?a=1", true); // "/foo?a=1"
 * ```
 *
 * @group slashes
 */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- `f()` returns a result, so no pipe form can take no argument.
export function withoutTrailingSlash<
  const S extends string,
  const RespectQueryAndFragment extends boolean = false,
>(
  input: S,
  respectQueryAndFragment?: RespectQueryAndFragment
): WithoutTrailingSlashResult<S, RespectQueryAndFragment>;
export function withoutTrailingSlash(input?: string, respectQueryAndFragment?: boolean): string;
export function withoutTrailingSlash(input = "", respectQueryAndFragment = false): string {
  const [path, suffix] = splitPath(input, respectQueryAndFragment);

  if (path === "/" || input === "") {
    return `/${suffix}`;
  }

  return path.replace(/\/$/u, "") + suffix;
}

/**
 * Makes sure there is a slash at the end. With `true` as the second argument the slash goes to the
 * end of the path; a fragment alone, such as `#top`, has no path and stays.
 *
 * @example
 *
 * ```js
 * withTrailingSlash("/foo"); // "/foo/"
 * withTrailingSlash("/foo?a=1", true); // "/foo/?a=1"
 * ```
 *
 * @group slashes
 */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- `f()` returns a result, so no pipe form can take no argument.
export function withTrailingSlash<
  const S extends string,
  const RespectQueryAndFragment extends boolean = false,
>(
  input: S,
  respectQueryAndFragment?: RespectQueryAndFragment
): WithTrailingSlashResult<S, RespectQueryAndFragment>;
export function withTrailingSlash(input?: string, respectQueryAndFragment?: boolean): string;
export function withTrailingSlash(input = "", respectQueryAndFragment = false): string {
  const [path, suffix] = splitPath(input, respectQueryAndFragment);

  return path.endsWith("/") || (path === "" && suffix.startsWith("#"))
    ? input
    : `${path}/${suffix}`;
}

/**
 * Checks for a slash at the start.
 *
 * @example
 *
 * ```js
 * hasLeadingSlash("/foo"); // true
 * ```
 *
 * @group slashes
 */
export function hasLeadingSlash<const S extends string>(input: S): HasLeadingSlash<S>;
export function hasLeadingSlash(input?: string): boolean;
export function hasLeadingSlash(input = ""): boolean {
  return input.startsWith("/");
}

/**
 * Removes one slash from the start. An empty result becomes `/`.
 *
 * @example
 *
 * ```js
 * withoutLeadingSlash("/foo"); // "foo"
 * ```
 *
 * @group slashes
 */
export function withoutLeadingSlash<const S extends string>(
  input: S
): Refine<S, WithoutLeadingSlash<S>>;
export function withoutLeadingSlash(input?: string): string;
export function withoutLeadingSlash(input = ""): string {
  return input.replace(/^\//u, "") || "/";
}

/**
 * Makes sure there is a slash at the start. `\evil.com` becomes `/evil.com`, because browsers read
 * `/\evil.com` as a host.
 *
 * @example
 *
 * ```js
 * withLeadingSlash("foo"); // "/foo"
 * ```
 *
 * @group slashes
 */
export function withLeadingSlash<const S extends string>(input: S): Refine<S, WithLeadingSlash<S>>;
export function withLeadingSlash(input?: string): string;
export function withLeadingSlash(input = ""): string {
  return hasLeadingSlash(input) ? input : Split.collapseLeadingSlashes(`/${input}`);
}
