/**
 * Feature: markers in PF2e / SF2e chat messages
 * Description: Shows the target's markers next to its name in attack and check messages.
 *
 * @introduced v14.0.0
 */
import { getSetting, isPF2e } from "./context.js";
import { getColor } from "./colors.js";
import { getDisplayImage } from "./icons.js";
import { getMarkers } from "./markers.js";

export function initChatPF2e() {
    if (isPF2e()) Hooks.on("renderChatMessageHTML", onRenderChatMessage);
}

/**
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function onRenderChatMessage(message, html) {
    if (!getSetting("showInChat")) return;
    const actor = message.target?.actor;
    const anchor = html.querySelector(".target-dc")?.firstElementChild;
    if (!actor || !anchor) return;

    const icons = [];
    for (const { id } of getMarkers(actor)) {
        const color = getColor(id);
        const src = getDisplayImage(color);
        if (!src) continue;
        const img = document.createElement("img");
        img.className = "ntcm-chat-icon";
        img.src = src;
        img.alt = color.label;
        img.dataset.tooltipText = color.label;
        icons.push(img);
    }
    anchor.after(...icons);
}
