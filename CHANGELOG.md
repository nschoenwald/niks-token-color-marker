# Changelog

All notable changes to this project will be documented in this file.

## [14.0.1] - 2026-12-23

### Changed
- **Faster start for the GM:** the check for outdated markers no longer loads every unlinked token of every scene.
- **Faster changes in the Marker Colors window:** markers on tokens are updated all at once, and sorting the list no longer triggers an update.

### Fixed
- **Trash button:** no longer removes other effects whose image is in the Icon Folder.
- **Marker Colors window:**
  - Quick changes in a row no longer overwrite each other, and text you are typing is no longer lost when another change is saved.
  - Changes made by a second GM or an assistant now update the icons too, and show in windows other GMs have open.
  - Emojis in marker texts are no longer cut in half, and count as one character.
- **Unlinked tokens** keep sharing the markers of their actor when a marker is changed, instead of getting their own copy.
- **Failed uploads:** markers on tokens keep their old image if a new icon can't be saved.
- **Rainbow marker:** still shows after Token Color Marker is uninstalled.
- **Double-clicking** a marker no longer adds it twice.
- **Default markers** on tokens are no longer renamed to the language of the GM who logs in.

## [14.0.0] - 2026-12-15

First release of Nik's Token Color Marker, a fork of Token Color Marker 6.0.0 by Gundancer.

### Added
- **Switching from Token Color Marker:** your markers and settings are copied over once, and markers already on tokens keep working. The data of Token Color Marker stays as it was.
- **Icon Folder** setting: choose where the marker icons are saved.
- Complete German translation.

### Changed
- **Better performance:** the Token HUD no longer gets slower the longer it stays open.
- **Palette:** works like the status effects palette. Opening one closes the other, and it stays open while you add markers.
- **Shift-click** gives all selected tokens the same state: the marker is added to all of them or removed from all of them.
- **Marker Colors window:** one color picker per color, previews that show right away, and markers can't be moved past the top or bottom.
- **Changes apply right away:** new colors, texts and the text size also update markers already on tokens, for everyone.

### Fixed
- **Trash button:** removing markers whose color was deleted works again in D&D 5e and other systems.
- **Status effects palette:** markers no longer show up in it for a moment.
- **Custom images** with spaces in their path now show, and names with quotes no longer break the palette.
- **Tokens without an actor** no longer cause errors in the Token HUD.
- **Text Size** now applies to existing markers, not only to new ones.
- **First start:** no more errors when the icon folder doesn't exist yet.
- **PF2e chat messages:** no deprecation warning in Foundry V14.
