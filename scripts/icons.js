/**
 * Generated marker icons: drawing them and saving them as files in the user data.
 *
 * File names contain a hash of everything drawn (`<id>-<hash>.webp`), so a change makes a new file instead of
 * overwriting the old one: browsers and Foundry's texture cache would otherwise keep showing the old icon.
 * Old files stay in the folder, because Foundry has no way to delete files.
 *
 * @introduced v14.0.0
 */
import { LEGACY_ICON_DIRECTORY, MODULE_ID, MODULE_NAME, getSetting } from "./context.js";
import { getColors } from "./colors.js";

const ICON_SIZE = 100;
const FILE_EXTENSION = "webp";
const SOURCE = "data";

export const FONT_SIZES = ["80", "75", "70", "65", "60"];
export const DEFAULT_FONT_SIZE = "70";

/** Data URLs of drawn icons, keyed by file name. Previews and the palette use them before the file exists. */
const dataUrls = new Map();

/** The FilePicker class, honouring overrides from hosting modules (e.g. The Forge). */
function getFilePicker() {
    const { FilePicker } = foundry.applications.apps;
    return FilePicker.implementation ?? FilePicker;
}

/** @returns {string} The icon folder in the user data, without a trailing slash. */
export function getIconDirectory() {
    return String(getSetting("iconDirectory") ?? "").replace(/\/+$/, "") || `assets/${MODULE_ID}`;
}

function getFontSize() {
    const size = String(getSetting("maxFontSize"));
    return FONT_SIZES.includes(size) ? Number(size) : Number(DEFAULT_FONT_SIZE);
}

/** FNV-1a, enough to tell drawings apart in a file name. */
function hash(value) {
    let h = 0x811c9dc5;
    for (let i = 0; i < value.length; i++) {
        h ^= value.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
}

/**
 * @param {object} color  A generated marker
 * @returns {string}
 */
function getFileName(color) {
    // The text size only changes icons that have text, so other icons keep their files
    const drawn = color.text ? [color.hex, color.text, color.textColor, getFontSize()].join("|") : color.hex;
    return `${color.id}-${hash(drawn)}.${FILE_EXTENSION}`;
}

/**
 * The image of a marker as stored in effects: the uploaded file, or the custom image.
 * @param {object} color
 * @returns {string}
 */
export function getImagePath(color) {
    if (!color) return "";
    if (color.isCustom) return color.filePath ?? "";
    return `${getIconDirectory()}/${getFileName(color)}`;
}

/**
 * The image to show in the user interface. Generated icons are drawn in the browser, so they show even before the
 * GM's client has saved the file.
 * @param {object} color
 * @returns {string}
 */
export function getDisplayImage(color) {
    if (!color || color.isCustom) return color?.filePath ?? "";
    const fileName = getFileName(color);
    let url = dataUrls.get(fileName);
    if (!url) {
        url = drawIcon(color).toDataURL("image/png");
        dataUrls.set(fileName, url);
    }
    return url;
}

/**
 * Whether an image path is a generated marker icon, of this module or of the original one.
 * @param {string} path
 * @returns {boolean}
 */
export function isMarkerIconPath(path) {
    if (typeof path !== "string") return false;
    return path.startsWith(`${getIconDirectory()}/`) || path.startsWith(`${LEGACY_ICON_DIRECTORY}/`);
}

/** Whether this user may save the icon files. */
export function canSaveIcons() {
    return game.user.isGM && game.user.can("FILES_UPLOAD") && game.user.can("FILES_BROWSE");
}

/**
 * Save the icon files that don't exist yet. Runs only for a GM who may upload files.
 * The folder is browsed once for all markers.
 */
export async function saveMissingIcons() {
    if (!canSaveIcons()) return;
    const directory = getIconDirectory();
    let existing = [];
    try {
        existing = (await getFilePicker().browse(SOURCE, directory)).files ?? [];
    } catch {
        await createDirectory(directory);
    }
    const names = new Set(existing.map(f => decodeURIComponent(f.split("?")[0]).split("/").pop()));
    const missing = getColors().filter(c => !c.isCustom && !names.has(getFileName(c)));
    await Promise.all(missing.map(color => uploadIcon(color, directory)));
}

/** Create the folder and its parents. */
async function createDirectory(directory) {
    let path = "";
    for (const segment of directory.split("/").filter(Boolean)) {
        path = path ? `${path}/${segment}` : segment;
        try {
            await getFilePicker().createDirectory(SOURCE, path);
        } catch (err) {
            const message = String(err);
            if (!message.includes("EEXIST") && !message.includes("already exists") && !message.includes("The S3 key")) throw err;
        }
    }
}

async function uploadIcon(color, directory) {
    const fileName = getFileName(color);
    const blob = await new Promise(resolve => drawIcon(color).toBlob(resolve, `image/${FILE_EXTENSION}`));
    if (!blob) throw new Error(`Could not draw the icon "${fileName}"`);
    const file = new File([blob], fileName, { type: blob.type });
    try {
        await getFilePicker().upload(SOURCE, directory, file, {}, { notify: false });
    } catch (err) {
        console.error(`${MODULE_NAME} | Could not save the icon "${fileName}".`, err);
    }
}

/**
 * Draw a marker: a rounded square in its color, with its text centered.
 * @param {object} color
 * @returns {HTMLCanvasElement}
 */
function drawIcon(color) {
    const canvas = document.createElement("canvas");
    canvas.width = ICON_SIZE;
    canvas.height = ICON_SIZE;
    const ctx = canvas.getContext("2d");
    ctx.beginPath();
    ctx.roundRect(10, 10, 80, 80, 22);
    ctx.fillStyle = color.hex;
    ctx.fill();
    if (color.text) drawText(ctx, color.text, color.textColor);
    return canvas;
}

function drawText(ctx, text, textColor) {
    // The rounded corners cut into wide letters such as "W", so the text stays narrower than the square
    const maxWidth = 70;
    let fontSize = getFontSize();
    ctx.font = `bold ${fontSize}px Arial, Helvetica, sans-serif`;
    while ((ctx.measureText(text).width > maxWidth) && (fontSize > 8)) {
        fontSize--;
        ctx.font = `bold ${fontSize}px Arial, Helvetica, sans-serif`;
    }
    const m = ctx.measureText(text);
    const x = (ICON_SIZE / 2) + ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2);
    const y = (ICON_SIZE / 2) + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    ctx.fillStyle = textColor;
    ctx.fillText(text, x, y);
}
