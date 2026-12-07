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
