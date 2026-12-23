/**
 * Copies the settings of the original Token Color Marker once. Its data is left untouched, and values already set
 * here win. Marker ids stay the same, so markers already on tokens keep working; their images are switched to this
 * module's icons afterwards (`refresh.js`).
 *
 * @introduced v14.0.0
 * @updated v14.0.1 Repairs lists saved by 14.0.0
 */
import { LEGACY_ID, MODULE_ID, MODULE_NAME, getSetting } from "./context.js";
import { areColorsSaved, getColors, normalizeColor, saveColors } from "./colors.js";
import { FONT_SIZES } from "./icons.js";

/** Passed with the copied settings, so their onChange handlers can skip work that runs after the migration anyway. */
export const MIGRATION_OPTION = "ntcmMigration";

/** Original key → this module's key and how to convert the stored value. */
const SETTINGS = {
    "enable-button": ["showButton", toBoolean],
    "enable-button-for-gm-only": ["gmOnly", toBoolean],
    "enable-mono-Icon": ["monochromeIcon", toBoolean],
    "enable-icon-in-chat-message": ["showInChat", toBoolean],
    "max-font-size": ["maxFontSize", value => (FONT_SIZES.includes(String(value)) ? String(value) : undefined)],
    "colors": ["colors", toColors]
};

function toBoolean(value) {
    if (typeof value === "boolean") return value;
    if ((value === "true") || (value === "false")) return value === "true";
    return undefined;
}

function toColors(value) {
    if (typeof value === "string") {
        try {
            value = JSON.parse(value);
        } catch {
            return undefined;
        }
    }
    if (!Array.isArray(value)) return undefined;
    const colors = value.map(normalizeColor).filter(Boolean);
    return colors.length ? colors : undefined;
}

/**
 * Copy the settings once, as the active GM.
 * @returns {Promise<boolean>} Whether anything was copied
 */
export async function migrateFromLegacy() {
    if (!game.user.isActiveGM || getSetting("legacyMigrated")) return false;
    try {
        const stored = new Map();
        for (const setting of game.settings.storage.get("world")) stored.set(setting.key, setting);

        let count = 0;
        for (const [legacyKey, [key, convert]] of Object.entries(SETTINGS)) {
            const legacy = stored.get(`${LEGACY_ID}.${legacyKey}`);
            if (!legacy || stored.has(`${MODULE_ID}.${key}`) || !game.settings.settings.has(`${MODULE_ID}.${key}`)) continue;
            // The original module isn't active, so its setting isn't registered and the stored value isn't converted
            const value = convert(legacy.value);
            if (value === undefined) continue;
            // The icons are saved once after the migration (`main.js`), not by each setting's onChange
            await game.settings.set(MODULE_ID, key, value, { [MIGRATION_OPTION]: true });
            count++;
        }
        await game.settings.set(MODULE_ID, "legacyMigrated", true);
        if (count) ui.notifications.info("NTCM.notifications.migrated", { localize: true });
        return count > 0;
    } catch (err) {
        console.warn(`${MODULE_NAME} | Copying the settings of Token Color Marker failed. It's tried again on the next start.`, err);
        return false;
    }
}

/**
 * Repair a marker list saved by 14.0.0, as the active GM: images that belong to the original module (gone once it is
 * uninstalled) and texts with half an emoji.
 */
export async function repairColors() {
    if (!game.user.isActiveGM || !areColorsSaved()) return;
    const colors = getColors();
    const isBroken = color => {
        const fixed = normalizeColor(color);
        return fixed && ((fixed.filePath !== color.filePath) || (fixed.text !== color.text));
    };
    if (!colors.some(isBroken)) return;
    try {
        await saveColors(colors, { [MIGRATION_OPTION]: true });
    } catch (err) {
        console.warn(`${MODULE_NAME} | Repairing the marker list failed. It's tried again on the next start.`, err);
    }
}
