# Agent instructions

This repository holds the IPA (Improvement Proposal for APIs) guidance published
at <https://mongodb.github.io/ipa>. Read [CONTRIBUTING.md](CONTRIBUTING.md)
before changing a principle.

## Writing guidance

- Read [IPA-1: Improvement Proposal for APIs](ipa/general/0001.mdx) for what an
  IPA is, how IPAs are proposed and reviewed (Process), and what the `state` of
  a principle (Experimental, Adopt, Deprecated, Retired) means. Set or change
  `state` as it describes.
- The meta IPAs (IPA-1 to IPA-5, the 1-99 block of
  [IPA-2](ipa/general/0002.mdx)) say how to write IPAs. Use them as the
  reference for any IPA you write or edit.
- Follow [IPA-3: IPA Style and Guidance](ipa/general/0003.mdx) when you write or
  edit any IPA, in particular its
  [Writing Style](ipa/general/0003.mdx#writing-style) and
  [Requirement Keywords](ipa/general/0003.mdx#requirement-keywords).
- Keep guidelines short and concise: short sentences, bullet points over long
  paragraphs, and no requirement that another IPA already states.
- Use the [MongoDB Style Guide](https://www.mongodb.com/docs/meta/style-guide/)
  ([source](https://github.com/mongodb/docs)) as the reference for how to write.
- State every requirement with one of **must**, **must not**, **should**,
  **should not** or **may**, in lower case and bold. Do not state a requirement
  without a keyword ("returns no body", "is required"), and do not use the words
  in other ways.
- Keep the keyword in the guideline `id` in line with the prose: `must not` maps
  to `must`, `should not` to `should`.

## Checks

Run `npm run lint` and `npm test` before you commit. Markdown and MDX are
formatted with prettier (`npm run format:prettier`).
