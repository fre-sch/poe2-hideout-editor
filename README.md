# poe2-hideout-editor

A free Path of Exile 2 hideout editor, that requires no login, does not spy on
you, shows you no ads, keeps all your data your own.

Edit `.hideout` files in your browser: move and rotate many doodads at once,
place them along lines, curves, ellipses and grids, organise them in layers and
groups.

**[Open the editor](https://fre-sch.github.io/poe2-hideout-editor/)**

![The editor with a garden in Felled Hideout: layers and groups on the left, the hideout seen from above on the right](docs/screenshots/overview.png)

## How it works

1. Export your hideout in the game, and **Load** the `.hideout` file. Or start a
   **New** one from any of the game's hideouts.
2. Edit it. What you work on is kept in your browser.
3. **Export .hideout**, and import the file in the game.

Only place decorations you own, the editor cannot know which ones those are.

## Layers and groups

<img align="right" width="320" src="docs/screenshots/layers.png" alt="The layer list with the groups Basics, Court, Hedges, Avenue and Orchard">

The game sees one heap of decorations. Here they are sorted into layers, and
layers into groups.

- Every layer has a colour, so the view shows what belongs to what. Pick another
  whenever you like.
- Click a layer to select everything in it. Click a group to move and rotate all
  of its layers at once.
- Hide a layer to get it out of the way. Hidden layers are not exported, so this
  is also how you export a part of a hideout.
- Lock a layer to protect it from stray clicks.
- Duplicate a layer or a whole group.
- Drag layers and groups to put them in order, or to move a layer into another
  group.

Layers and groups are kept in the project. The game's own file has no place for
them.

<br clear="right">

## Arrays

An array places doodads along a shape. Select what it is to be made of, press
**Add array**, and choose the shape. It stays an array: drag its handles or
change a number, and the doodads follow.

| Grid | Ellipse | Polygon |
| :---: | :---: | :---: |
| ![Trees in a grid](docs/screenshots/array-grid.png) | ![Colonnades and statues along an ellipse](docs/screenshots/array-ellipse.png) | ![Benches and lanterns along a hexagon](docs/screenshots/array-polygon.png) |
| Rows and columns: orchards, paving, market stalls | Rings and ovals, evenly spaced | Three corners or more, doodads on the corners or on the edges |

| Line | Curve |
| :---: | :---: |
| ![Trees and flower pots along a line](docs/screenshots/array-line.png) | ![Bushes along a curve](docs/screenshots/array-curve.png) |
| From one end to the other: fences, avenues | Two handles to bend it: hedges, winding paths |

![The settings of an array: shape, rotation, randomness and source](docs/screenshots/array-settings.png)

- **Mix doodads** in one array, in turn or at random. The same goes for their
  variations.
- **Rotate the doodads** to follow the shape, or by a fixed step from one to the
  next.
- **Add randomness** to position and rotation, so a forest does not look
  planted. Regenerate the seed until you like it.
- **Align** the arrays of a group on one centre, for rings within rings.
- **Detach** an array to turn it into ordinary doodads, and edit each by hand.

## Projects

<img align="right" width="320" src="docs/screenshots/projects.png" alt="The Projects sidebar with four projects, the one being worked on marked as open">

Every hideout you work on is a project, with its layers, groups and arrays.
There is nothing to save: each change is kept in your browser as you make it,
and the last project is open again when you come back.

**Projects** lists them all, the latest on top.

- Open another project to switch between hideouts.
- Duplicate a project before trying something, there is no undo.
- Rename or delete a project.
- **Save as file** for a backup, to move to another browser, or to share. **Load**
  brings it back, with everything in it.

Projects never leave your browser by themselves. That also means that clearing
the browser's site data deletes them, so save those worth keeping as files.

<br clear="right">

## And also

<img align="right" width="300" src="docs/screenshots/palette.png" alt="The doodad palette, searched for garden">

- **Palette**: search doodads by name, category and tag, see their outline, and
  drag them into the view.
- **Outlines** of the doodads and of the hideout, made from the game's files.
  Tree crowns, which the game hides when they block the camera, can be switched
  off.
- **Many doodads at once**: move them, rotate them, spread them out, or
  duplicate them with `D`.
- **Variations and mirroring** for each doodad.
- **Another hideout or language**: change the hideout a project is for, or the
  game language its file is written in.
- **Export limit**: the game imports 750 doodads and drops the rest without
  saying so. The editor warns you before that happens.
- **Theme**: change the colours of the editor.
- **Manual**: built in, press `H`.

<br clear="right">

## Good to know

- There is no undo.
- Projects are kept in one browser only, see [Projects](#projects).
- The line around the hideout is a guide. The game decides where a doodad may
  stand.

Very much a *scratch-your-own-itch*-project at this time. Found a problem, or
have an idea?
[Open an issue](https://github.com/fre-sch/poe2-hideout-editor/issues).

## Development

    npm ci
    npm run dev      # dev server
    npm run build    # production build into dist/
    npm run preview  # serve the production build
    npm test         # vitest
    npm run format   # prettier over src/

Built with [Preact](https://preactjs.com/), [Konva](https://konvajs.org/) and
[Vite](https://vite.dev/).

## Wishful thinking

* Copy/paste of a selection, also from one project to another

## Licence

[CC0 1.0](LICENSE)
