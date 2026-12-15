/**
 * Showing changes of the marker list or the icon settings.
 *
 * @introduced v14.0.0
 */
import { MODULE_NAME } from "./context.js";
import { saveMissingIcons } from "./icons.js";
import { updateExistingMarkers } from "./markers.js";
import { refreshTokenHUD } from "./token-hud.js";

/**
 * After a change of the drawn icons or marker names: save the new icon files, then point existing markers at them.
 * The files and documents are written only by the active GM.
 */
export async function applyIconChanges() {
    refreshTokenHUD();
    if (!game.user.isActiveGM) return;
    try {
        await saveMissingIcons();
        await updateExistingMarkers();
    } catch (err) {
        console.error(`${MODULE_NAME} | Could not update the marker icons.`, err);
    }
}
