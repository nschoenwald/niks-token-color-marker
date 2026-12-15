/**
 * Markers on actors: finding, toggling, removing and updating them.
 *
 * A marker is an active effect with the marker's id as its only status (PF2e and SF2e: an effect item). The effects
 * are written directly instead of through `Actor#toggleStatusEffect`, so `CONFIG.statusEffects` is never touched.
 *
 * Effects of the original module are recognized too: by its flag, or (D&D 5e and other systems) by a single status
 * that is a marker id or by an image in one of the icon folders.
 *
 * @introduced v14.0.0
 */
import { FLAGS, LEGACY_ID, MODULE_ID, MODULE_NAME, isPF2e } from "./context.js";
import { getColor, getColors } from "./colors.js";
import { getImagePath, isMarkerIconPath } from "./icons.js";

/**
 * The marker id of an effect (or PF2e effect item), or null if it isn't a marker.
 * @param {ActiveEffect|Item} doc
 * @returns {string|null}
 */
export function getMarkerId(doc) {
    const flagged = doc.flags?.[MODULE_ID]?.[FLAGS.COLOR_ID] ?? doc.flags?.[LEGACY_ID]?.[FLAGS.COLOR_ID];
    if (flagged) return flagged;
    if (isPF2e() || (doc.statuses?.size !== 1)) return null;
    const [status] = doc.statuses;
    return (getColor(status) || isMarkerIconPath(doc.img)) ? status : null;
}

/**
 * The marker documents of an actor.
 * @param {Actor} actor
 * @returns {{doc: ActiveEffect|Item, id: string}[]}
 */
export function getMarkers(actor) {
    const docs = isPF2e() ? actor.items.filter(i => i.type === "effect") : actor.effects;
    const markers = [];
    for (const doc of docs) {
        const id = getMarkerId(doc);
        if (id) markers.push({ doc, id });
    }
    return markers;
}

/**
 * The data of a new marker document.
 * @param {object} color
 * @returns {object}
 */
function createMarkerData(color) {
    const flags = { [MODULE_ID]: { [FLAGS.COLOR_ID]: color.id } };
    const img = getImagePath(color);
    if (isPF2e()) return { name: color.label, type: "effect", img, flags, system: { tokenIcon: { show: true } } };
    return { name: color.label, img, statuses: [color.id], showIcon: CONST.ACTIVE_EFFECT_SHOW_ICON.ALWAYS, flags };
}

function getDocumentName() {
    return isPF2e() ? "Item" : "ActiveEffect";
}

/**
 * Toggle a marker on several actors at once. All of them end up the same: the marker is added to all if the first
 * actor doesn't have it, and removed from all otherwise.
 * @param {Actor[]} actors
 * @param {string} colorId
 */
export async function toggleMarker(actors, colorId) {
    const color = getColor(colorId);
    if (!color || !actors.length) return;
    const active = !getMarkers(actors[0]).some(m => m.id === colorId);
    await Promise.all(actors.map(async actor => {
        const existing = getMarkers(actor).filter(m => m.id === colorId).map(m => m.doc.id);
        try {
            if (active && !existing.length) await actor.createEmbeddedDocuments(getDocumentName(), [createMarkerData(color)]);
            else if (!active && existing.length) await actor.deleteEmbeddedDocuments(getDocumentName(), existing);
        } catch (err) {
            console.error(`${MODULE_NAME} | Could not change the marker of "${actor.name}".`, err);
        }
    }));
}

/**
 * Whether an actor carries markers whose color was deleted from the list.
 * @param {Actor} actor
 * @returns {boolean}
 */
export function hasDeletedMarkers(actor) {
    return getMarkers(actor).some(m => !getColor(m.id));
}

/**
 * Remove the markers whose color was deleted from the list.
 * @param {Actor} actor
 */
export async function removeDeletedMarkers(actor) {
    const ids = getMarkers(actor).filter(m => !getColor(m.id)).map(m => m.doc.id);
    if (ids.length) await actor.deleteEmbeddedDocuments(getDocumentName(), ids);
}

/**
 * Bring the name and image of existing markers up to date with the list, e.g. after a color was changed, and add
 * this module's flag to markers of the original module. Covers world actors and the unlinked tokens of all scenes.
 * Only the active GM runs it.
 */
export async function updateExistingMarkers() {
    if (!game.user.isActiveGM) return;
    const actors = new Set(game.actors);
    for (const scene of game.scenes) {
        for (const token of scene.tokens) {
            // A marker added to an unlinked token is stored in its delta. Checking the delta first avoids building
            // the synthetic actor of every token.
            if (token.actorLink || !token.delta) continue;
            const docs = isPF2e() ? token.delta.items : token.delta.effects;
            if (docs?.some(doc => getMarkerId(doc)) && token.actor) actors.add(token.actor);
        }
    }

    const colors = new Map(getColors().map(c => [c.id, c]));
    let count = 0;
    await Promise.all(Array.from(actors, async actor => {
        const updates = [];
        for (const { doc, id } of getMarkers(actor)) {
            const color = colors.get(id);
            if (!color) continue;
            const update = { _id: doc.id };
            const img = getImagePath(color);
            if (img && (doc.img !== img)) update.img = img;
            if (doc.name !== color.label) update.name = color.label;
            if (doc.flags?.[MODULE_ID]?.[FLAGS.COLOR_ID] !== id) update[`flags.${MODULE_ID}.${FLAGS.COLOR_ID}`] = id;
            if (Object.keys(update).length > 1) updates.push(update);
        }
        if (!updates.length) return;
        try {
            await actor.updateEmbeddedDocuments(getDocumentName(), updates, { animate: false });
            count += updates.length;
        } catch (err) {
            console.warn(`${MODULE_NAME} | Could not update the markers of "${actor.name}".`, err);
        }
    }));
    return count;
}
