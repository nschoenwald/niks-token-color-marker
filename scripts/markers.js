/**
 * Markers on actors: finding, toggling, removing and updating them.
 *
 * A marker is an active effect with the marker's id as its only status (PF2e and SF2e: an effect item). The effects
 * are written directly instead of through `Actor#toggleStatusEffect`, so `CONFIG.statusEffects` is never touched.
 *
 * Effects of the original module are recognized too: by its flag, or (D&D 5e and other systems) by a single status
 * that is a marker id or that its icon file is named after.
 *
 * @introduced v14.0.0
 * @updated v14.0.1 Startup scan reads stored data only, batched updates, stricter recognition, no double toggles
 */
import { FLAGS, LEGACY_ICON_DIRECTORY, LEGACY_ID, MODULE_ID, MODULE_NAME, isPF2e } from "./context.js";
import { getColor } from "./colors.js";
import { getImagePath } from "./icons.js";

/**
 * The marker id of an effect (or PF2e effect item), or null if it isn't a marker.
 * @param {ActiveEffect|Item|object} doc  The document or its source data
 * @returns {string|null}
 */
export function getMarkerId(doc) {
    const flagged = doc.flags?.[MODULE_ID]?.[FLAGS.COLOR_ID] ?? doc.flags?.[LEGACY_ID]?.[FLAGS.COLOR_ID];
    if (flagged) return flagged;
    if (isPF2e()) return null;
    const [status, ...others] = doc.statuses ?? [];
    if (!status || others.length) return null;
    // This module always sets its flag. The original one didn't, but named the icon file after the marker id.
    // Its folder alone isn't enough: other effects may use images from there.
    const isLegacyIcon = doc.img?.split("?")[0] === `${LEGACY_ICON_DIRECTORY}/${status}.webp`;
    return (getColor(status) || isLegacyIcon) ? status : null;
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

/** Changes in progress ("actor uuid|marker id"), so a double-click doesn't add a marker twice. */
const pending = new Set();

/**
 * Run a change of an actor's markers, unless the same one is still in progress.
 * @param {Actor} actor
 * @param {string} key  What is changed
 * @param {() => Promise<*>} change
 */
async function runOnce(actor, key, change) {
    const id = `${actor.uuid}|${key}`;
    if (pending.has(id)) return;
    pending.add(id);
    try {
        await change();
    } catch (err) {
        console.error(`${MODULE_NAME} | Could not change the markers of "${actor.name}".`, err);
    } finally {
        pending.delete(id);
    }
}

/**
 * Toggle a marker on several actors at once. All of them end up the same: the marker is added to all if the first
 * actor doesn't have it, and removed from all otherwise.
 * @param {Actor[]} actors
 * @param {string} colorId
 */
export async function toggleMarker(actors, colorId) {
    const color = getColor(colorId);
    if (!color || !actors.length || pending.has(`${actors[0].uuid}|${colorId}`)) return;
    const active = !getMarkers(actors[0]).some(m => m.id === colorId);
    await Promise.all(actors.map(actor => runOnce(actor, colorId, async () => {
        const existing = getMarkers(actor).filter(m => m.id === colorId).map(m => m.doc.id);
        if (active && !existing.length) await actor.createEmbeddedDocuments(getDocumentName(), [createMarkerData(color)]);
        else if (!active && existing.length) await actor.deleteEmbeddedDocuments(getDocumentName(), existing);
    })));
}

/**
 * Remove the markers whose color was deleted from the list.
 * @param {Actor} actor
 */
export async function removeDeletedMarkers(actor) {
    await runOnce(actor, "deleted", async () => {
        const ids = getMarkers(actor).filter(m => !getColor(m.id)).map(m => m.doc.id);
        if (ids.length) await actor.deleteEmbeddedDocuments(getDocumentName(), ids);
    });
}

/**
 * The updates that bring an actor's stored markers up to date.
 * @param {object[]} [docs]  Source data of effects (PF2e: items)
 * @param {Map<string, {name: string|null, img: string|null}>} markers
 * @returns {object[]}
 */
function getMarkerUpdates(docs, markers) {
    const updates = [];
    for (const doc of docs ?? []) {
        if (doc._tombstone) continue;
        const id = getMarkerId(doc);
        const marker = markers.get(id);
        if (!marker) continue;
        const update = { _id: doc._id };
        if (marker.img && (doc.img !== marker.img)) update.img = marker.img;
        if (marker.name && (doc.name !== marker.name)) update.name = marker.name;
        if (doc.flags?.[MODULE_ID]?.[FLAGS.COLOR_ID] !== id) update[`flags.${MODULE_ID}.${FLAGS.COLOR_ID}`] = id;
        if (Object.keys(update).length > 1) updates.push(update);
    }
    return updates;
}

/**
 * Bring the name and image of existing markers up to date with the list, e.g. after a color was changed, and add
 * this module's flag to markers of the original module. Covers world actors and the unlinked tokens of all scenes.
 *
 * Only stored data is searched. Reading `token.delta` or `token.actor` would build the actor of every unlinked token
 * in the world, and the delta's collections also contain the effects inherited from the world actor: updating those
 * would store a separate copy in the token.
 * @param {Map<string, {name: string|null, img: string|null}>} markers  Marker id → its name and image (null: keep)
 * @returns {Promise<boolean>} Whether everything is up to date now
 */
export async function updateExistingMarkers(markers) {
    const collection = isPF2e() ? "items" : "effects";
    const changes = [];
    const collect = (docs, getActor) => {
        let updates = getMarkerUpdates(docs, markers);
        if (!updates.length) return;
        const actor = getActor();
        updates = updates.filter(u => actor?.[collection].has(u._id));
        if (updates.length) changes.push({ actor, updates });
    };
    for (const actor of game.actors) collect(actor._source[collection], () => actor);
    for (const scene of game.scenes) {
        for (const token of scene.tokens) {
            if (!token.actorLink) collect(token._source.delta?.[collection], () => token.actor);
        }
    }
    if (!changes.length) return true;

    const documentName = getDocumentName();
    try {
        // Foundry changes the updates while it prepares them, so it gets copies
        const results = await foundry.documents.modifyBatch(changes.map(({ actor, updates }) => ({
            action: "update", documentName, parent: actor, updates: foundry.utils.deepClone(updates), animate: false
        })));
        return results.length === changes.length;
    } catch (err) {
        // One invalid update cancels the whole batch
        console.warn(`${MODULE_NAME} | Could not update all markers at once, updating them actor by actor.`, err);
    }
    let complete = true;
    for (const { actor, updates } of changes) {
        try {
            await actor.updateEmbeddedDocuments(documentName, updates, { animate: false });
        } catch (err) {
            complete = false;
            console.warn(`${MODULE_NAME} | Could not update the markers of "${actor.name}".`, err);
        }
    }
    return complete;
}
