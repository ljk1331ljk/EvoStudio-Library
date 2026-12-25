# EvoStudio library

The default robots, playfields and missions of [EvoStudio](https://evo-studio-browser-ide.replit.app/).
Every copy of EvoStudio reads this repo when it starts, so what is here is available to everyone without
importing anything, and a change here reaches everyone within a few minutes, with no new version of the app.

Only the owner of this repo publishes here. Anyone can make a library of their own: copy
[EvoStudio-Library-Template](https://github.com/ljk1331ljk/EvoStudio-Library-Template) and follow its README.
People add your library in EvoStudio under **📚 Library › Add library**.

## What is in it

| Folder | Files |
| --- | --- |
| `robots/` | `*.robot.json`: robots, as **Export robot** saves them |
| `missions/` | `*.mission.json`: a mat, props and objectives, as the **Mission Builder** exports them |
| `playfields/` | `*.playfield.json`: props on a mat, without a mission |
| `maps/` | `*.map.json`: mats of your own |

`evostudio.json` lists everything; the workflow in `.github/workflows` rebuilds it on every push
(or run `node scripts/build-index.mjs`). The file format is described in the template's README.

## Mission format

Missions are not limited to a zone and a prop. The simulator accepts all of this in a `*.mission.json`, so a game with
randomised layouts, props at height and rules with conditions can be written as data (the WRO files here are examples;
`scripts/make-wro.mjs` and `scripts/lego.mjs` generate them):

* **Props** (`objects`): boxes, cylinders, balls and corners; `kind: "model"` (LEGO bricks as an LDraw composite, with a
  collision `shape`); `kind: "assembly"` (a few solids put together: `parts` of `box`, `cyl`, `cone`, `pyr`); `z` for a prop that
  stands on a shelf or a bench; `mass` in kg; `movable`.
* **Objectives** (`mission.objectives`): `type` `robot`, `prop`, `stay` or `moved` (taken away from where it was placed), with
  `zone`, `whole` (completely in) or `touch` (partly in is enough), `not` (out of the zone), `any` (more props, any of them
  does), `target` (into another prop), `z: [low, high]` (at that height), `needs: [objective ids]` (counts only with those),
  `if: { prop, spot }` (counts only in that random layout; spot -1 = left out, -2 = anywhere; for a `sets`, `start` or `paint`
  group the key is the group id or `group:n`), and `group` (one line on the score card).
* **Mission**: `timeLimit`, `groupMax: { "group name": points }` (caps what a group can earn, like "the best three count"),
  `hideZones: true` (the mat already prints its areas).
* **Random layouts** (`mission.random.groups`): `spots` (deal props onto spots, some left out; a spot can have `z`), `area`
  (anywhere in one or more rectangles, `stack` to let them lie on each other), `sets` (a list of configurations), `start`
  (where the robot starts) and `paint` (colour props from a palette, `counts` for exact numbers).

`node scripts/build-index.mjs` checks that the props and objectives a mission names exist.
