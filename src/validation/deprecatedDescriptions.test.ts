import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import {
  extractTaggedYamlBlocks,
  findDeprecatedDescriptions,
  hasDeprecatedParagraph,
  validateDeprecatedDescriptions,
} from "./deprecatedDescriptions";

// Vitest runs from the repo root (jsdom makes `import.meta.url` non-file).
const IPA_DIR = resolve(process.cwd(), "ipa");

describe("hasDeprecatedParagraph", () => {
  it.each([
    ["Deprecated: lorem ipsum."],
    ["Lorem ipsum.\n\nDeprecated: dolor sit amet."],
    ["Lorem ipsum.\n  \nDeprecated: dolor sit amet."],
    ["Lorem ipsum.\n\nDeprecated: dolor.\nMore on the same paragraph."],
  ])("accepts %j", (description) => {
    expect(hasDeprecatedParagraph(description)).toBe(true);
  });

  it.each([
    ["Lorem ipsum."],
    ["Lorem ipsum.\nDeprecated: dolor sit amet."],
    ["Lorem ipsum. Deprecated: dolor sit amet."],
    ["Deprecated:dolor sit amet."],
    ["deprecated: dolor sit amet."],
    [""],
  ])("rejects %j", (description) => {
    expect(hasDeprecatedParagraph(description)).toBe(false);
  });
});

describe("findDeprecatedDescriptions", () => {
  it("finds deprecated properties and parameters, not operations", () => {
    const doc = parse(`
paths:
  /a:
    get:
      deprecated: true
      description: operation
      parameters:
        - name: p
          in: query
          deprecated: true
          description: param
components:
  schemas:
    A:
      properties:
        old:
          deprecated: true
        new:
          description: fine
`);
    expect(findDeprecatedDescriptions(doc)).toEqual([
      { path: "paths./a.get.parameters[0]", description: "param" },
      {
        path: "components.schemas.A.properties.old",
        description: undefined,
      },
    ]);
  });
});

describe("IPA-117 deprecated description examples", () => {
  const source = readFileSync(resolve(IPA_DIR, "general/0117.mdx"), "utf8");
  const section = source.slice(
    source.indexOf('id="IPA-117-should-prefix-deprecated-descriptions"'),
    source.indexOf('id="IPA-117-must-not-use-raw-html"'),
  );
  const blocks = extractTaggedYamlBlocks("0117.mdx", section);
  const violations = (kind: "correct" | "incorrect") =>
    blocks
      .filter((b) => b.kind === kind)
      .map((b) =>
        findDeprecatedDescriptions(parse(b.content)).every(
          (d) =>
            d.description !== undefined &&
            hasDeprecatedParagraph(d.description),
        ),
      );

  it("has correct and incorrect examples, including the single line break", () => {
    expect(violations("correct").length).toBeGreaterThanOrEqual(1);
    expect(violations("incorrect").length).toBeGreaterThanOrEqual(2);
  });

  it("follows the rule in every correct example", () => {
    expect(violations("correct").every(Boolean)).toBe(true);
  });

  it("breaks the rule in every incorrect example", () => {
    expect(violations("incorrect").some(Boolean)).toBe(false);
  });
});

describe("IPA guideline examples", () => {
  it("use a Deprecated: paragraph on deprecated properties and parameters", () => {
    expect(validateDeprecatedDescriptions(IPA_DIR)).toEqual([]);
  });
});
