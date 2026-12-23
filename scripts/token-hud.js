/**
 * Feature: Token HUD
 * Description: A button in the right column of the Token HUD opens the marker palette.
 *
 * The button and palette use the HUD's own palette handling (`data-action="togglePalette"`), so opening them closes
 * the status effects and movement palettes, and the palette stays open when the HUD renders again. Foundry renders
 * the HUD again whenever the actor changes, which also updates which markers are active. The listeners sit on the
 * palette itself, which is new on every render, so they never pile up.
 *
 * @introduced v14.0.0
 */
import { MODULE_ID, getSetting } from "./context.js";
import { getColor, getColors } from "./colors.js";
import { getDisplayImage } from "./icons.js";
import { getMarkers, removeDeletedMarkers, toggleMarker } from "./markers.js";

const escape = foundry.utils.escapeHTML;

export function initTokenHUD() {
    Hooks.on("renderTokenHUD", onRenderTokenHUD);
}

/** Render the HUD again, e.g. after the marker list changed. */
export function refreshTokenHUD() {
    const hud = canvas.ready ? canvas.tokens?.hud : null;
    if (hud?.rendered) hud.render();
}

function isButtonShown() {
    if (!getSetting("showButton")) return false;
    return game.user.isGM || !getSetting("gmOnly");
}

function onRenderTokenHUD(app, html) {
    const actor = app.actor;
    const column = html.querySelector(".col.right");
    if (!actor || !column || !isButtonShown() || column.querySelector(`[data-palette="${MODULE_ID}"]`)) return;

    const active = new Set(getMarkers(actor).map(m => m.id));
    const hasDeleted = Array.from(active).some(id => !getColor(id));
    const entries = getColors().map(color => {
        const src = getDisplayImage(color);
        if (!src) return "";
        return `<img class="ntcm-marker${active.has(color.id) ? " active" : ""}" src="${escape(src)}"
            data-color-id="${escape(color.id)}" data-tooltip-text="${escape(color.label)}" alt="${escape(color.label)}">`;
    });
    if (hasDeleted) {
        const label = escape(_loc("NTCM.hud.removeDeleted"));
        entries.push(`<button type="button" class="ntcm-remove-deleted" data-tooltip aria-label="${label}">
            <i class="fa-solid fa-trash" inert></i></button>`);
    }

    const monochrome = getSetting("monochromeIcon");
    const icon = `modules/${MODULE_ID}/assets/${monochrome ? "monochrome" : "rainbow"}.webp`;
    const label = escape(_loc("NTCM.hud.button"));
    const template = document.createElement("template");
    template.innerHTML = `
        <button type="button" class="control-icon ntcm-button${monochrome ? "" : " ntcm-rainbow"}" data-action="togglePalette"
            data-palette="${MODULE_ID}" data-tooltip aria-label="${label}">
            <img src="${icon}" alt="${label}">
        </button>
        <div class="palette ntcm-palette" data-palette="${MODULE_ID}">${entries.join("")}</div>`;

    const palette = template.content.querySelector(".ntcm-palette");
    palette.addEventListener("click", event => onClickPalette(event, app));
    palette.addEventListener("contextmenu", event => onClickPalette(event, app));
    column.prepend(template.content);
}

/**
 * Left or right click on a marker toggles it. With Shift, it is toggled on every controlled token the user owns.
 * @param {PointerEvent} event
 * @param {foundry.applications.hud.TokenHUD} app
 */
function onClickPalette(event, app) {
    const target = event.target.closest("[data-color-id], .ntcm-remove-deleted");
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    const actor = app.actor;
    if (!actor) return;

    if (target.matches(".ntcm-remove-deleted")) {
        removeDeletedMarkers(actor);
        return;
    }

    const actors = [actor];
    if (event.shiftKey) {
        for (const token of canvas.tokens.controlled) {
            const other = token.actor;
            if (other?.isOwner && !actors.includes(other)) actors.push(other);
        }
    }
    toggleMarker(actors, target.dataset.colorId);
}
