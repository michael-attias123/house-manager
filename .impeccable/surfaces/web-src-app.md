---
version: 1
slug: "web-src-app"
primary_target: "web/src/app"
related_targets: ["web/src/features"]
---

# App shell and screens (web/src/app)

Mode: Operate. Two partners run a shared home: money, bills and chores, shopping. At home in the evening on the
couch, and in a store aisle one-handed. Success is trusting the same numbers and lists without talking them through.

## Direction contract

THESIS: A calm, ordinary household tool that gets out of the way. It refuses the dashboard-of-cards home: home is
one sentence about the balance and a short list of what is due today, nothing decorative.

OWN-WORLD: Warm stone grey page (#f5f5f4) with white surfaces and hairline warm lines; near-black warm ink; one
green (#3f6b45) used only for the primary action, selection and "done". Heebo throughout, weight carries hierarchy.
Grouped lists with dividers, not stacks of shadowed cards. Lucide line icons in soft-tinted tiles. Dark mode is warm
charcoal (#171615) with a sage green (#8fbf96).

STORY: Open the app, read who owes whom in one line, tick today's bill or chore in place, jump to the list. Every
shared action can be undone for a few seconds.

FIRST VIEWPORT: Top: page title. Then the balance sentence with two buttons (add expense primary, settle up
secondary). Then "היום" with due bills and chores as rows with inline checkboxes. Then the shopping count and link.
Bottom nav: בית, קניות, כסף, מטלות, עוד.

FORM: The standard app idiom, warm. Option C of three (user pick over the assigned A). seed:eae33cda3f3c7f29

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
- None blocking. Signature move: a quiet green check fill on "done" with an undo toast.
