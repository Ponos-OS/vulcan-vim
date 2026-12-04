# Context

- I wanna build a game similar to vim-adventures.com.
- It must be fast and performant (image size, memory consumption).
- It must be deployable as a static website.
- The animations must be smooth, and quick to load.
  - For this if you want to use any library you have to keep performance and everything in mind before deciding on what to install. E.g. if you wanna use TailwindCSS you must make sure the built image and the GH Pages does not end up with a big image size (build an image which is striped down to its bare minimum).

Decision: plain TypeScript, no WebAssembly. See [Rendering, Animation & Performance](#rendering-animation--performance).

## Gameplay

A browser-based puzzle game that teaches you Vim without the steep learning curve. You play as a blinking cursor dropped into a minimalist text world, starting with nothing but the ability to move up, down, left, and right. As you explore, you collect keyboard keys, talk to robot-like characters, and solve grid-based puzzles. Each key you pick up unlocks a new Vim command—`w` to jump words, `d` to delete, `ciw` to change a word—until you're navigating and editing text with the speed and precision of a seasoned Vim user.

Think Zelda meets text editing: every level is a puzzle, every keystroke is a tool, and mastery feels like magic.

### Story

You are the Cursor, the last blinking cursor in the Buffer, a text world that is slowly being overwritten by the Glitch, a corruption that scrambles words, eats lines and freezes everything it touches. The Buffer's inhabitants are small robots called Scribes. They used to keep the world's text in order, but they forgot how to move, edit and repair, because the Glitch stole their keys.

You recover the keys one by one, give them back to the Scribes, and in return the Scribes teach you how to use them. At the end you reach the Core File and restore it.

Tone: warm, a little funny, never condescending. Dialogue is short (two or three lines per NPC) and never blocks play for long.

Every NPC keeps its hint. The player can walk back to an NPC at any time and get the same hint again, word for word, as often as needed and at no cost.

### Worlds and levels

The game is split into worlds, and each world is a body of our own solar system: the Sun first, then the eight planets in order from the Sun. Each world has its own setting, NPCs and a small story beat, and it introduces one family of Vim commands. A world is made of levels.

| #   | World   | Setting and story beat                                                                                                                | Commands introduced                                                                 |
| --- | ------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1   | Sun     | You wake up in a blank buffer with no keys, in the last light. A lost Scribe asks you to find its lantern.                            | `h` `j` `k` `l`                                                                     |
| 2   | Mercury | A scorched rock where sentences are stepping stones. Broken words leave gaps you must jump.                                           | `w` `b` `e` `ge`, `W` `B` `E`                                                       |
| 3   | Venus   | Plateaus of very long lines above the clouds, with ledges you can only reach by jumping along the line.                               | `0` `^` `$`, `f` `F` `t` `T`, `;` `,`                                               |
| 4   | Earth   | Glitch debris litters the ruins of the old home world. Clear it, and learn that mistakes can be reverted.                             | `x`, `dd`, `d{motion}`, `u`, `Ctrl-r`, `.`                                          |
| 5   | Mars    | A dusty colony library of damaged sentences. The Scribes need typos fixed and words rewritten.                                        | `i` `a` `I` `A` `o` `O`, `Esc`, `r`, `cw`, `ciw`, `cc`                              |
| 6   | Jupiter | A giant planet whose storm bands are endless shelves of pages. Reaching the right page quickly is the whole game.                     | `gg` `G`, counts, `{` `}`, `%`, `H` `M` `L`, `Ctrl-d` `Ctrl-u`, `/` `?` `n` `N` `*` |
| 7   | Saturn  | Its rings are assembly lines where parts are duplicated and moved around. Selection is the key tool.                                  | `y` `p` `P`, `yy`, `v` `V`, `Ctrl-v`, text objects (`iw` `aw` `i"` `a(` `it`)       |
| 8   | Uranus  | A tilted, sideways world where everything is repetitive and the Scribes are exhausted. Automate the work.                             | `q` `@` `@@`, marks, registers, `:s`, `:g`                                          |
| 9   | Neptune | The final world, at the edge of the system. Every room combines everything. The Glitch is waiting at the end, guarding the Core File. | All of the above                                                                    |

Commands are listed in the order they are taught. The exact set per world can change during design, but a world must never require a command from a later world.

#### Level types

Every world follows the same rhythm so players always know what is expected of them.

| Type     | Purpose                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| Intro    | An NPC hands over a new key and shows it. The next room can only be solved with that key.                    |
| Practice | A safe room with no fail state, many small targets, and the new key as the only efficient way to reach them. |
| Puzzle   | A grid or text puzzle that needs the new key combined with keys from earlier in the same world.              |
| Review   | Mixes keys from earlier worlds. See [Repetition and muscle memory](#repetition-and-muscle-memory).           |
| Gauntlet | A timed run through many short challenges, scored on speed and keystroke count.                              |
| Boss     | End of world. A Glitch enemy that can only be beaten with everything from the world, under pressure.         |

A world has roughly 8 to 12 levels, with at least one Review and one Gauntlet before its Boss.

#### Puzzle and challenge kinds

- Reach: get the cursor to a marked cell or character.
- Clear: delete the Glitch cells (a word, a line, everything up to a character).
- Repair: turn a broken text into the target text. The target is shown next to it.
- Move: relocate or duplicate text from one place to another.
- Gate: a door opens only after a specific command was performed (for example a `dd` on the lock line).
- Chase: a hazard moves each turn and the player must reach the exit in a limited number of keystrokes.

Puzzles are authored as data, not code (see `levels/` in [Code layout](#code-layout)).

#### Progression

- Levels are played in order. Clearing a level unlocks the next one. Clearing a world's Boss unlocks the next world.
- Any cleared level can be replayed from a level select screen to improve its stars or time.
- Each level is identified as `world.level` (for example `2.4`) and shown on a map screen per world, with stars and a lock on levels not yet reachable.
- Difficulty ramps inside a world (small grids and one new idea first, larger text and combined commands later) and again across worlds (more text, tighter pars, less guidance).

#### Level list

Indicative content, to be refined while authoring. Type is I (Intro), P (Practice), Z (Puzzle), R (Review), G (Gauntlet), B (Boss).

**World 1, Sun**

| Level | Type | Name             | What the player does                                                                                       |
| ----- | ---- | ---------------- | ---------------------------------------------------------------------------------------------------------- |
| 1.1   | I    | First Steps      | Gain `h` `j` `k` `l` at once, shown as keycaps on the floor around the cursor. Follow four stars in order. |
| 1.2   | P    | Stepping Stones  | Collect 12 coins scattered in a small room using `hjkl`.                                                   |
| 1.3   | Z    | The Lantern Maze | A simple maze with dead ends.                                                                              |
| 1.4   | Z    | Narrow Paths     | Mazes that need counted moves, which seeds the idea of counts (`5l`).                                      |
| 1.5   | G    | Blink Run        | Timed coin run, three short rooms.                                                                         |
| 1.6   | B    | The First Glitch | Dodge a slow Glitch cell while reaching the exit.                                                          |

**World 2, Mercury**

| Level | Type | Name                | What the player does                                                                  |
| ----- | ---- | ------------------- | ------------------------------------------------------------------------------------- |
| 2.1   | I    | Broken Bridge       | Get `w`. Cross a bridge made of words, one jump per word.                             |
| 2.2   | I    | The Way Back        | Get `b`. Cross backwards.                                                             |
| 2.3   | P    | Word Hopping        | Touch 15 marked words with `w` and `b`.                                               |
| 2.4   | I    | Word Ends           | Get `e` and `ge`. Land on the last letter of a word.                                  |
| 2.5   | Z    | Punctuation Craters | `W` `B` `E` versus `w` `b` `e` in text with symbols.                                  |
| 2.6   | R    | Back to the Light   | Mixes world 1 and 2: maze with word gaps.                                             |
| 2.7   | G    | Crater Dash         | Timed run, keystroke-scored.                                                          |
| 2.8   | B    | The Splitter        | A Glitch rewrites the text ahead of you. Pick the right word motion for each rewrite. |

**World 3, Venus**

| Level | Type | Name               | What the player does                                               |
| ----- | ---- | ------------------ | ------------------------------------------------------------------ |
| 3.1   | I    | Edge to Edge       | Get `0`, `$` and `^`. Reach the far end of a long line in one key. |
| 3.2   | I    | The Leap           | Get `f` and `F`. Jump to a character on the line.                  |
| 3.3   | I    | Short Hop          | Get `t` and `T`. Stop just before a character.                     |
| 3.4   | P    | Ledge Practice     | 12 ledges, each reached by `f`, `t` or `$`.                        |
| 3.5   | I    | Again and Again    | Get `;` and `,`. Repeat a jump along a row of identical ledges.    |
| 3.6   | Z    | The Rope Bridge    | Combine `w` and `f` on one line.                                   |
| 3.7   | R    | Clouds and Cinders | Review of worlds 1 to 3. Constraint room: `l` is locked.           |
| 3.8   | G    | Cliff Run          | Timed.                                                             |
| 3.9   | B    | The Fall           | The line collapses as you move. Reach the exit in few keystrokes.  |

**World 4, Earth**

| Level | Type | Name               | What the player does                                                |
| ----- | ---- | ------------------ | ------------------------------------------------------------------- |
| 4.1   | I    | Loose Scrap        | Get `x`. Remove single-character Glitch cells.                      |
| 4.2   | I    | Whole Lines        | Get `dd`. Clear whole lines blocking a path.                        |
| 4.3   | I    | Oops               | Get `u` and `Ctrl-r`. A trap that needs an undo.                    |
| 4.4   | I    | Delete With Motion | Get `d{motion}` (`dw`, `d$`, `dt,`). Remove exactly what is needed. |
| 4.5   | P    | Junk Pile          | 15 pieces of scrap, each best removed with a different delete.      |
| 4.6   | I    | The Dot            | Get `.`. Repeat the last change across a row of scrap.              |
| 4.7   | Z    | Careful Cleanup    | Delete Glitch cells but keep the treasure next to them.             |
| 4.8   | R    | Scrap and Clouds   | Review of worlds 1 to 4.                                            |
| 4.9   | G    | Demolition Run     | Timed.                                                              |
| 4.10  | B    | The Compactor      | A wall of Glitch advances each turn. Clear it with few keystrokes.  |

**World 5, Mars**

| Level | Type | Name            | What the player does                                                    |
| ----- | ---- | --------------- | ----------------------------------------------------------------------- |
| 5.1   | I    | Writing Mode    | Get `i` and `Esc`. Type a missing word.                                 |
| 5.2   | I    | Where to Start  | Get `a`, `I`, `A`. Add text at the right spot.                          |
| 5.3   | I    | New Lines       | Get `o` and `O`. Insert lines above and below.                          |
| 5.4   | I    | One Letter      | Get `r`. Fix single-character typos.                                    |
| 5.5   | I    | Rewrite         | Get `cw` and `cc`. Replace words and lines.                             |
| 5.6   | I    | Inside the Word | Get `ciw`. Replace a word from anywhere inside it.                      |
| 5.7   | P    | Proofreading    | Fix 12 damaged sentences, each with a different kind of error.          |
| 5.8   | Z    | The Torn Letter | A full paragraph with many mixed errors and a par keystroke count.      |
| 5.9   | R    | Library Rounds  | Review of worlds 1 to 5.                                                |
| 5.10  | G    | Editor's Rush   | Timed.                                                                  |
| 5.11  | B    | The Overwriter  | A Glitch that rewrites a line every few turns. Restore the target text. |

**World 6, Jupiter**

| Level | Type | Name              | What the player does                                                          |
| ----- | ---- | ----------------- | ----------------------------------------------------------------------------- |
| 6.1   | I    | Top and Bottom    | Get `gg` and `G`.                                                             |
| 6.2   | I    | Counting Shelves  | Counts: `5j`, `3w`, `10G`, `:42`.                                             |
| 6.3   | I    | Paragraph Hops    | Get `{` and `}`.                                                              |
| 6.4   | I    | Matching Pairs    | Get `%`. Jump between brackets.                                               |
| 6.5   | I    | Screen Tour       | Get `H` `M` `L` and `Ctrl-d` `Ctrl-u`.                                        |
| 6.6   | I    | Search            | Get `/`, `?`, `n`, `N`, `*`. Find a book by title.                            |
| 6.7   | P    | Fetch Quest       | 12 books at scattered places in a long document.                              |
| 6.8   | Z    | The Misfiled Page | Navigate and edit across a long document with few keystrokes.                 |
| 6.9   | R    | Archive Rounds    | Review of worlds 1 to 6.                                                      |
| 6.10  | G    | Speed Reading     | Timed.                                                                        |
| 6.11  | B    | The Page Eater    | The Glitch deletes pages from the bottom up. Reach and repair a page in time. |

**World 7, Saturn**

| Level | Type | Name              | What the player does                                                       |
| ----- | ---- | ----------------- | -------------------------------------------------------------------------- |
| 7.1   | I    | Pick and Place    | Get `yy`, `p`, `P`. Duplicate a part.                                      |
| 7.2   | I    | Yank a Word       | Get `y{motion}` (`yw`, `y$`).                                              |
| 7.3   | I    | Cut and Paste     | `dd` and `dw` then `p` to move text.                                       |
| 7.4   | I    | Select            | Get `v` and `V`. Select then act.                                          |
| 7.5   | I    | Column Machine    | Get `Ctrl-v`. Edit a column of text.                                       |
| 7.6   | I    | Inside and Around | Text objects: `iw` `aw` `i"` `a"` `i(` `a(` `it`.                          |
| 7.7   | P    | Assembly Line     | 12 parts to duplicate and move.                                            |
| 7.8   | Z    | Reorder the Parts | Rearrange lines into a target order.                                       |
| 7.9   | R    | Forge Rounds      | Review of worlds 1 to 7.                                                   |
| 7.10  | G    | Production Run    | Timed.                                                                     |
| 7.11  | B    | The Duplicator    | A Glitch copies itself. Remove every copy while keeping the original data. |

**World 8, Uranus**

| Level | Type | Name               | What the player does                                                              |
| ----- | ---- | ------------------ | --------------------------------------------------------------------------------- |
| 8.1   | I    | Record             | Get `q` and `@`. Record a fix and replay it once.                                 |
| 8.2   | I    | Replay             | Get `@@` and counts (`10@a`).                                                     |
| 8.3   | Z    | The Assembly Belt  | 20 identical broken lines. Record once and replay.                                |
| 8.4   | I    | Marks              | Get `m{a-z}` and `'{a-z}`. Jump between workstations.                             |
| 8.5   | I    | Registers          | Get `"{a-z}y` and `"{a-z}p`. Hold several pieces at once.                         |
| 8.6   | I    | Search and Replace | Get `:s` and `:%s`. Fix a word everywhere.                                        |
| 8.7   | I    | Global             | Get `:g`. Act on every matching line.                                             |
| 8.8   | P    | Factory Floor      | Mixed repetitive tasks, each with a faster macro or substitution.                 |
| 8.9   | R    | Foundry Rounds     | Review of worlds 1 to 8.                                                          |
| 8.10  | G    | Overtime           | Timed.                                                                            |
| 8.11  | B    | The Jammer         | A machine that keeps breaking. Record the fix once, replay it as often as needed. |

**World 9, Neptune**

| Level      | Type | Name              | What the player does                                                                                  |
| ---------- | ---- | ----------------- | ----------------------------------------------------------------------------------------------------- |
| 9.1 to 9.5 | Z    | Rooms of the Core | Five large rooms, each combining commands from at least four earlier worlds.                          |
| 9.6        | R    | Everything Rounds | Full review, sampled by weakest Mastery.                                                              |
| 9.7        | G    | The Long Run      | Longest Gauntlet, mixed from all worlds.                                                              |
| 9.8        | B    | The Glitch        | Final boss, in phases. Each phase tests one world's commands. Restoring the Core File ends the story. |

After the story ends the Practice Dojo and all Gauntlets remain available, and a Daily Challenge (one seeded room per day, same for every player) can be considered later.

### Repetition and muscle memory

The goal is that Vim becomes second nature. Learning a command once is not enough, so repetition is a core mechanic and not an afterthought.

1. **Every key keeps coming back.** After a command is introduced, it appears in every later world, either as a required step or as the most efficient way to solve a room. Later puzzles are designed so that older keys stay on the critical path.
2. **Practice rooms use volume.** The Practice level for a new key asks for many short repetitions (at least 10) in varied layouts, not one clever puzzle.
3. **Review levels.** Placed between worlds and after the middle of each world. Each Review samples commands from earlier worlds using the Mastery data described below, favouring the ones the player is weakest at.
4. **Spaced repetition.** Each command has a Mastery level (0 to 5). It goes up when the player uses the command correctly and efficiently, and it goes down when the command is not used for a while or is used the slow way. The game schedules a short warm-up of due commands at the start of a session, using spaced intervals (for example 1 day, 3 days, 7 days, 14 days). The warm-up is skippable.
5. **Inefficiency is visible, not punished.** If the player repeats `l` six times where `w` would do, a Scribe comments on it and the level shows the par solution afterwards. Some rooms are built so the slow way is simply too slow (limited keystrokes or a Chase hazard), to push the player toward the better command.
6. **Constraint rooms.** Occasionally a room disables keys the player is over-relying on (for example `hjkl` locked, forcing `w`, `f`, `}`), so alternatives get practised.
7. **Remix.** The same skill is presented in fresh layouts. Practice, Review and Gauntlet levels are generated from templates with a seed, so replays are never identical but are still reproducible for tests and bug reports.
8. **Gauntlets build fluency.** Short, timed, scored on keystrokes and time, replayable for a better score. Personal bests are kept.
9. **Practice Dojo.** A free-play mode, unlocked after world 1, where the player picks any unlocked commands and drills them in remixed rooms with no story and no fail state. It is also where a player can retry a command whose Mastery has dropped.
10. **No mouse, no hand-holding in the late game.** Early on, the pressed key is shown in the HUD. From world 4 onwards the hints are opt-in, so players must recall the key instead of reading it.

#### Scoring

- Each level has a par keystroke count. Stars are awarded for completing it (1), under 1.5x par (2), and at par or better (3).
- The par is recorded as an actual keystroke string that the engine replays in tests, so a par can never be impossible.
- Stars never block progress. Only a Boss requires finishing the previous levels of its world.
- Mastery, stars and personal bests are part of the saved game state (see [Technical Details](#technical-details)).

#### Level data and testing

- A level is JSON: grid or text content, goal, allowed keys, par keystrokes, par solution, and the dialogue. A world is a list of level ids.
- Every level has an integration test that replays its par solution through the engine in Node and asserts the goal is reached in the par number of keystrokes.
- Every generated level template has a test that runs many seeds and asserts each result is solvable.
- A level may only require commands that are unlocked at that point in the story. A test checks this against the authored levels.

## Monetization

- Google Ads.
- One time subscription to remove all Google Ads.

## License

- No need to protect the Gameplay.
- Focus on protecting my code while letting me to opensource it and yet I should be able to make money through google ads. But others must not be allowed to sell it as it is.
- I guess I would need to use "fair code" license.

Decision: PolyForm Noncommercial 1.0.0. Others may read, modify and use the code for noncommercial purposes only, so nobody can resell it or run their own ad-funded copy. It is not OSI open source. `LICENSE` holds the text and `package.json` sets `license` to `PolyForm-Noncommercial-1.0.0`.

## Technical Details

- Store the game state (user's progress) in the local storage.
  - We should store automatically.
  - User can also have a save button.
  - User should be able to enter his player name (default: hjkl Enjoyer).
- Adopt a config as a service.
- Write unit tests and integration tests.
- Programming language: JS or TS.
  - Use pnpm.
- Adopt similar GitHub workflows we have here: `/home/mjb/projects/Ponos-OS/smart-novel/.github/workflows`.
  - One pipeline to build and run tests.
  - Use `@sematic-release` to create new versions.
  - For GitHub Pages you should use what I did here: `/home/mjb/projects/pdf-to-text/.github/workflows/deploy.yml`.
- We must have a nice build script in the `package.json` to bundle everything and have a standalone artifact which can be deployed and served as GH Pages.

### Foundation

The first piece of work is the repo foundation only: tooling, CI/CD, budgets and layout. No gameplay yet.

#### Repo and tooling

| Concern         | Decision                                                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package         | pnpm, a single package (no workspace), ESM, TypeScript in strict mode, `packageManager` pinned. Node and pnpm versions match `smart-novel`.                         |
| Bundler         | Vite with no plugins. Relative base so the static build works under a GH Pages sub-path. Output goes to `dist/`. The vitest config lives in the same file.          |
| Tests           | vitest. Unit tests sit next to the source, integration tests live in `tests/`. Node environment by default, a DOM only for `ui/` tests.                             |
| Lint and format | `oxlint` and `oxfmt`. No git hooks.                                                                                                                                 |
| Size budget     | `size-limit` enforces the game JS budget (60 KB gzipped, excluding the ad script) and fails CI when exceeded.                                                       |
| Scripts         | `dev`, `build` (typecheck, then Vite build into a standalone `dist/`), `preview`, `test`, `lint`, `format`, `size`.                                                 |
| Layout          | `src/core`, `src/anim`, `src/render`, `src/ui`, `src/levels`, plus `src/main.ts` and a root `index.html`. Each folder starts with one small module and a real test. |
| Boundary rule   | `core/` must not import from `render/`, `anim/` or `ui/`. A test scans the imports and fails when the rule is broken.                                               |
| Dependencies    | None at runtime for now. `@tweenjs/tween.js` is added when the animation work needs it.                                                                             |
| README          | Short, no emojis, with a note on the license.                                                                                                                       |

#### CI and release

Modelled on the `smart-novel` and `pdf-to-text` workflows, with deploys happening after a release.

- `build.yml`: runs on pull requests and pushes to `main`. Installs, lints, checks formatting, typechecks, tests, builds, runs `size-limit`, and uploads `dist/` as an artifact.
- `release.yml`: runs after a green `main` build (`workflow_run`). Runs `semantic-release` with the `conventionalcommits` preset, commits the `package.json` bump and the changelog.
- `deploy.yml`: runs only when the release produced a new version. Checks out the tag, builds, and publishes with the official `actions/upload-pages-artifact` and `actions/deploy-pages` actions (no `gh-pages` branch, no third-party deploy action).
- Release rules: `feat` is a minor release, `fix` a patch, breaking changes a major. `chore`, `docs`, `style`, `refactor`, `test`, `build` and `ci` do not release, so they do not deploy. The first `feat` or `fix` publishes the site.
- Out of scope for the foundation: the game itself, ads and the consent banner, the sprite atlas build step.

### Vim engine

The engine is the pure TypeScript heart of the game, in `src/core/`. It knows nothing about rendering, animation, the DOM or timers, so everything about it is tested in Node.

#### Model

- The world is a real text buffer (an array of lines) with true Vim semantics for words, columns and counts.
- Walls and gaps live in a separate per-cell mask, not in the text. A motion computes its target the way Vim would, then stops at the last free cell before a blocked one: `l` bumps a wall and `w` cannot jump over a gap. A command that would change a blocked cell is refused.
- State is immutable. `EngineState` holds the buffer, the cursor `{row, col}`, the remembered column for `j` and `k`, the mode, the pending input (count, operator, or a target still awaited by `f` or `t`), the registers, the last `f`/`t` search for `;` and `,`, and the undo stack.

#### API

- `step(state, key, rules) -> { state, events }` is the single entry point.
- A `Key` is one string per press (`h`, `Ctrl-d`, `Esc`), so par solutions are plain key strings that tests replay. Every press counts towards par, including count digits and `Esc`.
- `rules` carries the keys allowed in the current level. A key outside the set changes nothing and emits `locked`.
- Events are `moved`, `bumped`, `changed`, `locked` and `invalid`. The renderer, HUD and Scribes react to events, and the engine never calls them.
- A motion is one function `(buffer, cursor, count, arg?) -> target`. Operators (`d`, `c`, `y`) consume the range of a motion, so `dw`, `d$` and `dt,` need no code per motion.

#### Layout

`src/core/` is split into `buffer`, `motions/`, `operators/`, `input` (key and count parsing) and `engine` (`step`). It keeps to the existing rule that `core/` imports nothing from `render/`, `anim/` or `ui/`.

#### Scope and staging

- The API covers all nine worlds, but motions are implemented in world order, each with its world.
- The first cut is worlds 1 to 3: `h` `j` `k` `l`, `w` `b` `e` `ge`, `W` `B` `E`, `0` `^` `$`, `f` `F` `t` `T` `;` `,`, and counts.
- Editing, search, text objects, registers, macros and ex commands arrive with their worlds.
- Wherever the game deliberately differs from real Vim, the difference is listed next to the motion, and its fixtures are marked as game-specific so they never claim fidelity.

#### Testing

- A dev-only script (`pnpm fixtures`) runs real Neovim headless over a list of cases (buffer, keys, expected cursor and text) and writes JSON fixtures that are committed. vitest reads only the fixtures, so CI needs no Neovim. The script is re-run whenever a motion is added.
- Every motion gets fixtures plus hand-written edge cases: empty lines, start and end of the buffer, counts larger than the buffer, and blocked cells.

### Level system

Levels are data plus small pluggable rules. Editing one level never means editing another. Only a change to something shared (an engine motion, a goal rule) reaches every level that uses it, and the par replay tests catch that.

#### Delivery

- Each world is one static file, `public/levels/world-N.json`. The main bundle holds no level data, so the JS budget is untouched. The file is the only place that knows about the world: `worldNumber` (must equal `N`), `name`, `backdrop` (a key of the renderer's backdrops) and its `levels`. The app fetches `world-1.json`, `world-2.json`, ... until one is missing, so the order of the worlds is their `worldNumber`.
- Planned levels that are not authored yet are not listed anywhere in the code; this document is the roadmap.

#### Level format

A level is self-contained:

| Field        | Meaning                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------- |
| `id`         | `world.level`, for example `"1.3"`. The world part must equal the file's `worldNumber`.       |
| `name`       | Shown in the menu and the HUD.                                                                |
| `type`       | `intro`, `practice`, `puzzle`, `review`, `gauntlet` or `boss`.                                |
| `introduces` | Keys handed over in this level.                                                               |
| `lock`       | Optional keys switched off in this level (constraint rooms).                                  |
| `text`       | The buffer lines, exactly what the engine sees.                                               |
| `markers`    | A second grid with the same shape as `text`.                                                  |
| `legend`     | NPCs by letter: `{ name, lines }`, with the two or three lines of hint text.                  |
| `goal`       | `{ "kind": "reach" }` or `{ "kind": "collect" }`; more kinds arrive with their worlds.        |
| `par`        | The par solution in Vim notation (`"3l<C-d>"`). Its parsed length is the par keystroke count. |

Marker characters: a space is nothing, `#` a blocked cell, `@` the start, `*` the goal cell, `o` a coin, an uppercase letter an NPC defined in `legend`.

#### Allowed keys

- A level does not store its allowed keys. They are everything introduced by the levels before it and by itself, minus its own `lock`.
- A world file therefore never needs anything else to know what is unlocked, and moving a key between levels is a one-file edit.

#### Goal rules

Goal logic is an interface, and each kind of puzzle is one small file implementing it:

```ts
interface GoalRule {
  validate(layout): string[];
  start(layout): GoalState;
  update(goal, context): { goal; events };
  isComplete(goal, layout): boolean;
}
```

- `reach` (stand on `*`) and `collect` (every coin, then `*` if there is one) are the first two rules, registered by name.
- A new kind of puzzle (Repair, Chase, a Boss) is a new file implementing `GoalRule` and registered under a name. It needs no change to the runtime or to other levels.

#### Runtime

- `src/core/level/` is pure and wraps the engine's `step`. `startLevel(level, allowedKeys)` builds the engine state from `text` and the walls, and `play(session, key)` returns the new session and events.
- Every key press counts as a keystroke, locked and invalid ones included. A coin is collected when the cursor lands on it, not when a motion passes over it. After completion further keys are ignored.
- New events are `collected` and `completed`.
- Stars come from a pure function: 1 for completing, 2 for at most 1.5 times par, 3 for at most par.

#### Validation and tests

- `validateLevel` checks that `text` and `markers` have the same shape, there is exactly one `@`, only known marker characters are used, every NPC letter has a legend entry and every legend entry is used, the goal kind exists and its own `validate` passes, and `par` parses.
- Every authored level has an integration test that parses `par`, checks each key is in the level's allowed set, replays the keys through `play`, and asserts the level completes in exactly the par count.
- A test checks that the world files are numbered 1, 2, 3, ... with no gap and that each world's levels are numbered in order.

#### Scope

- Worlds table: all of World 1 (levels 1.1 to 1.6). Authored: 1.1 to 1.3. Gauntlet and Boss levels need timers and hazards and come later.
- Out of scope here: the other goal kinds, generated levels (Practice, Review, Gauntlet remixes), NPC interaction and hint UI, saving progress.

### Renderer and game loop

The first renderer piece makes levels playable in the browser: drawing, the loop, keyboard input and just enough wiring to play the authored levels. The HUD, the dialogue box, level select, saving, ads and the other eight backdrops are not part of it.

#### Drawing

- The glyph atlas is built once at startup from the system monospace stack (`ui-monospace, "JetBrains Mono", Menlo, Consolas, monospace`), so nothing is downloaded. Cell size comes from measuring the font, and the font size is the largest integer that fits the room in the viewport, within a minimum and a maximum.
- The atlas holds the 95 printable ASCII glyphs once per palette colour in one offscreen canvas. It is rebuilt only when the font size changes after a debounced resize.
- The canvas is a stage that fills the available area up to 1280 by 720 CSS pixels, which also bounds canvas memory. The room is centred on a board panel with two columns and one row of padding, and the fit accounts for that padding. The world backdrop covers the whole stage, and the room is centred on a board panel (the Surface colour, or the world's override of it).
- Static layer: a cached canvas with the backdrop, the board panel, the buffer text and the walls. It is redrawn only on a new level or a resize.
- Dynamic layer: drawn on top of the static layer in every active frame. It holds the cursor, coins, the goal, NPCs and ambient embers. Coins live here because they disappear when collected, so the static layer never changes during a level.
- The cursor is a drawn rectangle. The glyph under it is redrawn in the board colour so it reads as an inverse block. The cursor blinks from the time of the last input, and a key press always shows it.
- The Sun backdrop is a warm gradient with a glow near the top and a few slowly drifting embers. Walls are drawn with a dim colour, an addition to the main palette that is only used for terrain, and the goal in the Magic colour. NPCs, coins and the cursor use their palette colours.
- World 1 levels have a blank buffer (spaces), so the room reads as an empty buffer and the markers carry the content.

#### Loop and animation

- A key is applied to the engine immediately, so logic never waits on animation. The renderer interpolates towards the new state.
- The fixed-timestep accumulator waits until something is time-driven (Chase hazards, Gauntlet timers). The first cut has none, so the loop only advances animations.
- A glide takes a fixed 70 ms ease-out per move, whatever the distance. A new move retargets from the current interpolated position, so fast typing never queues up. Glides use `@tweenjs/tween.js`.
- A `bumped` event nudges the cursor about 0.15 of a cell for 90 ms in the direction of the key. A `collected` event plays a short expanding ring on the coin. A `locked` key shows nothing until the HUD exists.
- The loop is render-on-demand. A frame is requested only when input, a tween, ambient particles or a blink edge needs one. While tweens run it uses `requestAnimationFrame`. When only embers are moving it wakes at about 30 fps from a timer. When nothing moves it sleeps until the next blink edge, so an idle game stays near 0% CPU. It pauses on `visibilitychange`.
- Adaptive quality averages recent frame times while tweens run. When the average stays over budget, embers are dropped first.
- Reduced motion (`prefers-reduced-motion`) turns glides and bumps into instant changes, and switches embers and blinking off.
- Level changes: on `completed` the game waits about 800 ms and moves to the next authored level, then loops back to the first one. The UI and persistence piece replaces the loop.

#### Input

- `ui/input.ts` maps a `KeyboardEvent` to an engine `Key` (`Esc`, `Ctrl-d`, plain characters including a space). It ignores bare modifiers, composition, and combinations that use Alt or Meta, so browser shortcuts keep working.
- `preventDefault` is called only for keys the game handles: plain characters and `Esc`, and `Ctrl` combinations only when the level allows them. Key repeat is allowed, as in Vim.
- Touch devices keep the existing keyboard-required screen.

#### Testing

- Everything that does not touch a canvas is unit-tested in Node with injected time and schedulers: atlas rectangle math, font fitting, palette reading, glide retargeting, blink timing, the loop's dirty and sleep decisions, the quality controller, the particle pool, key mapping and the event-to-animation wiring in the game module.
- Canvas drawing is checked by running the dev server in a real browser, looking at the result and checking frame times against the 60 fps goal.

### UI and persistence

The HUD, the NPC dialogue box, the level select menu, the player name and saving. Mastery, settings, export/import, timers and the opt-in hints from World 4 are not part of it.

#### HUD

- A slim DOM bar above the stage: the level id and name, the keystroke count against par (`7 / 8`), the last pressed key in a keycap, the player name as an input, and the Save button.
- The keycap is shown in every world for now. A key the level has not unlocked turns the keycap red until the next key, which is the feedback the renderer piece left out.
- The bar is plain DOM fed by the game's view. It never touches the canvas.

#### NPC dialogue

- Walking onto an NPC cell opens the dialogue box. The NPC cell is not blocking.
- The box is a DOM element over the bottom of the stage with the NPC name and its two or three legend lines. Revisiting the NPC shows the same lines.
- While it is open, input goes to the box and not to the engine. Any key closes it, and that key is consumed so it does not also move the cursor.

#### Menu

- Tab opens and closes a DOM overlay over the stage, and Esc closes it. While it is open the game ignores keys.
- It lists the levels of the world with id, name, stars and a lock, the player name field and the Save button. The arrow keys move focus down and up through the levels, then the name field, then Save. Enter on a level starts it. A locked level cannot be started.
- Only World 1 exists, so only one world is listed. The list is built from the world's level list, so more worlds need no layout change.
- The player name is trimmed, limited to 24 characters, and an empty name becomes `hjkl Enjoyer`.

#### Progress rules

- A level is unlocked when the level before it in its world is cleared, and the first level always is. A Boss follows the same rule.
- Cleared levels can be replayed from the menu at any time. The current level is saved, so a returning player resumes there. If the saved level is missing or locked, the first level starts.
- Completing a level goes on to the next one as before. After the last authored level the player stays on a "More levels soon" state, and the menu is the way back. The loop to the first level is removed.

#### Save

- `src/save/` is pure and has no DOM dependency. The storage object is injected.
- The saved game is one JSON value under one localStorage key: `{ version, name, current, levels: { "1.1": { stars, best } } }`.
- Loading validates it. Corrupt data, an unknown version or unavailable storage (private mode, quota) gives a fresh save and the game stays playable. A failed write shows an "Unsaved" notice in the HUD.
- Autosave runs on level completion, level change and name change. The Save button writes the same data and shows "Saved".
- Stars only go up and `best` keystrokes only go down when a level is replayed.

#### Layout and input

- The HUD and the stage sit in one column. The stage fit subtracts the HUD height. The dialogue and the menu are positioned over the stage, so opening them never moves the board.
- Tab, Enter and Esc are not engine keys, so `preventDefault` is used for Tab and for the menu keys only.
- Buttons drop focus after a click, so a later Space or Enter goes to the game and not to a focused button.

#### Testing

- Save, unlock rules, formatters and the game's dialogue and level-flow logic are unit-tested in Node. HUD, dialogue and menu are tested against a DOM (`happy-dom`) in `src/ui/`. The whole flow is checked in a real browser.

### World 1 content

Levels 1.4 to 1.6 finish World 1. Counts, real-time hazards, a post-level par display, generated Gauntlet remixes and unlocking a next world are not part of it.

#### 1.4 Narrow Paths

- A long serpentine maze authored as data. Its key set is still `hjkl`, because counts belong to World 6 and a world never needs a later world's command.
- An NPC says that repeating a key gets tedious and that Vim has a shortcut for it, to be found later.

#### Rooms and the stopwatch (1.5 Blink Run)

- A level can have an optional `rooms` list of extra `{ text, markers }` rooms that follow the level's own `text` and `markers`. Every room is played with the level's goal kind, so `reach` and `collect` need no change.
- Finishing a room starts the next one and emits `roomChanged`. The keystroke count carries over, so the par string simply runs through all rooms in order. The level completes with the last room.
- Validation runs per room: shapes, one `@`, markers and the goal rule's own checks. NPC legend entries are matched against the letters of all rooms.
- A `timed` flag on a level starts a stopwatch at the first key and stops it when the level completes. It only reads the clock, so it needs no fixed-timestep loop and has no fail state. Stars still depend on keystrokes alone.
- The HUD shows the elapsed time while a timed level runs, refreshed by a DOM interval that exists only while the stopwatch runs. The best time is an optional field on the level's save record (the save version stays the same), and the menu shows it next to the stars.

#### Chase goal (1.6 The First Glitch)

- A new `chase` goal kind registered like the others. The goal data carries `patrols`: a list of `{ at, route }`, one per Glitch, where `at` is the cell the Glitch starts on and `route` its waypoint cells (a level may have several), and the level needs a `*` exit. The maze's own walls keep the Glitches inside.
- The Glitches move on their own clock, not on key presses: every half second each one takes one step, using the rule of the original Pac-Man ghosts. It starts heading left. At each step it looks at the open neighbour cells, ignores the one it just came from (unless it is at a dead end), and takes the one closest to its current waypoint in a straight line, preferring up, then left, then down, then right on a tie. Once it is within one step of the waypoint it heads for the next, and after the last it loops back to the first, so a Glitch tours the whole maze instead of circling one block. Nothing is random and nothing depends on the cursor, so the route is always the same. The clock starts at the first key of a room, pauses while a dialogue is open and starts over after a catch. A goal rule opts in with a tick interval and a tick function, which the game calls from its frame loop. The par string is replayed without ticks, so it only has to reach the exit without touching a Glitch's starting cell.
- If the cursor and a Glitch share a cell, whether the cursor walked onto it or it walked onto the cursor, the goal reports `caught`. The session restarts the room (cursor, Glitch and goal state back at the start) and keeps the keystroke count, so a catch costs stars. The HUD shows a short notice.
- The goal context carries the current keystroke count, and a goal rule can expose `hazards` (cells to draw). The renderer draws hazards in the danger colour with the `!` glyph in the dynamic layer.
- The par replay test checks that the par string reaches the exit without a catch.
- A Boss intro NPC explains the rule in two or three lines.

#### Testing

- Unit tests for multi-room play and room changes, the stopwatch, the chase rule (movement, walls, catch and restart), the save and layout validation of the new fields, and the extended par replay for every authored level.
- A real-browser run of 1.4 to 1.6.

### Worlds 2 and 3 content

Mercury and Venus: every level of the two tables except the Bosses (2.8 The Splitter, 3.9 The Fall), which have their own piece, [Bosses that change the board](#bosses-that-change-the-board-28-and-39). New goal kinds, Mastery data and non-ASCII text (the font atlas is ASCII only) are not part of it.

#### Several worlds

- The app loads the world files in order and joins their levels into one ordered list.
- Allowed keys are computed over that joined list, so World 2 starts with `hjkl` and World 3 also has the World 2 keys. The `lock` rule is unchanged.
- A level is unlocked when the previous authored level in the joined order is cleared, so 2.1 opens after 1.6 and 3.1 opens after 2.7 until 2.8 is authored. Adding a Boss later changes nothing.
- The menu is one list with a heading per world. Arrow keys move through it without caring about the headings. The saved `current` level already works across worlds.
- Each world has a backdrop: Mercury is a scorched grey-brown and Venus a yellow haze. The renderer picks the backdrop from the level's world, and the board colour and the glyph atlas follow it, so the cursor and the gameplay colours stay the same everywhere.

#### Forcing the new key

- Intro rooms lock the slow keys with the existing `lock` field, so only the new key can cross the room. Practice, Puzzle and Gauntlet rooms keep every key and rely on tight pars, so the slow way costs stars.
- Locks per level: 2.1 `l`; 2.2 `h`; 2.4 `l` `w`; 2.5 `l` `h` `w` `b` `e` `ge`; 2.6 `l`; 3.1 and 3.2 every horizontal motion from Worlds 1 and 2 (`l` `h` `w` `b` `e` `W` `B` `E` `ge` `gE`); 3.3 the same plus `f` `F` and `0` `^` `$`; 3.5 the same except `f` `F`; 3.6 `l` `h` `0` `^` `$`; 3.7 `l`. The Practice and Gauntlet rooms lock nothing.
- A marked cell that sits on a letter keeps the letter and shows it in the marker's colour (Magic for the exit, Treasure for a coin), so a goal or coin on a word does not cover the text. On a blank cell the marker's own glyph is drawn.
- Every par is found by searching the real engine for the shortest key sequence the level allows, so it is never a guess.

#### Levels

- No new goal kinds. The levels use `reach`, `collect`, rooms and `timed`, with real ASCII sentences in the text layer and the markers on word starts, word ends and characters.
- 2.1 to 2.7 follow the World 2 table and 3.1 to 3.8 follow the World 3 table. 3.7 reviews worlds 1 to 3 with `l` locked.

#### Testing

- The par replay covers every new level. Each Intro's par must use at least one key the level introduces.
- Unit tests for allowed keys across worlds, the unlock chain, the menu headings and the backdrop choice per world.
- A real-browser run through 2.1 and 3.1.

### Sequence goal and practice runs

Rooms replace the whole board, which is the wrong shape for practice: the cursor jumps to a new start and the level feels like a different one. A practice run is one long text with an ordered list of targets instead.

- A new goal kind, `sequence`, with the targets in the goal data: `goal: { "kind": "sequence", "targets": [[row, col], ...] }`. The markers layer needs no new symbol. Goal rules now also receive the goal's own data, so `reach` and `collect` are unchanged.
- Only the current target is live. Landing on it plays the pop ring, lights the next target and emits `targetReached`. Passing over a later target does nothing, so the order always holds. The level completes after the last target.
- The cursor is never reset between targets. The player carries on from wherever the last one left them.
- Validation: at least one target, every target is a valid cell that is not on a wall, the first is not the start, and no two consecutive targets are the same cell. `sequence` cannot be combined with `rooms`.
- Text lines keep their real length (no trailing padding), because `$` goes to the end of the line.
- The current target is drawn like the exit, and where it sits on a letter the letter is tinted. The HUD shows `done / total` next to the keystroke counter. A level with rooms shows `Room n / total` in the same place.
- Par is the keystroke count of the whole run and the par replay test covers it. The par is found greedily, one target after another from the real engine state, and checked by replay.
- Used by every level of Worlds 2 and 3 except the two coin-collecting Practice levels (2.3 and 3.4): the Intros, the Puzzles, the Reviews and the Gauntlets. Each is one text of four or five lines with 8 to 16 targets, and the Gauntlets are timed. 3.1 Edge to Edge alternates between `$`, `0` and `^` across indented lines. Maze Reviews (2.6, 3.7) keep their walls and put the targets along the path. Rooms are now only used by 1.5 Blink Run.

### Bosses that change the board (2.8 and 3.9)

The Splitter (2.8) and The Fall (3.9) need a board that changes while the player moves. Goal rules could observe the board but not change it, so the gap is closed in the goal rule interface instead of with a per-level field. Every later Boss that acts on the board (the Compactor, the Overwriter, the Page Eater, the Duplicator, the Jammer) uses the same channel.

#### Board edits

- `update` and `tick` of a goal rule may return `edits`, a list of `{ at, char?, wall? }`. `char` replaces the text cell, `wall` closes or opens the cell in the blocked mask. An edit that is out of the board is ignored.
- `play()` applies the edits in order to the engine text, the engine's blocked cells and the session layout's walls, so motions, other goal rules and the renderer all read one board. It then emits `shifted` with the changed cells. `play()` never mentions a goal kind, and a test fails if it does.
- A goal rule counts its own keystrokes in its state. The state is rebuilt by `start`, so a restart replays the same schedule from zero while the session's keystroke count carries over.
- After the edits, a cursor standing on a blocked cell emits `caught`, and the room restarts exactly as after a Chase catch (keystrokes kept). Edits that happen on a key where the exit was reached are the rule's concern, and authored levels avoid that.
- The goal rule context also carries `lines`, the current text of the board.
- `GoalData` is `{ kind } & Record<string, unknown>`. Each rule reads and validates its own parameters, so a new kind of puzzle never edits the shared types.
- A rule parses its parameters with a function that returns a `Result`, and `validate` turns a failure into its message. Nothing in this piece throws.

#### Goal kinds

- `fall` (3.9): `speed` columns collapse per keystroke from the left edge, closing that column in every row. An optional `grace` is the number of keystrokes before the first column falls, so the player can read the NPC first. The exit is `*`. A cursor that is not far enough ahead is caught, so repeating `l` loses to the front and only the long jumps win.
- `splitter` (2.8): the Mercury Boss tests the word motions by changing the text itself, not by closing paths. It is a list of `legs`, each `{ text, target, budget }`. `text` is the whole board while that leg is on, a rewrite of the level text of the same shape: punctuation sprinkled into words (`w` stops at every mark, `W` does not) and words glued together with `_` (`w` overshoots, `e` and `b` land right). `target` is the cell to reach, drawn like the exit, and `budget` is the most keys the leg may take.
  - Only the current leg is live. At the start the board shows the first leg's text. Landing on its target swaps the board to the next leg's text, so the old rewrite is undone, and the next target lights up. The HUD shows `done / total` and the level completes after the last target.
  - A leg that uses up its budget without reaching the target snaps the cursor back to where that leg began and gives the leg a fresh budget. The keystroke count keeps rising, so stars drop. The room is never restarted.
  - A leg's budget is its best keystroke count plus one. The legs are generated by searching the real engine, and each leg is kept only if exactly the motion it teaches is needed.
  - The legs go through `w`, `W`, `e`, `E`, `b`, `B` and `ge` once each, then through all seven again in other sentences, then four mixed legs that need two different motions. A test checks that each of the seven motions is the only way to the cheapest answer in at least two legs.
  - A result from a goal rule may also carry a `cursor`, which `play()` applies like an edit, and a `snapped` event is emitted for the game to animate and for the HUD to show a notice.
- A goal rule may declare `opening(goal, lines)`, the edits that apply when the room starts and after every restart, so a board can begin rewritten.
- Both Bosses have an NPC that explains the rule in two or three lines, and neither locks a key.

#### Renderer

- On `shifted` the game hands the renderer the current text and walls and the static layer is redrawn once. Reduced motion changes nothing, as no animation is added.

#### Testing

- Unit tests for edit application (text, walls, out of range), caught on a blocked cursor, restart replaying the schedule, the two rules and their validation, the snap back, and the boundary test that `play()` names no goal kind.
- The par replay covers 2.8 and 3.9. Their pars come from a search of the real engine under the schedule.
- A real-browser run through both Bosses.

## Rendering, Animation & Performance

### Platform

- Desktop only. Vim needs a physical keyboard, so touch devices get a "needs a keyboard" screen instead of the game.
- Must stay smooth on low-end laptops, not just fast machines.

### Stack decisions

| Concern                                    | Decision                                                              | Why                                                                                                                          |
| ------------------------------------------ | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Language                                   | TypeScript, no WebAssembly                                            | The work is grid and string manipulation. WASM adds a toolchain and JS boundary cost, and Canvas calls go through JS anyway. |
| Vim engine                                 | Own small motion/operator engine                                      | Real vim-in-WASM ports are multi-MB. Each unlock maps to one motion, which is easy to unit-test.                             |
| World renderer                             | Canvas 2D, no game engine (no Pixi/Phaser)                            | A 2D grid does not need WebGL. Engines add hundreds of KB.                                                                   |
| UI (HUD, dialogs, name input, save button) | Plain DOM and a small hand-written CSS file, palette as CSS variables | Accessible, and keeps ad containers outside the canvas. No Tailwind.                                                         |
| UI animation                               | CSS transitions / Web Animations API                                  | Runs on the compositor, no JS cost.                                                                                          |
| World animation                            | `@tweenjs/tween.js`                                                   | A few KB. The game owns the loop and calls `update(now)`, so idle frames can be skipped.                                     |
| Frame animation, particles                 | Hand-written (frame index from elapsed time, small object pool)       | Too small to justify a dependency.                                                                                           |

GSAP was rejected: it is much larger, runs its own animation loop, and is not open source.

### Visuals

- Glyph-first: terrain and text are drawn as glyphs on a grid from a pre-rendered glyph atlas (one per palette colour), never `fillText` per cell per frame.
- The player cursor is a drawn rectangle (blink and glide), not a sprite.
- NPCs are glyph compositions. ASCII-authored sprites (strings mapped to palette keys) are allowed for the occasional special character. Every row of a sprite must have the same length, enforced by a unit test.
- Sprites are packed into a single atlas at build time. The sprite API stays `drawSprite(name, x, y)` so the source format can change later without touching callers.

### World backdrops

The game happens in space, so every world has a backdrop that looks like the star or planet the player is on. Only the backdrop changes. The cursor, its blink and glide, and the gameplay colours (cursor, NPCs, collectibles, hazards, text) stay the same in every world, so puzzles keep the same contrast everywhere.

| World   | Backdrop                                                       |
| ------- | -------------------------------------------------------------- |
| Sun     | Warm glow, slow drifting embers and flares                     |
| Mercury | Grey, cratered ground, hard shadows, a huge sun on the horizon |
| Venus   | Thick yellow-orange cloud banks drifting slowly                |
| Earth   | Blue and green horizon, thin clouds, the Moon in the sky       |
| Mars    | Rust-red dust, faint dust storms, two small moons              |
| Jupiter | Horizontal storm bands and a slow swirling red storm           |
| Saturn  | Pale gold haze with the rings arching across the sky           |
| Uranus  | Cyan-green haze, faint rings seen edge-on                      |
| Neptune | Deep blue, fast streaking winds, a dim distant sun             |

- A backdrop is part of the cached static layer: a gradient plus a few glyph or sprite decorations, drawn once per level. Ambient motion (drifting stars, clouds, embers) uses a handful of objects from the existing particle pool, never a full-screen animated effect.
- Each world supplies a small palette override for the board background, set through the same CSS variables as the main palette. Text and gameplay colours are never overridden.
- Ambient motion is the first thing dropped by adaptive quality, and it is off under `prefers-reduced-motion`.

### Rendering rules

- Fixed timestep for game logic, `requestAnimationFrame` for rendering, with interpolation for movement. The cursor glides between cells instead of snapping.
- Render on demand: draw only when something changed (input, active tween, particles, blink). An idle game costs about 0% CPU.
- Two layers: a cached static layer (terrain, text) and a small dynamic layer (cursor, NPCs, particles). Redraw the static layer only when the buffer changes.
- HiDPI: backing store is CSS size multiplied by `devicePixelRatio`, capped at 2. Sprite scale is an integer and `image-rendering: pixelated` is set so pixel art stays crisp.
- Pause on `visibilitychange`. Honour `prefers-reduced-motion` by replacing glides and shakes with instant changes.
- Adaptive quality: when frame time stays over budget, reduce particle counts and ambient effects first.

### Ads

- Ads live in DOM containers outside the canvas and never overlap it.
- Reserve their space up front to avoid layout shift.
- Load the ad script after first interaction or when the browser is idle, so it does not delay the first playable frame.
- Show a consent banner for regions that require it.

### Budgets

Proposed, to be tightened once there is a real build to measure.

- Game JS under 60 KB gzipped, excluding the ad script.
- First playable in under 1 s on a mid-range laptop over a 4G connection.
- 60 fps during movement, with no frame over 16 ms in a busy scene.
- A CI check fails the build when the bundle exceeds its budget (for example `size-limit`).

### Code layout

```
core/     pure TS: grid, Vim motion engine, level rules (no DOM, tested in Node)
anim/     tween manager, frame clock, particle pool
render/   Canvas 2D: static layer, dynamic layer, glyph atlas
ui/       DOM: HUD, dialog, name input, keyboard-required screen
levels/   JSON level data served as config
```

`core/` must not import from `render/`, `anim/` or `ui/`, so unit and integration tests run in Node without a browser.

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

### First Steps and the key pad

The first level used to hand over `l` alone, on a board where the NPC could not be reached, and the three other keys came in a second level. A newcomer saw a blinking cursor and nothing to press. The two levels are now one.

- 1.1 First Steps hands over `h` `j` `k` `l` together. It is a sequence goal of four stars (right, down, left, up), so every key is needed. The NPC stands on the route to the first star, so the player meets it on the first move.
- NPC lines may contain `{playerName}`, replaced with the saved player name when the dialogue is shown. 1.1 greets the player with it.
- Key pad: on a level that introduces any of `h` `j` `k` `l`, the renderer draws each introduced key as a keycap on the floor next to the start cell (`k` above, `j` below, `h` left, `l` right), in the static layer. It is derived from `introduces`, so no extra level field. Cells outside the board are skipped.
- Level ids of World 1 after the merge: Stepping Stones is 1.2, The Lantern Maze 1.3, Narrow Paths 1.4, Blink Run 1.5 and The First Glitch 1.6. Ids 1.2 to 1.6 now name different levels than before, and there is no save migration, so a save made earlier shows its stars on the wrong levels. Clearing the local save fixes it.

### Solar system world picker

- There is no Map button. Worlds are picked on a solar system (the Sun and the eight planets) fixed at the bottom left of the window, left of the stage, and big enough to spot. Clicking an open world moves the player to it: the saved level if it is in that world, else its first level not cleared yet, else its first level. A world is open when its first level is unlocked, so a world that is not authored yet is always locked.
- Each body is painted in CSS only (gradients for bands, craters, continents and the Sun's surface, plus a ring for Saturn that passes behind and in front of it), so no image is loaded.
- Planets orbit at different speeds, pause while one is hovered and grow a little on hover. Reduced motion stops the orbits.
- Tab still opens the level list (stars, times, replaying a cleared level); it no longer holds the name or Save.
- The player name is an input in the HUD. Editing it only changes the name in memory; the Save button writes the name and the game state together (autosave on level changes writes them as well).
- First visit: with no stored save, a welcome overlay with a large solar system opens and cannot be closed, and only the Sun is open. Nothing is written to storage until the Sun is picked, so a reload before that shows the welcome again. Returning players resume at their saved level.
- The world backdrop and the overlays fade to transparent at their edges instead of ending in a rounded box.

### World 4 content (Earth)

Levels 4.1 to 4.9 of the World 4 table. The Boss (4.10 The Compactor) has its own piece. The hint opt-in from World 4 and Mastery are not part of it.

#### Editing in the engine

- New keys: `x`, `d` with a motion, `dd`, `u`, `Ctrl-r` and `.`. `d` alone unlocks only `dd`; `d` with a motion needs the key `d` in the allowed set, and the motion must be allowed too.
- A delete takes the range of the motion the way Vim does: `e`, `E`, `ge`, `gE`, `$`, `f` and `t` include the end cell, the others do not. `dw` stops at the end of the line, and an exclusive motion that ends at column 0 of a later line ends on the previous line instead (as a whole-line delete when it starts in the indent). A delete that covers a blocked cell is refused with `bumped`. Deleting lines moves the blocked rows below them up; walls on a row do not move with text deleted on that row.
- `dd` with a count on the last line does nothing. Counts are only usable once a level has introduced them.
- Undo and redo keep one snapshot per command (text, cursor, blocked cells). `.` replays the keys of the last change and is not a change itself. Every successful change emits `changed` with `by` set to `edit`, `undo` or `redo`, and `moved` when the cursor moved.
- `tests/fixtures/edits.json` is recorded from Neovim (`pnpm fixtures`) and the engine is tested against it. `.` with a count is not supported and is not recorded.

#### The clear goal

- `goal: { "kind": "clear", "glitch": "%", "needs": ["undo", "redo"] }`. The glitch cells are the cells of the text that hold the glitch character, drawn in the danger colour with their own character. `needs` is optional: the level only opens after those moves were used.
- The level is complete when no glitch cell is left and the text without the glitch characters (runs of spaces collapsed, blank lines dropped) equals the starting text minus the glitch. Deleting a line that is not glitch blocks the goal until it is undone, and the spaces a `dw` takes along do not matter.
- Goal rules may now read the starting text in `start`.
- The renderer keeps the board the size of the room while lines are deleted.

#### Levels

- Earth has a blue backdrop. Texts keep a blank first line for the NPC and start the cursor under it. 4.2 and 4.4 lock `x`, 4.8 locks `h` and `l`.
- 4.3 needs an undo and a redo. 4.5, 4.7 and 4.9 are the Practice, Puzzle and Gauntlet (timed) rooms.
- Pars come from a greedy search of the real engine, one piece of glitch after another, so they are valid but not proven to be the global minimum.
