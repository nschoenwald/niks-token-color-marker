/**
 * Generated marker icons: drawing them and saving them as files in the user data.
 *
 * File names contain a hash of everything drawn (`<id>-<hash>.webp`), so a change makes a new file instead of
 * overwriting the old one: browsers and Foundry's texture cache would otherwise keep showing the old icon.
 * Old files stay in the folder, because Foundry has no way to delete files.
 *
 * @introduced v14.0.0
 * @updated v14.0.1 Reports icons that could not be saved, browses the folder only for unknown icons
 */
import { MODULE_ID, MODULE_NAME, getSetting } from "./context.js";

const ICON_SIZE = 100;
const FILE_EXTENSION = "webp";
const SOURCE = "data";

export const FONT_SIZES = ["80", "75", "70", "65", "60"];
export const DEFAULT_FONT_SIZE = "70";

/** Data URLs of drawn icons, keyed by file name. Previews and the palette use them before the file exists. */
const dataUrls = new Map();

/** Paths of icon files known to exist, so the folder is only browsed for new ones. */
const savedFiles = new Set();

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
 * @param {number} [fontSize]
 * @returns {string}
 */
function getFileName(color, fontSize = getFontSize()) {
    // The text size only changes icons that have text, so other icons keep their files
    const drawn = color.text ? [color.hex, color.text, color.textColor, fontSize].join("|") : color.hex;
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
        url = drawIcon(color, getFontSize()).toDataURL("image/png");
        dataUrls.set(fileName, url);
    }
    return url;
}

/**
 * Save the icon files that don't exist yet, if this user may upload files. The folder is browsed once for all
 * markers, and only if one of the files isn't known yet.
 * @param {object[]} colors
 * @returns {Promise<Set<string>>} Ids of the markers whose file doesn't exist and could not be saved
 */
export async function saveMissingIcons(colors) {
    // Read once: the settings may change while files are uploaded, but a file has to match its name
    const directory = getIconDirectory();
    const fontSize = getFontSize();
    const missing = new Map();
    for (const color of colors) {
        if (color.isCustom) continue;
        const fileName = getFileName(color, fontSize);
        if (!savedFiles.has(`${directory}/${fileName}`)) missing.set(color.id, { color, fileName });
    }
    if (!missing.size || !game.user.can("FILES_BROWSE")) return new Set(missing.keys());

    const canUpload = game.user.can("FILES_UPLOAD");
    let existing = [];
    try {
        existing = (await getFilePicker().browse(SOURCE, directory)).files ?? [];
    } catch {
        if (!canUpload) return new Set(missing.keys());
        try {
            await createDirectory(directory);
        } catch (err) {
            console.error(`${MODULE_NAME} | Could not create the icon folder "${directory}".`, err);
            return new Set(missing.keys());
        }
    }

    const names = new Set(existing.map(f => decodeURIComponent(f.split("?")[0]).split("/").pop()));
    await Promise.all(Array.from(missing, async ([id, { color, fileName }]) => {
        if (!names.has(fileName) && !(canUpload && await uploadIcon(color, fontSize, directory, fileName))) return;
        savedFiles.add(`${directory}/${fileName}`);
        missing.delete(id);
    }));
    return new Set(missing.keys());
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

/** @returns {Promise<boolean>} Whether the file was saved */
async function uploadIcon(color, fontSize, directory, fileName) {
    try {
        const blob = await new Promise(resolve => drawIcon(color, fontSize).toBlob(resolve, `image/${FILE_EXTENSION}`));
        if (!blob) throw new Error("The icon could not be drawn.");
        const file = new File([blob], fileName, { type: blob.type });
        // Doesn't throw when the upload fails: it returns false, undefined or an empty object
        const response = await getFilePicker().upload(SOURCE, directory, file, {}, { notify: false });
        if (!response?.path) throw new Error("The upload failed.");
        return true;
    } catch (err) {
        console.error(`${MODULE_NAME} | Could not save the icon "${fileName}".`, err);
        return false;
    }
}

/**
 * Draw a marker: a rounded square in its color, with its text centered.
 * @param {object} color
 * @param {number} fontSize
 * @returns {HTMLCanvasElement}
 */
function drawIcon(color, fontSize) {
    const canvas = document.createElement("canvas");
    canvas.width = ICON_SIZE;
    canvas.height = ICON_SIZE;
    const ctx = canvas.getContext("2d");
    ctx.beginPath();
    ctx.roundRect(10, 10, 80, 80, 22);
    ctx.fillStyle = color.hex;
    ctx.fill();
    if (color.text) drawText(ctx, color.text, color.textColor, fontSize);
    return canvas;
}

function drawText(ctx, text, textColor, fontSize) {
    // The rounded corners cut into wide letters such as "W", so the text stays narrower than the square
    const maxWidth = 70;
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
