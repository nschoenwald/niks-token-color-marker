# Changelog

All notable changes to this project will be documented in this file.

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
