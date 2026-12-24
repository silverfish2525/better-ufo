/**
 * Writes the function lists in `docs/api.md` from the JSDoc in `src/`. The JSDoc is on an overload,
 * because declaration files, and so editors, leave out the implementation.
 */

import * as FileSystem from "node:fs";

import * as Array from "effect/Array";

const TARGET = "docs/api.md";

const DOCUMENTED_RE =
  /\/\*\*\n(?<doc>(?: \*.*\n)+?) \*\/\n(?:\/\/.*\n)*export (?:function (?=\w+[<(])|const (?=\w+ = \())(?<name>\w+)/gu;

const SECTION_RE = /(?<open><!-- functions (?<group>\w+) -->\n)[\s\S]*?(?=<!-- \/functions -->)/gu;

/** The text inside the bracket pair that starts at `start`. */
const insideBrackets = (text: string, start: number): string => {
  let depth = 0;

  for (let index = start; index < text.length; index += 1) {
    const character = text.charAt(index);

    if ("([{<".includes(character)) {
      depth += 1;
    } else if (")]}".includes(character) || (character === ">" && text.charAt(index - 1) !== "=")) {
      depth -= 1;

      if (depth === 0) {
        return text.slice(start + 1, index);
      }
    }
  }

  throw new Error(`Bracket without an end: ${text.slice(start, start + 80)}`);
};

/** `(input: string, base?: string)` gives `["input", "base?"]`. */
const parameterNames = (signature: string): string[] => {
  const typeParameters = signature.startsWith("<") ? insideBrackets(signature, 0).length + 2 : 0;
  let nested = insideBrackets(signature, typeParameters);

  for (let previous = ""; previous !== nested;) {
    previous = nested;
    nested = nested
      .replaceAll("=>", "")
      .replaceAll(/\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}|<[^<>]*>/gu, "");
  }

  return nested.split(",").flatMap((part) => /^\s*(?<name>[\w.]+\??)\s*:/u.exec(part)?.[1] ?? []);
};

const signatureOf = (source: string, name: string): string => {
  const signatures = source
    .split(new RegExp(`^export (?:function ${name}|const ${name} = )(?=[<(])`, "mu"))
    .slice(1);

  // The last one is the implementation, unless the function has no overloads.
  const overloads = (signatures.length > 1 ? signatures.slice(0, -1) : signatures).map(
    parameterNames
  );

  const [longest = []] = overloads.toSorted((left, right) => right.length - left.length);

  return `${name}(${longest.join(", ")})`;
};

const renderFunction = (source: string, name: string, doc: string): string => {
  const [description = "", example = ""] = doc
    .replaceAll(/^ \* ?/gmu, "")
    .replace(/^@group[\s\S]*$/mu, "")
    .split(/^@example$/mu);

  // A line break inside a paragraph belongs to the source, not to the text.
  const text = description.trim().replaceAll(/(?<!\n)\n(?!\n|[-|])/gu, " ");

  return `### \`${signatureOf(source, name)}\`\n\n${text}\n\n**Example:**\n\n${example.trim()}\n`;
};

const entries = FileSystem.globSync("src/**/*.ts").flatMap((file) => {
  const source = FileSystem.readFileSync(file, "utf-8");

  return [...source.matchAll(DOCUMENTED_RE)].flatMap(({ groups }) => {
    const { doc = "", name = "" } = groups ?? {};
    const group = /@group (?<group>\w+)/u.exec(doc)?.[1];

    return group === undefined ? [] : [{ group, name, text: renderFunction(source, name, doc) }];
  });
});

const api = FileSystem.readFileSync(TARGET, "utf-8").replaceAll(
  SECTION_RE,
  (_section, open: string, group: string) => {
    const texts = entries
      .filter((entry) => entry.group === group)
      .toSorted((left, right) => left.name.localeCompare(right.name))
      .map(({ text }) => text);

    if (Array.isReadonlyArrayEmpty(texts)) {
      throw new Error(`No function has "@group ${group}".`);
    }

    return `${open}\n## ${group.charAt(0).toUpperCase()}${group.slice(1)}\n\n${texts.join("\n")}\n`;
  }
);

FileSystem.writeFileSync(TARGET, api);
