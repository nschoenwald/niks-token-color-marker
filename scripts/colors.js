/**
 * The marker list: defaults, reading and creating markers.
 *
 * A marker is either a generated icon (`hex` background, optional `text` in `textColor`) or a custom image
 * (`isCustom`, `filePath`). Its `id` is also the status id of its effect, so it never changes. The original module
 * stored its markers in the same shape, so migrated markers keep working on tokens that already carry them.
 *
 * @introduced v14.0.0
 * @updated v14.0.1 Queued changes, whole characters in texts, own copies of the original module's images
 */
import { LEGACY_ID, MODULE_ID, getSetting } from "./context.js";

export const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

/** Longest text a generated icon can show, in visible characters (an emoji counts as one). */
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
 * Whether the list was ever saved. Until then every user sees the defaults, labeled in their own language.
 * @returns {boolean}
 */
export function areColorsSaved() {
    return !!game.settings.storage.get("world").getSetting(`${MODULE_ID}.colors`);
}

/**
 * Shorten a marker text to the longest length, without cutting an emoji in half.
 * @param {string} text
 * @returns {string}
 */
export function limitText(text) {
    // Halves of cut emojis, saved by 14.0.0
    const whole = String(text ?? "").replace(/\p{Surrogate}/gu, "").trim();
    const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(whole);
    return Array.from(segments, s => s.segment).slice(0, MAX_TEXT_LENGTH).join("");
}

/** The original module's button images, which its default markers use. They're gone once it is uninstalled. */
const LEGACY_IMAGE_PATTERN = new RegExp(`^/?modules/${LEGACY_ID}/icons/(rainbow|monochrome)\\.webp$`);

function normalizeFilePath(path) {
    return String(path ?? "").replace(LEGACY_IMAGE_PATTERN, `modules/${MODULE_ID}/assets/$1.webp`);
}

/**
 * Bring a stored or migrated marker into the current shape. Returns null for anything that isn't a marker.
 * @param {object} data
 * @returns {object|null}
 */
export function normalizeColor(data) {
    if (!data || (typeof data !== "object") || (typeof data.id !== "string") || !data.id) return null;
    const label = String(data.label ?? "").trim() || data.id;
    if (data.isCustom) return { id: data.id, label, isCustom: true, filePath: normalizeFilePath(data.filePath) };
    return {
        id: data.id,
        label,
        hex: HEX_PATTERN.test(data.hex) ? data.hex.toLowerCase() : "#ffffff",
        text: limitText(data.text),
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
 * @param {object} [options]  Passed to the setting's onChange
 */
export async function saveColors(colors, options = {}) {
    await game.settings.set(MODULE_ID, "colors", colors.map(normalizeColor).filter(Boolean), options);
}

/** The last queued change of the list. */
let saving = Promise.resolve();

/**
 * Change the marker list. Changes run one after the other, each on the list the previous one saved, so quick changes
 * don't overwrite each other.
 * @param {(colors: object[]) => object[]|null} change  Gets a copy of the list; returns the new list, or null to keep it
 * @returns {Promise<void>}
 */
export function updateColors(change) {
    const save = saving.then(async () => {
        const colors = change(foundry.utils.deepClone(getColors()));
        if (colors) await saveColors(colors);
    });
    saving = save.catch(() => {});
    return save;
}
