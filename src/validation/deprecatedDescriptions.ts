import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { extractYamlBlocks, listMdxFiles } from "./yamlExamples";

export type ExampleKind = "correct" | "incorrect";

export interface DeprecatedDescription {
  /** Where the deprecated element sits, e.g. `Invoice.properties.amount`. */
  path: string;
  /** The description, or undefined when the element has none. */
  description: string | undefined;
}

export interface TaggedYamlBlock {
  file: string;
  /** 1-based line of the opening fence. */
  line: number;
  content: string;
  /** The enclosing `<Example.Correct>` / `<Example.Incorrect>`, if any. */
  kind: ExampleKind | undefined;
}

/**
 * IPA-117: a deprecated description keeps the original text and adds a
 * paragraph starting with `Deprecated: `. Markdown (like Go doc comments)
 * treats a single line break as part of the same paragraph, so the prefix
 * must follow an empty line, unless it opens the description.
 */
export function hasDeprecatedParagraph(description: string): boolean {
  return description
    .split(/\n[ \t]*\n/)
    .some((paragraph) => paragraph.startsWith("Deprecated: "));
}

type Node = Record<string, unknown>;

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Finds deprecated schema properties and parameters in parsed YAML. */
export function findDeprecatedDescriptions(
  root: unknown,
): DeprecatedDescription[] {
  const found: DeprecatedDescription[] = [];
  const visit = (value: unknown, path: string, isProperty: boolean): void => {
    if (Array.isArray(value)) {
      value.forEach((item, i) => visit(item, `${path}[${i}]`, false));
      return;
    }
    if (!isNode(value)) return;
    const isParameter = "in" in value && "name" in value;
    if (value.deprecated === true && (isProperty || isParameter)) {
      found.push({
        path,
        description:
          typeof value.description === "string" ? value.description : undefined,
      });
    }
    for (const [key, child] of Object.entries(value)) {
      const childPath = path ? `${path}.${key}` : key;
      if (key === "properties" && isNode(child)) {
        // Each entry of a `properties` map is a schema property.
        for (const [name, property] of Object.entries(child)) {
          visit(property, `${childPath}.${name}`, true);
        }
      } else {
        visit(child, childPath, false);
      }
    }
  };
  visit(root, "", false);
  return found;
}

/** Tags each yaml block with the example (correct/incorrect) it sits in. */
export function extractTaggedYamlBlocks(
  file: string,
  source: string,
): TaggedYamlBlock[] {
  const lines = source.split("\n");
  return extractYamlBlocks(file, source).map((block) => {
    let kind: ExampleKind | undefined;
    for (let i = block.line - 2; i >= 0 && !kind; i--) {
      if (/^\s*<\/Example\.(Correct|Incorrect)>/.test(lines[i])) break;
      if (/^\s*<Example\.Correct>/.test(lines[i])) kind = "correct";
      if (/^\s*<Example\.Incorrect>/.test(lines[i])) kind = "incorrect";
    }
    return { ...block, kind };
  });
}

/** Returns the IPA-117 violations in the `correct` examples under `dir`. */
export function validateDeprecatedDescriptions(dir: string): string[] {
  return listMdxFiles(dir).flatMap((file) =>
    extractTaggedYamlBlocks(file, readFileSync(file, "utf8"))
      .filter((block) => block.kind === "correct")
      .flatMap((block) =>
        findDeprecatedDescriptions(parse(block.content)).flatMap(
          ({ path, description }) =>
            description !== undefined && hasDeprecatedParagraph(description)
              ? []
              : `${block.file}:${block.line}: ${path} must have a "Deprecated: " paragraph`,
        ),
      ),
  );
}
