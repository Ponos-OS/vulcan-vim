# Context

- I wanna build a game similar to vim-adventures.com.
- It must be fast and performant (image size, memory consumption).
- It must be deployable as a static website.
- The animations must be smooth, and quick to load.
  - For this if you want to use any library you have to keep performance and everything in mind before deciding on what to install. E.g. if you wanna use TailwindCSS you must make sure the built image and the GH Pages does not end up with a big image size (build an image which is striped down to its bare minimum, also the TailwindCSS must be bundled to reduce the image size even further).

Should we use WebAssembly or should we use existing JS libraries?

## Gameplay

A browser-based puzzle game that teaches you Vim without the steep learning curve. You play as a blinking cursor dropped into a minimalist text world, starting with nothing but the ability to move up, down, left, and right. As you explore, you collect keyboard keys, talk to robot-like characters, and solve grid-based puzzles. Each key you pick up unlocks a new Vim command—`w` to jump words, `d` to delete, `ciw` to change a word—until you're navigating and editing text with the speed and precision of a seasoned Vim user.

Think Zelda meets text editing: every level is a puzzle, every keystroke is a tool, and mastery feels like magic.

We need to create more Gameplays though. IDK something like levels or something along those lines.

## Monetization

- Google Ads.
- One time subscription to remove all Google Ads.

## License

- No need to protect the Gameplay.
- Focus on protecting my code while letting me to opensource it and yet I should be able to make money through google ads. But others must not be allowed to sell it as it is.
- I guess I would need to use "fair code" license.

## Technical Details

- Adopt a config as a service.
- Write unit tests and integration tests.
- Programming language: JS or TS.
  - Use pnpm.
- Adopt similar GitHub workflows we have here: `/home/mjb/projects/Ponos-OS/smart-novel/.github/workflows`.
  - One pipeline to build and run tests.
  - Use `@sematic-release` to create new versions.
  - For GitHub Pages you should use what I did here: `/home/mjb/projects/pdf-to-text/.github/workflows/deploy.yml`.
- We must have a nice build script in the `package.json` to bundle everything and have a standalone artifact which can be deployed and served as GH Pages.

## Icon & Logo, Color Palette

```
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#101820"/>
  <path d="M14 17H50V27H24V37H50V47H14V17Z" fill="#B5F36B"/>
  <rect x="36" y="37" width="14" height="10" fill="#E9F1E9"/>
</svg>
```

| Element            | Color        | Hex       |
| ------------------ | ------------ | --------- |
| Main background    | Void         | `#0D1413` |
| Game board         | Surface      | `#131E1A` |
| Cards / panels     | Elevated     | `#1B2922` |
| Player cursor      | Cursor Lime  | `#B5F36B` |
| Unlocked abilities | Forest       | `#82D9A0` |
| NPCs / portals     | Mystic Teal  | `#4DB6AC` |
| Collectibles       | Treasure     | `#E6A85C` |
| Rare abilities     | Magic        | `#C58AF9` |
| Enemies / hazards  | Danger       | `#F07878` |
| Main text          | Primary text | `#E8F0E8` |
