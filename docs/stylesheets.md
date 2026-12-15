# Views and stylesheets of `of-lang ui`

**Draft.** `of-lang ui` reads this format, and may still change it.

`of-lang ui` draws a package as a map. A **view** chooses what the map
shows: what to show and hide, how to group and order it, and where boxes go
next to each other. A **stylesheet** says how the view looks: the drawing,
the colors, and exact positions. Any view can be drawn with any stylesheet.

Views and stylesheets are part of the language, with no authority: they
define nothing, and they change nothing that the package means.
[Views and stylesheets](https://github.com/openfjord/of-lang/blob/main/language/reference/view.md)
in the reference gives their format and rules; this page says how
`of-lang ui` draws them. `of-lang check` reads them, and reports what is
wrong with them as warnings.

## The package in the examples

Every example on this page presents the package `@acme/platform`,
in the folder [`examples/platform`](https://github.com/openfjord/of-lang/tree/main/examples/platform) of the of-lang repository. Its definitions are
in these files:

| File | Kinds | Value types | Links |
|---|---|---|---|
| `defs/service.of.yaml` | `Service`, `PublicService` and `SharedService`, which extend `Service` | | `ownedBy`, `dependsOn`, `readsTable`, `writesTable` |
| `defs/table.of.yaml` | `Table`, `DataClass` | | `holdsData` |
| `defs/privacy.of.yaml` | | | `handlesData`, `declaresData` |
| `defs/backups.of.yaml` | `Region`, `Backup` | `Sensitivity`, `Day` | `backupOf`, `storedIn` |
| `defs/names.of.yaml` | | `Name`, `Seconds`, `URL`, `Percent` | |
| `defs/team.of.yaml` | | | `dependsOnTeam` |
| `defs/regions.of.yaml` | | | `runByTeam`, `servesSalesRegion` |

The package has two tags, `privacy` and `backups`. It uses the kind `Team`
from its dependency `@acme/org`.

## The default view

With no view, `of-lang ui` draws every definition with the stylesheet
`flat`, the map of boxes:

- The package is a large box. Each file of `defs/` is a band in it, with the
  name of the file on top. `@acme/org` is a smaller box beside it, which
  holds only `Team`.
- Each kind, value type, action and actor is a box in the band of its file.
  The box of a kind has a row for each field and for each link that the kind
  gives a count. In the band of `defs/service.of.yaml`, `Service` is above
  `PublicService` and `SharedService`, since they extend it.
- Each link is an arrow from its `from` kind to its `to` kind: `holdsData`
  goes from `Table` to `DataClass`. A link that the package only derives is
  dashed. The map draws only the arrows of the box that you select.
- Rules and docs are not boxes. When you select `Backup`, the panel beside
  the map lists the rules that name it, such as `backupInAllowedRegion`.
- The tags `privacy` and `backups` are switches above the map. Switch off
  `backups`, and the boxes that only `backups` tags leave the map.

## A first view

```yaml
# views/privacy.yaml
is: View
title: Privacy
stylesheet: printed
show:
  - { tag: privacy }
```

```yaml
# views/printed.yaml
is: Stylesheet
title: Printed
extends: flat
style:
  - select: { kind: DataClass }
    color: crimson
```

The view shows only what carries the tag `privacy`, so `Region`, `Backup` and
the rest of the backups leave the map. It draws with the stylesheet
`printed`, which makes the box of `DataClass` crimson.

## Where views and stylesheets are

Each view and each stylesheet is a file in the folder `views/` of the
package, and says which it is with `is: View` or `is: Stylesheet`. The name
of the file, without `.yaml`, is its name: `views/privacy.yaml` is the view
`privacy`. A name is lowercase letters, digits and hyphens, and starts with
a letter.

`of-lang ui` opens the view `default` first, from `views/default.yaml`.
Without that file, `default` shows every definition. The pickers above the
map choose a different view, and draw it with a different stylesheet: one
of `views/`, or one that comes with of-lang.

## Selectors

A selector chooses definitions. `show`, `hide` and `groups` of a view, and
`style` of a stylesheet, take selectors. A selector is an object of conditions, written
between braces:

```yaml
{ kind: DataClass }              # the kind DataClass
{ link: holdsData }              # the link holdsData
{ valueType: Seconds }           # the value type Seconds
{ extends: Service }             # PublicService and SharedService, but not Service
{ tag: backups }                 # each definition that carries the tag backups
{ file: defs/table.of.yaml }     # Table, DataClass and holdsData
{ package: "@acme/org" }         # Team, the one definition that the package uses from @acme/org
{ future: true }                 # each future statement
{ pending: true }                # each definition that a pending change adds, removes or updates
```

`action` and `actor` choose an action or an actor by its name, as `kind`
chooses a kind.

A selector with two conditions chooses what meets both:

```yaml
{ tag: privacy, file: defs/service.of.yaml }   # what carries privacy in service.of.yaml:
                                               # Service, PublicService, dependsOn, readsTable, writesTable
```

A list of selectors chooses what meets one of them:

```yaml
- { kind: Service }
- { extends: Service }     # together: Service, PublicService and SharedService
```

A name in a selector is a definition of the package, or one that it
imports, such as `Team`.

## The keys of a view

#### `title` and `description`

```yaml
title: Privacy
description: What a privacy review reads.
```

The picker shows the title, and the description under it. Without a title,
it shows the name of the file. A stylesheet has them too.

#### `stylesheet`

```yaml
stylesheet: printed
```

The stylesheet that draws the view: one of `views/`, or `flat`, `hex` or
`2.5d`. Without it, the view draws with `flat`. The stylesheet picker draws
the view with a different one, without changing the file.

#### `show`

```yaml
show:
  - { tag: privacy }
```

The map shows only what the list chooses. Without `show`, it shows every
definition.

#### `hide`

```yaml
show:
  - { tag: privacy }
hide:
  - { file: defs/names.of.yaml }
```

The map hides what the list chooses. This map shows what carries `privacy`,
except the value types of `defs/names.of.yaml`: `Name`, `Seconds`, `URL`
and `Percent` carry `privacy`, but they are hidden. When `show` and `hide` both
choose a definition, it is hidden.

An arrow shows only when the boxes at both of its ends show. Hide `Table`,
and `holdsData`, `readsTable` and `writesTable` leave the map with it.

#### `order`

```yaml
order:
  - defs/table.of.yaml
  - defs/service.of.yaml
```

The band of `defs/table.of.yaml` comes first, then the band of
`defs/service.of.yaml`. The other bands follow, in the default order.

#### `groups`

```yaml
groups:
  - title: Services
    select:
      - { kind: Service }
      - { extends: Service }
  - title: Data
    select:
      - { kind: Table }
      - { kind: DataClass }
```

Each group is a band that the view adds. `Service`, `PublicService`
and `SharedService` move from the band of `defs/service.of.yaml` into a band
named Services. `Table` and `DataClass` move into a band named Data. The
groups come before the bands of the files, in the order of the list. A
definition that two groups choose is in the first one.

#### `anchors`

Next to a box only: see [anchors](#anchors).

## The keys of a stylesheet

#### `extends`

```yaml
extends: hex
```

The drawing that the stylesheet starts from, one of the three that come
with of-lang. Without it, `flat`.

| Stylesheet | Draws |
|---|---|
| `flat` | the map of boxes: bands of boxes, with arrows between them |
| `hex` | a map of hexagons: each definition is a cell, next to what it links to, and files and packages are areas of cells |
| `2.5d` | the hexagons in perspective, as in a photo of a board game: the selected cell and the cells its arrows reach rise by their number of links, and arrows are arcs |

`hex` and `2.5d` are prototypes: of the keys below, they use only `css`, so
far. `style` and `anchors` draw on `flat`.

#### `style`

```yaml
style:
  - select: { tag: privacy }
    color: "light-dark(#2f6fb0, #7fb0e6)"
  - select: { kind: DataClass }
    color: crimson
    emphasis: strong
  - select: { future: true }
    emphasis: faint
```

Each item gives its properties to what its `select` chooses. Every box and
arrow that carries `privacy` is blue, dark on a light page and light on a
dark page, except `DataClass`, which is crimson,
with a thick border. Future statements are pale.

The items apply in the order of the list, and a later item wins: `DataClass`
carries `privacy`, so the first item makes it blue, and the second makes it
crimson. Its `select` takes one selector, not a list.

| Property | Values | What it changes |
|---|---|---|
| `color` | a CSS color | the color of the box or the arrow |
| `emphasis` | `strong`, `normal`, `faint` | `strong` gives a thick border or line, `faint` makes it pale |
| `collapsed` | `true`, `false` | with `true`, the box shows only its name, with no rows |

`color` takes any color of CSS (Cascading Style Sheets):

```yaml
color: crimson                          # one of the color names of CSS
color: "#2f6fb0"                        # hex, in quotes, since YAML reads # as a comment
color: oklch(55% 0.15 250)              # rgb(), hsl(), oklch() and the other functions of CSS
color: "light-dark(#2f6fb0, #7fb0e6)"   # the first on a light page, the second on a dark page
```

A color with no `light-dark()` is the same on light and dark pages. The map
keeps the text of a box readable on its color: dark text on a light color,
light text on a dark one.

#### `css`

`css` is CSS for what the properties cannot say.
The map adds it to its page as it is.

```yaml
css: |
  .of-box[data-sort="valueType"] { font-style: italic; }
  .of-band[data-group="Data"] { background: #fff7ed; }
```

The names of value types are in italics, and the band Data is a light
orange. The map marks its parts so that CSS can choose them:

| Part | Class | Attributes |
|---|---|---|
| a box | `of-box` | `data-name`; `data-sort`, which is `kind`, `valueType`, `action` or `actor`; `data-file`; `data-package`; `data-tags`, the tags separated by spaces |
| an arrow | `of-arrow` | `data-name`, `data-from`, `data-to` |
| a band | `of-band` | `data-file` for the band of a file, `data-group` with the title for a group |

`of-lang ui` does not check `css`.

#### `anchors`

Positions, and gaps, that make the view's anchors specific: see
[anchors](#anchors).

## Anchors

The map packs the boxes of each band into columns, and you do not choose
where a box goes. An anchor places a box: next to a different box, or at a
position of its own. The other boxes of the band pack around the anchored
ones.

A view and a stylesheet both have `anchors`. A view says where boxes go in
relation to each other, which holds whatever the map looks like, so its
anchors are next to a box only. A stylesheet makes them specific: a
position, or a gap. Where both anchor one box, the stylesheet wins.

```yaml
# views/privacy.yaml
anchors:
  PublicService: { below: Service }
  DataClass:     { below: Table }
```

```yaml
# views/printed.yaml
anchors:
  Service:   { x: 0, y: 0 }
  DataClass: { below: Table, gap: 60 }
```

Drawn with `printed`, `Service` is at the top left of its band,
`PublicService` is below it, and `DataClass` is 60 below `Table`.

`anchors` maps the name of a box to where it goes: a kind, a value type, an
action or an actor. An arrow follows its boxes. A stylesheet can place a
package and a band too ([packages and bands](#packages-and-bands)).

**A position.** `{ x: 0, y: 0 }` puts the top left corner of `Service` at
the top left corner of its band. `x` goes right and `y` goes down, in the
units of the map at a zoom of 100%: a box is about 200 wide. A position is
inside the band, so when `order` or `groups` move the band, the box moves
with it.

**Next to a box.** `{ rightOf: Service }` puts `Table` to the right of
`Service`, with their tops in line. The other three ways are `leftOf`,
`above` and `below`; next to `above` and `below`, the boxes have their left
sides in line. `gap` is the space between the two boxes; without it, the
space that the packing leaves between columns.

`Table` is in the band of `defs/table.of.yaml`, and `Service` is in the band
of `defs/service.of.yaml`. A box placed next to a box of a different band
moves into that band, so `Table` and `DataClass` move into the band of
`Service`. To keep the band of a file whole, place its boxes next to each
other, or give them positions.

A box can be next to a box that is itself next to a different one, as
`DataClass` is next to `Table`, which is next to `Service`. When two boxes
are on the same side of one box, the later one in `anchors` goes past the
earlier one:

```yaml
anchors:
  Service:       { x: 0, y: 0 }
  PublicService: { below: Service }
  SharedService: { below: Service }    # below PublicService
```

**Around the anchors.** In each band, the anchored boxes go first. The
other boxes pack into columns as with no anchors, in the space that the
anchored boxes leave free, and the band grows to hold them all. A kind is
still above the kinds that extend it, unless an anchor says otherwise.

An anchor of a hidden box has no effect. When the box that another box is
next to is hidden, the other box packs as if it had no anchor.

In the map, you can drag a box and pin it there. `of-lang ui` then writes a
position for it in the `anchors` of the stylesheet, and unpinning it removes
the position. A view drawn with `flat`, which has no file, first gets a
stylesheet of its own: `views/<view>-flat.yaml`, which extends `flat`, and
the view names it in `stylesheet`.

### Packages and bands

Only a stylesheet places a package or a band, and only by a position:

```yaml
anchors:
  "@acme/org": { x: 1200, y: 0 }
  "@acme/platform:defs/table.of.yaml": { x: 0, y: 400 }
  "group:Data": { x: 600, y: 0 }
```

A package goes by its name, and its position is its top left corner on the
map. A band goes by its package and its file, joined by a colon, or by
`group:` and the title of its group. Its position is its top left corner,
from the top left corner of the inside of its package, so when the package
moves, the band moves with it. The other packages and bands pack around the
pinned ones. Drag a package or a band by its title in the map to pin it.

## What is checked

`of-lang ui` checks the view and its stylesheet each time it draws them, and
shows what it finds beside the map; `of-lang check` finds the same. Each
problem is a warning: a view with problems still draws, and the map leaves
out what it cannot use.

- a file of `views/` that is not named as above, or that does not say
  `is: View` or `is: Stylesheet`
- a key that is not a key of a view, in a view, or of a stylesheet, in a
  stylesheet, such as `style` in a view
- `title`, `description`, `stylesheet`, `extends` or `css` that is not a
  string
- a selector that is not an object with one condition or more, or a
  condition that [selectors](#selectors) does not list
- a name that is not a definition of that sort which the package can use,
  such as `{ kind: holdsData }`, since `holdsData` is a link
- a tag that the package does not have, a file that is not in `defs/`, or a
  package that is neither the package nor a dependency
- a `stylesheet` that is neither a stylesheet of `views/` nor `flat`, `hex`
  or `2.5d`, and an `extends` that is not one of these three
- an item of `order` that is not a file of `defs/`, or that is there twice
- a group with no `title` or no `select`, or two groups with the same title
- an item of `style` with no `select` or no property, a `color` that is
  not a color of CSS, or an `emphasis` or `collapsed` with a value that the
  table of properties does not list
- an anchor of a name that is not a box, a package or a band, such as
  `holdsData`, since a link is an arrow
- an anchor of a view with a position or a gap, or of a package or a band
- an anchor of a stylesheet that is neither a position nor next to one box:
  `x` with no `y`, a position and `rightOf` together, or `rightOf` and
  `below` together; and an anchor of a package or a band that is not a
  position
- anchors that go round in a circle, such as `Table` right of `Service` and
  `Service` left of `Table`
- a selector that chooses nothing, such as `{ extends: Table }`, since no
  kind extends `Table`
