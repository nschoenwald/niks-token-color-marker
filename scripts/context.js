/**
 * This module's context: ids, flags and cached setting reads for every file.
 * Other files import from here, never from `main.js`.
 *
 * @introduced v14.0.0
 */
import { createContext } from "./utils/create-context.js";

/** Id of the original Token Color Marker module this one is forked from. */
export const LEGACY_ID = "token-color-marker";

/** Folder the original module saved its icons in. Effects made by it point there. */
export const LEGACY_ICON_DIRECTORY = "token-color-marker";

export const MODULE_NAME = "Nik's Token Color Marker";

/** Flags on marker effects (and PF2e effect items). The original module used the same name. */
export const FLAGS = {
    COLOR_ID: "colorId"
};

export const { MODULE_ID, log, getSetting } = createContext({ moduleId: "niks-token-color-marker", label: MODULE_NAME });

/** PF2e and SF2e keep markers as effect items instead of active effects. */
export const isPF2e = () => ["pf2e", "sf2e"].includes(game.system.id);
