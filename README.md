# Nik's Token Color Marker

![Foundry v14](https://img.shields.io/badge/Foundry-v14-orange)
[![Latest Downloads](https://img.shields.io/github/downloads/nschoenwald/niks-token-color-marker/latest/module.zip?label=latest%20downloads)](https://github.com/nschoenwald/niks-token-color-marker/releases/latest)
[![Total Downloads](https://img.shields.io/github/downloads/nschoenwald/niks-token-color-marker/module.zip?label=total%20downloads)](https://github.com/nschoenwald/niks-token-color-marker/releases)

**Nik's Token Color Marker** marks tokens with a color, a number, a few letters or an image, so that creatures with the
same image can be told apart. Pick a marker from a palette in the Token HUD and it shows on the token like a status
effect.

Based on [Token Color Marker](https://github.com/Gundancer/foundryvtt-token-color-marker) by Gundancer (GPL v3),
rewritten with bug fixes and better performance. See
[What's different from Token Color Marker](#whats-different-from-token-color-marker).

---

## Compatibility

- **Foundry VTT**: V14 (14.371 or newer)
- **Systems**: all. In PF2e and SF2e the markers are effect items, and they also show next to the target's name in
  chat messages.
- **Languages**: English and German. Texts which aren't translated are shown in English.
- **Token Color Marker**: don't run both. Nik's Token Color Marker turns itself off while the original is active.

---

## Switching from Token Color Marker

Deactivate Token Color Marker and activate Nik's Token Color Marker. When a GM logs in, your markers and settings are
copied over once. Markers already on tokens keep working and get the new icons. The data of Token Color Marker stays
untouched, so you can switch back.

---

## Features

### The palette

The button with the rainbow square in the right column of the Token HUD opens the palette. It works like the status
effects palette: opening one closes the other.

- **Click** a marker to put it on the token, click it again to take it off. Right-click does the same.
- **Shift-click** puts the marker on all selected tokens you own, or takes it off all of them.
- Markers on the token are highlighted.
- **Trash button:** appears when the token carries a marker whose color was deleted, and removes those markers.

### Markers

A marker is either a rounded square in a color, with up to 3 characters of text (numbers, letters, emojis), or any image you
choose. The palette starts with eight colors, two numbers, "ABC" and a rainbow image.

**Marker Colors** in the module settings edits the list: add colors and images, change names, colors and texts, sort
them and delete them. Changes apply right away, also to markers already on tokens, for everyone.

The icons are saved as image files in the user data (see **Icon Folder**), when a GM logs in or changes a marker.

---

## Settings

| Setting | Default | What it does |
|---|---|---|
| **Marker Colors** | — | Opens the window to edit the markers |
| **Show Marker Button** | On | Adds the button to the Token HUD |
| **Marker Button for the GM Only** | Off | Players don't see the button |
| **Monochrome Button** | Off | A white button instead of the rainbow one |
| **Markers in Chat Messages** | On | PF2e and SF2e only: the target's markers in attack and check messages |
| **Text Size** | 70 px | Largest size of the text on markers; longer texts are made smaller to fit |
| **Icon Folder** | `assets/niks-token-color-marker` | Where the marker icons are saved. Changing it requires a reload |

---

## What's different from Token Color Marker

- **Removing deleted markers** works again in D&D 5e and every other system except PF2e.
- **The palette** no longer slows down the Token HUD the longer it stays open, and no longer adds the marker to the
  status effects palette for a moment.
- **Shift-click** gives all selected tokens the same state, instead of toggling each one on its own.
- **Changed colors and the text size** show right away, also on markers already on tokens. Before, the text size only
  applied to new markers.
- **Custom images** with spaces in their path work, and names with quotes no longer break the palette.
- Tokens without an actor no longer cause errors.
- New icons show right away, also for players, even before the GM's client has saved the file.
- No deprecation warnings in Foundry V14.
- Complete German translation.

The [changelog](CHANGELOG.md) has the full list.

---

## Installation

In Foundry's **Add-on Modules** tab, click **Install Module** and paste this manifest URL:

```
https://github.com/nschoenwald/niks-token-color-marker/releases/latest/download/module.json
```

---

## Credits and license

GNU General Public License v3, see [LICENSE](LICENSE). Token Color Marker was created by
[Gundancer](https://github.com/Gundancer/foundryvtt-token-color-marker); the button images are from it.

---

All modules by Nik, with what they do: **[nschoenwald.github.io](https://nschoenwald.github.io/)**
