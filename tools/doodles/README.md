# Doodle icons

Kid-drawn neon icons that replace emoji around the app. ChatGPT draws them as 4 × 3 sheets in a fixed order (prompts in `docs/avatar/CHATGPT-PROMPTS.md`, "Doodle icons").

For each sheet:

```
python cut_sheet.py sheet.png ../../apps/web/public/doodles name1 name2 ... name12
```

Then add the emoji → name pairs to `packages/shared/src/doodles.ts`. Anywhere the app draws an icon through `<Glyph icon={…} />`, the doodle replaces the emoji automatically; an emoji without a doodle still shows as itself.
