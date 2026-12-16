# Contributing to IPA - Improvement Proposal for APIs

Thank you for your interest in contributing to the IPA project! This guide will
help you understand our development process and requirements.

## Getting Started

1. Fork the repository
2. Clone your fork locally
3. Create a new branch for your changes
4. Make your changes
5. Test your changes
6. Submit a pull request

## Development Setup

1. **Prerequisites**: Node.js 22.x and npm 10.x (see `package.json` for exact
   versions)

2. **Install dependencies**:

   ```bash
   npm ci
   ```

3. **Start development server**:

   ```bash
   npm run docusaurus:start
   ```

4. **Build the site**:
   ```bash
   npm run docusaurus:build
   ```

## Reviewing a pull request locally

Check out a PR and serve the docs to see how it renders. The helper script does
both (it needs the [GitHub CLI](https://cli.github.com/)):

```bash
scripts/preview-pr.sh <pr-number>              # current branch if no number
scripts/preview-pr.sh <pr-number> --port 3001  # if port 3000 is taken
```

The site is served under `/ipa/`, so it opens at `http://localhost:<port>/ipa/`
(default port 3000) with hot reload. A guideline renders at
`http://localhost:<port>/ipa/<id>`, where `<id>` is the IPA number — the file's
name without leading zeros (e.g. `ipa/general/0101.mdx` → `/ipa/101`).

> Using Claude Code? The `preview-ipa` skill wraps this flow — just ask it to
> "preview PR `<number>`".

## Code Quality

Before submitting your changes, ensure they pass our quality checks:

```bash
# Run all linting checks
npm run lint

# Format code with Prettier
npm run format:prettier

# Check Prettier formatting
npm run lint:prettier

# Check Markdown formatting
npm run lint:markdown
```

Run the tests with `npm test`. They include a check that every `yaml` code block
in `ipa/**/*.mdx` parses as valid YAML (for example, a plain scalar such as
`description: Deprecated: use x` fails because it contains a colon followed by a
space; quote it or use a `>-` block). Tag non-YAML snippets, such as HTTP
messages, with their own language (`http`) instead of `yaml`. The check lives in
`src/validation/yamlExamples.test.ts`.

## Writing IPA guidelines

### Principles vs. guidelines

IPA-1 ([Improvement Proposal for APIs](ipa/general/0001.mdx)) defines what an
IPA is, the process for proposing and reviewing one, and the lifecycle `state`
of a principle. IPA-3 ([IPA Style and Guidance](ipa/general/0003.mdx)) defines
how to write one.

An **IPA principle** is the whole document — the number, the title, the intro
prose, and all its sections. It describes a design concern and the rationale
behind it.

A **guideline** is one atomic, normative statement inside a principle: a
sentence carrying a **must**, **should**, or **may** (RFC 2119 keywords), used
as described in the
[Requirement Keywords](ipa/general/0003.mdx#requirement-keywords) of IPA-3, in
lower case and bold, with their negatives **must not** and **should not**.
Guidelines are the enforceable units; the rest of the document is context around
them.

### Document structure

A principle document can mix free-form prose with one or more `<Guidelines>`
blocks. Section headers, tables, explanatory paragraphs, and "Further Reading"
links all live outside the components as normal Markdown. Normative statements
go inside them.

```mdx
## Guidance

Introductory prose explaining the section.

<Guidelines>

<Guideline id="IPA-100-must-use-american-english" given="spec" enforcement="rule">

API producers **must** use American English across the API.

</Guideline>

<Guideline id="IPA-100-should-follow-style-guide" given="spec" enforcement="review">

API producers **should** follow the MongoDB Style Guide for terminology.

</Guideline>

</Guidelines>

### Sub-section

More explanatory prose.

<Guidelines>

<Guideline id="IPA-100-must-not-use-slang" given="spec" enforcement="review">

...

</Guideline>

</Guidelines>
```

`<Guidelines>` is the ordered list wrapper — it adds numbering and separators
between sibling `<Guideline>` blocks. A single document can have as many
`<Guidelines>` blocks as it has sections with normative content.

### `<Guideline>` props

Props are the metadata that make a guideline self-contained and atomic. A
reviewer or tool should be able to understand the rule, its scope, and how to
check it from the component alone.

**`id`** (required)

A unique identifier in the format `IPA-{nnn}-{must|should|may}-{slug}`. The
three-digit number is the principle number, and the severity token must match
the bolded keyword in the prose — `must not` maps to `must`, `should not` to
`should`.

```text
IPA-104-must-resource-has-get
     ^^^^  ^^^^  ^^^^^^^^^^^^^^^^
     prin  sev   slug (kebab-case description)
```

**`given`** (required unless `enforcement="advisory"`)

The part of the OpenAPI spec the rule applies to. Pick the narrowest alias that
fits:

| Alias              | Scope                                   |
| ------------------ | --------------------------------------- |
| `spec`             | The whole spec                          |
| `paths`            | The paths object                        |
| `resource`         | Every path item                         |
| `operation`        | Every operation across all HTTP methods |
| `get-operation`    | GET operations only                     |
| `create-operation` | POST operations only                    |
| `update-operation` | PUT and PATCH operations                |
| `delete-operation` | DELETE operations only                  |
| `schema`           | Every component schema                  |
| `lro-schema`       | The OperationResponse schema (IPA-132)  |
| `parameter`        | Every parameter (inline and reusable)   |
| `tag`              | Every tag definition                    |
| `enum`             | Every enum value (deep search)          |

If no alias fits, pass a raw JSONPath starting with `$`.

**`enforcement`** (default `"review"`)

How the guideline is enforced. Replaces the old `lintable` / `informational`
flags:

- `rule` — a live Spectral rule enforces it. The component derives the "Lint
  rule ↗" link from the `id` automatically.
- `automatable` — the check is mechanical (it could be a lint rule). Either:
  - No Spectral rule exists for it yet,
  - The check is fully carried out by the lintable rules it references through
    `dependsOn`. In this case, the `depended-on` lintable guidelines together
    cover this one, so no separate rule of its own is needed.
- `review` — needs agentic or human review against the spec. This is the default
  and covers most not-yet-linted guidelines.
- `advisory` — not enforced: a consumer advisory or guiding principle, often a
  bare **may** ("Resources **may** have any number of sub-resources"). Needs no
  `given`, examples, or workflow.

**`implementation`** (boolean, default false)

Marks that fully evaluating this guideline requires looking at source code or
runtime behavior beyond the OpenAPI spec.

**`effort`** (default `"check"`)

How much work is involved in checking the guideline:

- `check` — a mechanical, per-fragment check
- `reason` — requires comparing across multiple parts of the spec
- `explore` — requires gathering additional context (following `$ref`s, reading
  related endpoints, inspecting code)

**`state`**

Inherits from the document's frontmatter. Only set it on a guideline when that
guideline diverges from the rest of the principle — for example, a single
`experimental` guideline inside an otherwise `adopt`-level document.

**`dependsOn`**

An array of guideline IDs that a reviewer must understand before this one makes
sense.

```mdx
<Guideline
  id="IPA-104-must-resource-has-get"
  given="resource"
  enforcement="rule"
  dependsOn={["IPA-101-must-resource-oriented-design"]}
>
```

If A depends on B, B must not also depend on A. Guidelines that come from the
same split are parallel — don't link them to each other.

### Examples

Every non-advisory guideline should have a `<Example.Correct>` and
`<Example.Incorrect>` pair showing a compliant and a non-compliant OpenAPI
fragment. Each example block must contain an `<Example.Reason>` explaining _why_
the fragment is correct or incorrect — not just restating the rule.

```mdx
<Example.Correct>
  <Example.Reason>
    Uses the American English spelling "canceled" (one "l") in the enum value.
  </Example.Reason>
</Example.Correct>

<Example.Incorrect>
  <Example.Reason>"Cancelled" is the British English spelling.</Example.Reason>
</Example.Incorrect>
```

The code block inside each example is standard fenced yaml — the outer
`<Example.*>` wrapper is what makes it render as a collapsible correct/incorrect
panel.

Keep examples generic. Use plain resources like `/users/{userId}` or
`/orders/{orderId}` rather than Atlas-specific paths or MongoDB nouns. Show only
what the rule is about so the correct/incorrect contrast is obvious.

### Workflows

A `<Workflow>` documents the manual evaluation steps for a guideline — the
ordered checks a reviewer follows to decide whether a spec satisfies the rule.

```mdx
<Workflow>
  <Workflow.Step>Locate all response schemas across the spec.</Workflow.Step>
  <Workflow.Step>
    For each schema, check whether field names use camelCase.
  </Workflow.Step>
  <Workflow.Step>
    Flag any fields using snake_case, PascalCase, or other conventions.
  </Workflow.Step>
</Workflow>
```

### Admonition gotcha

`:::` admonitions inside a `<Guideline>` must use the canonical form — `:::`
markers on their own lines with a blank line before and after the content:

```mdx
<Guideline id="…" given="operation">

Rule prose.

:::note

Additional context.

:::

</Guideline>
```

Don't write `:::note text :::` on one line inside a `<Guideline>`. Prettier
reflows that into MDX that fails the build — and `prettier --check` passes the
broken form, so it only surfaces at `npm run docusaurus:build`.

### VS Code snippets

`.vscode/ipa-guidelines.code-snippets` has tab-stop scaffolding for all IPA
components. Type a prefix in any `.mdx` file and press Tab:

| Prefix                 | Inserts                                                     |
| ---------------------- | ----------------------------------------------------------- |
| `guideline`            | `<Guideline>` with required props + `enforcement`           |
| `guideline-info`       | `<Guideline enforcement="advisory">`                        |
| `guideline-lintable`   | `<Guideline enforcement="rule">` with examples              |
| `guideline-unlintable` | `<Guideline enforcement="review">` with examples + workflow |
| `example-correct`      | `<Example.Correct>` with `<Example.Reason>`                 |
| `example-incorrect`    | `<Example.Incorrect>` with `<Example.Reason>`               |
| `example-reason`       | `<Example.Reason>` standalone                               |
| `workflow`             | `<Workflow>` with three steps                               |
| `workflow-step`        | One `<Workflow.Step>`                                       |

## Commit Message Guidelines

We follow [Conventional Commits](https://conventionalcommits.org/) for **PR
titles only**. Individual commits are flexible.

### Commit examples

- `fix(ipa0110): remove explicit number for items per page`
- `feat(ipa0210): add new IPA functionality`
- `docs(readme): update installation instructions`

### Common Types

`feat`, `fix`, `docs`, `chore`
