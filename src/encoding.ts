import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";

import * as Percent from "./_percent";
import * as Punycode from "./_punycode";
import type {
  DecodePathResult,
  DecodeQueryResult,
  DecodeResult,
  EncodeHashResult,
  EncodeHostResult,
  EncodeParamResult,
  EncodePathResult,
  EncodeQueryResult,
  EncodeResult,
  QueryValue,
} from "./_types";

/**
 * Encodes text for any part of a URL. Characters with a meaning in a URL, such as `/` and `?`, stay.
 *
 * A lone surrogate becomes U+FFFD, as in `URLSearchParams`, so this never throws.
 *
 * @example
 *
 * ```js
 * encode("/a b"); // "/a%20b"
 * ```
 *
 * @group encoding
 */
export function encode<const S extends string>(text: S): EncodeResult<S>;
export function encode(text: string | number): string;
export function encode(text: string | number): string {
  return encodeURI(`${text}`.toWellFormed()).replaceAll("%7C", "|");
}

/**
 * Encodes text for the fragment.
 *
 * @example
 *
 * ```js
 * encodeHash("a b{c}"); // "a%20b{c}"
 * ```
 *
 * @group encoding
 */
export function encodeHash<const S extends string>(text: S): EncodeHashResult<S>;
export function encodeHash(text: string): string;
export function encodeHash(text: string): string {
  return encode(text).replaceAll(/%(?:5E|7B|7D)/gu, decodeURIComponent);
}

const isNested = (input: QueryValue): input is Extract<QueryValue, object> =>
  Predicate.isObjectOrArray(input);

/** Only an object that contains itself fails. That is a bug in the caller, so it throws. */
const toText = (input: QueryValue): string =>
  // oxlint-disable-next-line effecttsgo/global-json -- Schema would add 70 kB to each bundle with a query.
  String(isNested(input) ? JSON.stringify(input) : input);

/**
 * Encodes a query value with the same result as `URLSearchParams`. An object is written as JSON.
 *
 * @example
 *
 * ```js
 * encodeQueryValue("a b&c"); // "a+b%26c"
 * encodeQueryValue({ a: 1 }); // "%7B%22a%22%3A1%7D"
 * ```
 *
 * @group encoding
 */
export function encodeQueryValue<const S extends string>(input: S): EncodeQueryResult<S>;
export function encodeQueryValue(input: QueryValue): string;
export function encodeQueryValue(input: QueryValue): string {
  const text = toText(input);

  if (/^[\w*.-]*$/u.test(text)) {
    return text;
  }

  return encode(text)
    .replaceAll(/[!#$&'()+,/:;=?@|~]/gu, Percent.percentEncode)
    .replaceAll("%20", "+");
}

/**
 * Encodes a query key. Keys and values have the same encoding.
 *
 * @example
 *
 * ```js
 * encodeQueryKey("a=b"); // "a%3Db"
 * ```
 *
 * @group encoding
 */
export function encodeQueryKey<const S extends string>(text: S): EncodeQueryResult<S>;
export function encodeQueryKey(text: string | number): string;
export function encodeQueryKey(text: string | number): string {
  return encodeQueryValue(text);
}

/**
 * Encodes a path. `/` stays, and so does an encoded slash (`%2F`).
 *
 * @example
 *
 * ```js
 * encodePath("/a b?"); // "/a%20b%3F"
 * ```
 *
 * @group encoding
 */
export function encodePath<const S extends string>(text: S): EncodePathResult<S>;
export function encodePath(text: string | number): string;
export function encodePath(text: string | number): string {
  return encode(text)
    .replaceAll(/%252f/giu, "%2F")
    .replaceAll(/[#&+?]/gu, Percent.percentEncode);
}

/**
 * Encodes one path segment. `/` is encoded too, so the text cannot become two segments.
 *
 * It does not change `.` and `..`, which browsers resolve even when they are encoded.
 *
 * @example
 *
 * ```js
 * encodeParam("a/b"); // "a%2Fb"
 * ```
 *
 * @group encoding
 */
export function encodeParam<const S extends string>(text: S): EncodeParamResult<S>;
export function encodeParam(text: string | number): string;
export function encodeParam(text: string | number): string {
  return encode(text).replaceAll(/[#&+/?]/gu, Percent.percentEncode);
}

const decodeUriComponent = /* @__PURE__ */ Option.liftThrowable(decodeURIComponent);

/**
 * Decodes percent-encoded text. Text with a malformed escape comes back unchanged.
 *
 * @example
 *
 * ```js
 * decode("a%20b"); // "a b"
 * decode("100%"); // "100%"
 * ```
 *
 * @group encoding
 */
export function decode(): "";
export function decode<const S extends string>(text: S): DecodeResult<S>;
export function decode(text?: string | number): string;
export function decode(text: string | number = ""): string {
  const encoded = `${text}`;

  return encoded.includes("%")
    ? Option.getOrElse(decodeUriComponent(encoded), () => encoded)
    : encoded;
}

/**
 * Decodes a path. An encoded slash stays encoded, so the number of segments does not change.
 *
 * @example
 *
 * ```js
 * decodePath("/a%2Fb%20c"); // "/a%2Fb c"
 * ```
 *
 * @group encoding
 */
export function decodePath<const S extends string>(text: S): DecodePathResult<S>;
export function decodePath(text: string): string;
export function decodePath(text: string): string {
  return decode(text.replaceAll(/%2f/giu, "%252F"));
}

/**
 * Decodes a query value. `+` is a space.
 *
 * @example
 *
 * ```js
 * decodeQueryValue("a+b%26c"); // "a b&c"
 * ```
 *
 * @group encoding
 */
export function decodeQueryValue<const S extends string>(text: S): DecodeQueryResult<S>;
export function decodeQueryValue(text: string): string;
export function decodeQueryValue(text: string): string {
  return decode(text.replaceAll("+", " "));
}

/**
 * Decodes a query key. Keys and values have the same encoding.
 *
 * @example
 *
 * ```js
 * decodeQueryKey("a+b"); // "a b"
 * ```
 *
 * @group encoding
 */
export function decodeQueryKey<const S extends string>(text: S): DecodeQueryResult<S>;
export function decodeQueryKey(text: string): string;
export function decodeQueryKey(text: string): string {
  return decodeQueryValue(text);
}

/** The longest domain name. A longer label is no domain, and Punycode would take quadratic time. */
const MAX_LABEL_LENGTH = 255;

/** Far above the 253 characters of a real name. `normalize` takes quadratic time on some longer texts. */
const MAX_NORMALIZED_LENGTH = 4096;

/** Percent escapes are already encoded, including in labels too long for Punycode. */
const encodeLongName = (name: string): string =>
  encodeURIComponent(name).replaceAll(
    /%25(?<hex>[\da-f]{2})/gu,
    (_, hex: string) => `%${hex.toUpperCase()}`
  );

const encodeLabel = (label: string): string => {
  if (/^\p{ASCII}*$/u.test(label)) {
    return label;
  }

  return label.length > MAX_LABEL_LENGTH
    ? encodeLongName(label)
    : `xn--${Punycode.encodePunycode(label)}`;
};

/**
 * Encodes a host as browsers write it: lower case, with Punycode for text that is not ASCII. A
 * character that would end the host early, such as `/` or `@`, is percent-encoded.
 *
 * @example
 *
 * ```js
 * encodeHost("Müller.de"); // "xn--mller-kva.de"
 * encodeHost("evil.com/path"); // "evil.com%2Fpath"
 * ```
 *
 * @group encoding
 */
export function encodeHost(): "";
export function encodeHost<const S extends string>(name: S): EncodeHostResult<S>;
export function encodeHost(name?: string): string;
export function encodeHost(name = ""): string {
  if (/^[a-z\d.-]*$/u.test(name)) {
    return name;
  }

  if (name.length > MAX_NORMALIZED_LENGTH) {
    return encodeLongName(
      name.toWellFormed().replaceAll(/[A-Z]/gu, (letter) => letter.toLowerCase())
    );
  }

  const labels = name
    .toWellFormed()
    // These become `%`, which must not start an escape.
    .replaceAll(/[\uFE6A\uFF05]/gu, "%25")
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFC")
    // Domain names ignore invisible characters, except the two joiners.
    .replaceAll(/[\p{Default_Ignorable_Code_Point}--[\u200C\u200D]]/gv, "")
    .split(/[.\u3002]/u);

  return Percent.encodeHostDelimiters(labels.map(encodeLabel).join(".")).replaceAll(
    /%[\da-f]{2}/gu,
    (triplet) => triplet.toUpperCase()
  );
}
