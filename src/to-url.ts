import * as Cause from "effect/Cause";
import * as Url from "effect/http/Url";
import * as Predicate from "effect/Predicate";
import * as Result from "effect/Result";

import * as Split from "./_split";
import * as Parse from "./parse";
import type { ParsedURL } from "./schema";

/**
 * Converts to the platform `URL`, through Effect's `Url` module. A relative input needs a `base`.
 *
 * @example
 *
 * ```js
 * toURL("/users?page=1", "https://api.com"); // succeeds with https://api.com/users?page=1
 * toURL("/users"); // fails with IllegalArgumentError
 * ```
 *
 * @group parsing
 */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- One argument already means `parse this`, so a pipe form would be ambiguous.
export const toURL = (
  input: string | ParsedURL,
  base?: string | URL
): Result.Result<URL, Cause.IllegalArgumentError> => {
  const text = Predicate.isString(input) ? input : Parse.stringifyParsedURL(input);

  return Result.mapError(
    Url.fromString(text, base),
    () => new Cause.IllegalArgumentError(`Invalid URL: "${Split.safeURL(text)}"`)
  );
};
