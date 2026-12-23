/**
 * Showing changes of the marker list or the icon settings.
 *
 * The settings' onChange calls `applyIconChanges` on every client, whoever made the change. The active GM's client
 * then does the work, one pass at a time: it saves the new icon files first and points existing markers at them after
 * that. Changes made during a pass are covered together by the next one.
 *
 * @introduced v14.0.0
 * @updated v14.0.1 Queued, runs for changes of any GM, skips changes that affect no icon or name
 */
import { MODULE_NAME } from "./context.js";
import { areColorsSaved, getColors } from "./colors.js";
import { getImagePath, saveMissingIcons } from "./icons.js";
import { updateExistingMarkers } from "./markers.js";
import { refreshTokenHUD } from "./token-hud.js";

/** The names and images that all existing markers are known to have, or null if they have to be checked. */
let appliedState = null;

/** The running passes, or null. */
let running = null;

/** Whether something changed that no pass covers yet. */
let queued = false;

/**
 * Show a change on this client and, as the active GM, save new icon files and update existing markers.
 * @returns {Promise<void>} Resolves when all changes so far are applied
 */
export async function applyIconChanges() {
    refreshTokenHUD();
    if (!game.user.isActiveGM) {
        // Another client applies this change. If this one becomes the active GM later, it has to check everything.
        appliedState = null;
        return;
    }
    queued = true;
    running ??= runPasses();
    await running;
}

async function runPasses() {
    // Lets `running` be set before the first pass, which may finish without waiting for anything
    await Promise.resolve();
    while (queued) {
        queued = false;
        try {
            await runPass();
        } catch (err) {
            appliedState = null;
            console.error(`${MODULE_NAME} | Could not update the marker icons.`, err);
        }
    }
    running = null;
}

async function runPass() {
    const colors = getColors();
    // The default names are in each user's language until the list is saved, so markers keep the name they have
    const saved = areColorsSaved();
    const markers = new Map(colors.map(c => [c.id, { name: saved ? c.label : null, img: getImagePath(c) }]));
    // Sorted, so moving a marker in the list isn't a change
    const state = JSON.stringify(Array.from(markers).sort(([a], [b]) => a.compare(b)));
    if (state === appliedState) return;

    const unavailable = await saveMissingIcons(colors);
    if (queued) return;

    // Markers keep their old image while the file of the new one doesn't exist
    for (const id of unavailable) markers.get(id).img = null;
    const complete = await updateExistingMarkers(markers);
    appliedState = (complete && !unavailable.size) ? state : null;
}
