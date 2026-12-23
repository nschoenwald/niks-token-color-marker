/**
 * Entry point: registers the settings and the features, copies the data of the original module once and saves
 * missing icons.
 *
 * @introduced v14.0.0
 */
import { LEGACY_ID, MODULE_NAME } from "./context.js";
import { initChatPF2e } from "./chat-pf2e.js";
import { migrateFromLegacy, repairColors } from "./migration.js";
import { applyIconChanges } from "./refresh.js";
import { registerSettings } from "./settings.js";
import { initTokenHUD } from "./token-hud.js";

/** The module stays off while the original Token Color Marker is active, since both would add a palette. */
const isLegacyActive = () => !!game.modules.get(LEGACY_ID)?.active;

Hooks.once("init", () => {
    if (isLegacyActive()) return;
    initTokenHUD();
    initChatPF2e();
});

Hooks.once("i18nInit", () => {
    if (!isLegacyActive()) registerSettings();
});

Hooks.once("ready", async () => {
    if (isLegacyActive()) {
        console.warn(`${MODULE_NAME} | Turned off because the original Token Color Marker is active.`);
        if (game.user.isGM) ui.notifications.warn("NTCM.notifications.legacyActive", { localize: true, permanent: true });
        return;
    }
    await migrateFromLegacy();
    await repairColors();
    // Saves icons that are missing (first start, new folder, colors changed elsewhere) and updates markers
    // still using older icons, e.g. those of the original module
    await applyIconChanges();
});
