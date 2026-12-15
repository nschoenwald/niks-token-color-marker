/**
 * World settings.
 *
 * Registered in `i18nInit`, because the default marker names are in the language of each user.
 * `migration.js` maps the keys of the original module to these.
 *
 * @introduced v14.0.0
 */
import { MODULE_ID, isPF2e } from "./context.js";
import { getDefaultColors } from "./colors.js";
import { ColorConfig } from "./color-config.js";
import { DEFAULT_FONT_SIZE, FONT_SIZES } from "./icons.js";
import { MIGRATION_OPTION } from "./migration.js";
import { applyIconChanges } from "./refresh.js";
import { refreshTokenHUD } from "./token-hud.js";

export function registerSettings() {
    const register = (key, data) => game.settings.register(MODULE_ID, key, {
        name: `NTCM.settings.${key}.name`,
        hint: `NTCM.settings.${key}.hint`,
        scope: "world",
        config: true,
        ...data
    });

    register("showButton", { type: Boolean, default: true, onChange: refreshTokenHUD });
    register("gmOnly", { type: Boolean, default: false, onChange: refreshTokenHUD });
    register("monochromeIcon", { type: Boolean, default: false, onChange: refreshTokenHUD });
    if (isPF2e()) register("showInChat", { type: Boolean, default: true, onChange: () => ui.chat?.render() });

    const choices = Object.fromEntries(FONT_SIZES.map(size => [size, `${size} px`]));
    register("maxFontSize", {
        type: String, default: DEFAULT_FONT_SIZE, choices,
        onChange: (value, options) => options?.[MIGRATION_OPTION] ? refreshTokenHUD() : applyIconChanges()
    });
    register("iconDirectory", {
        type: String, default: `assets/${MODULE_ID}`, filePicker: "folder", requiresReload: true
    });

    // Changed by the Marker Colors window, which applies the icon changes itself
    register("colors", { type: Array, default: getDefaultColors(), config: false, onChange: refreshTokenHUD });
    register("legacyMigrated", { type: Boolean, default: false, config: false });

    game.settings.registerMenu(MODULE_ID, "colorConfig", {
        name: "NTCM.settings.colorConfig.name",
        label: "NTCM.settings.colorConfig.label",
        hint: "NTCM.settings.colorConfig.hint",
        icon: "fa-solid fa-palette",
        type: ColorConfig,
        restricted: true
    });
}
