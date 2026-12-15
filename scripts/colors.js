/**
 * The marker list: defaults, reading and creating markers.
 *
 * A marker is either a generated icon (`hex` background, optional `text` in `textColor`) or a custom image
 * (`isCustom`, `filePath`). Its `id` is also the status id of its effect, so it never changes. The original module
 * stored its markers in the same shape, so migrated markers keep working on tokens that already carry them.
 *
 * @introduced v14.0.0
 */
import { MODULE_ID, getSetting } from "./context.js";

export const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

/** Longest text a generated icon can show. */
export const MAX_TEXT_LENGTH = 3;

/** Defaults. Fixed ids, so the defaults work before anything is saved. */
const DEFAULTS = [
    { id: "ntcm-red", key: "red", hex: "#ff0000" },
    { id: "ntcm-orange", key: "orange", hex: "#ffa500" },
    { id: "ntcm-yellow", key: "yellow", hex: "#ffff00" },
    { id: "ntcm-white", key: "white", hex: "#ffffff" },
    { id: "ntcm-green", key: "green", hex: "#008000" },
    { id: "ntcm-blue", key: "blue", hex: "#0000ff" },
    { id: "ntcm-purple", key: "purple", hex: "#800080" },
    { id: "ntcm-black", key: "black", hex: "#000000" },
    { id: "ntcm-number1", key: "number1", hex: "#ffffff", text: "1", textColor: "#000000" },
    { id: "ntcm-number2", key: "number2", hex: "#000000", text: "2", textColor: "#ffffff" },
    { id: "ntcm-abc", key: "abc", hex: "#ffffff", text: "ABC", textColor: "#000000" },
    { id: "ntcm-rainbow", key: "rainbow", isCustom: true, filePath: `modules/${MODULE_ID}/assets/rainbow.webp` }
];

/**
 * The default markers, labeled in the user's language. Called when the settings are registered.
 * @returns {object[]}
 */
export function getDefaultColors() {
    return DEFAULTS.map(({ key, ...color }) => normalizeColor({ ...color, label: _loc(`NTCM.defaults.${key}`) }));
}

/**
 * All markers, in palette order. Cached: never change the returned objects, clone them first.
 * @returns {object[]}
 */
export function getColors() {
    const colors = getSetting("colors");
    return Array.isArray(colors) ? colors : [];
}

/**
 * @param {string} id
 * @returns {object|undefined}
 */
export function getColor(id) {
    return getColors().find(c => c.id === id);
}

/**
 * Bring a stored or migrated marker into the current shape. Returns null for anything that isn't a marker.
 * @param {object} data
 * @returns {object|null}
 */
export function normalizeColor(data) {
    if (!data || (typeof data !== "object") || (typeof data.id !== "string") || !data.id) return null;
    const label = String(data.label ?? "").trim() || data.id;
    if (data.isCustom) return { id: data.id, label, isCustom: true, filePath: String(data.filePath ?? "") };
    return {
        id: data.id,
        label,
        hex: HEX_PATTERN.test(data.hex) ? data.hex.toLowerCase() : "#ffffff",
        text: String(data.text ?? "").slice(0, MAX_TEXT_LENGTH),
        textColor: HEX_PATTERN.test(data.textColor) ? data.textColor.toLowerCase() : "#000000"
    };
}

/**
 * A new generated marker with a random color.
 * @returns {object}
 */
export function createColor() {
    const hex = `#${Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, "0")}`;
    return normalizeColor({ id: foundry.utils.randomID(16), label: _loc("NTCM.config.newColor"), hex });
}

/**
 * A new custom image marker without an image yet.
 * @returns {object}
 */
export function createImage() {
    return normalizeColor({ id: foundry.utils.randomID(16), label: _loc("NTCM.config.newImage"), isCustom: true });
}

/**
 * Store the marker list. Only GMs may.
 * @param {object[]} colors
 */
export async function saveColors(colors) {
    await game.settings.set(MODULE_ID, "colors", colors.map(normalizeColor).filter(Boolean));
}
