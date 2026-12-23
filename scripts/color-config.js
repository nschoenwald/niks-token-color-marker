/**
 * The Marker Colors window (module settings): add, change, sort and delete markers.
 *
 * Every change is saved right away, one after the other. The setting's onChange then updates this window on every
 * client (`refresh`) and applies the icon changes (`refresh.js`).
 *
 * Changed values are written into the existing fields instead of rendering the form again: a render would throw away
 * what is being typed, and a button replaced between pressing and releasing the mouse isn't clicked.
 *
 * @introduced v14.0.0
 * @updated v14.0.1 Queued changes, saves only the changed field, shows changes made by other GMs
 */
import { MODULE_ID } from "./context.js";
import { HEX_PATTERN, createColor, createImage, getColors, limitText, updateColors } from "./colors.js";
import { getDisplayImage } from "./icons.js";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

export class ColorConfig extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
        id: "niks-tcm-color-config",
        tag: "form",
        classes: ["standard-form", "ntcm-color-config"],
        form: {
            handler: ColorConfig.#onChangeField,
            closeOnSubmit: false,
            submitOnChange: true
        },
        actions: {
            addColor: ColorConfig.#onAddColor,
            addImage: ColorConfig.#onAddImage,
            deleteColor: ColorConfig.#onDeleteColor,
            moveUp: ColorConfig.#onMove,
            moveDown: ColorConfig.#onMove
        },
        position: { width: 640, height: 700 },
        window: {
            title: "NTCM.config.title",
            icon: "fa-solid fa-palette",
            resizable: true
        }
    };

    static PARTS = {
        form: {
            template: `modules/${MODULE_ID}/templates/color-config.hbs`,
            scrollable: [".ntcm-scroll"]
        }
    };

    /** Scroll to the marker that was just added on the next render. */
    #scrollToEnd = false;

    /** Set while stored values are written into the fields, because custom elements report that as a change. */
    #syncing = false;

    /** Show the stored list in the open window, if any. */
    static refresh() {
        foundry.applications.instances.get(ColorConfig.DEFAULT_OPTIONS.id)?.#sync();
    }

    /** @inheritDoc */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const colors = getColors();
        context.colors = colors.map((color, index) => ({
            ...color,
            preview: getDisplayImage(color),
            isFirst: index === 0,
            isLast: index === colors.length - 1
        }));
        return context;
    }

    /** @inheritDoc */
    _onRender(context, options) {
        super._onRender(context, options);
        if (this.#scrollToEnd) {
            this.#scrollToEnd = false;
            const scroll = this.element.querySelector(".ntcm-scroll");
            if (scroll) scroll.scrollTop = scroll.scrollHeight;
        }
    }

    /** Write the stored values into the fields. Only renders again if markers were added, deleted or moved. */
    #sync() {
        if (!this.rendered) return;
        const colors = getColors();
        const rows = Array.from(this.element.querySelectorAll("tr[data-color-id]"));
        if ((rows.length !== colors.length) || rows.some((row, i) => row.dataset.colorId !== colors[i].id)) {
            this.render();
            return;
        }
        this.#syncing = true;
        try {
            colors.forEach((color, i) => this.#syncRow(rows[i], color));
        } finally {
            this.#syncing = false;
        }
    }

    /**
     * @param {HTMLTableRowElement} row
     * @param {object} color
     */
    #syncRow(row, color) {
        const src = getDisplayImage(color);
        const img = row.querySelector(".ntcm-col-preview img");
        if (img.getAttribute("src") !== src) img.src = src;
        img.alt = color.label;
        img.hidden = !src;
        row.querySelector(".ntcm-col-preview i").hidden = !!src;

        for (const field of row.querySelectorAll("[name]")) {
            const stored = color[getFieldKey(field)] ?? "";
            // Something is being typed here that isn't saved yet
            const isDraft = field.contains(document.activeElement) && (field.value !== field.dataset.stored);
            if (isDraft && (field.value !== stored)) continue;
            field.dataset.stored = stored;
            if (field.value !== stored) field.value = stored;
        }
    }

    /**
     * Save a changed field. Invalid values are not saved; the field shows the stored value again.
     * @this {ColorConfig}
     * @param {SubmitEvent|Event} event
     */
    static async #onChangeField(event) {
        if (this.#syncing || (event.type !== "change")) return;
        const field = event.target.closest("[name]");
        const id = field?.closest("[data-color-id]")?.dataset.colorId;
        if (!id) return;
        const key = getFieldKey(field);
        const value = cleanValue(key, field.value);
        if (value === null) {
            if (key !== "label") ui.notifications.warn("NTCM.config.invalidColor", { localize: true });
            field.value = field.dataset.stored;
            return;
        }
        if (field.value !== value) field.value = value;
        await updateColors(colors => {
            const color = colors.find(c => c.id === id);
            if (!color || (color[key] === value)) return null;
            color[key] = value;
            return colors;
        });
    }

    /** @this {ColorConfig} */
    static async #onAddColor() {
        await this.#add(createColor());
    }

    /** @this {ColorConfig} */
    static async #onAddImage() {
        await this.#add(createImage());
    }

    /** @param {object} color */
    async #add(color) {
        try {
            await updateColors(colors => {
                this.#scrollToEnd = true;
                return [...colors, color];
            });
        } catch (err) {
            this.#scrollToEnd = false;
            throw err;
        }
    }

    /** @this {ColorConfig} */
    static async #onDeleteColor(event, target) {
        const id = target.closest("[data-color-id]")?.dataset.colorId;
        const color = getColors().find(c => c.id === id);
        if (!color) return;
        const confirmed = await DialogV2.confirm({
            window: { title: "NTCM.config.deleteTitle" },
            content: `<p>${_loc("NTCM.config.deleteContent", { name: foundry.utils.escapeHTML(color.label) })}</p>`,
            yes: { default: true }
        });
        if (confirmed) await updateColors(colors => colors.filter(c => c.id !== id));
    }

    /** @this {ColorConfig} */
    static async #onMove(event, target) {
        const id = target.closest("[data-color-id]")?.dataset.colorId;
        const offset = target.dataset.action === "moveUp" ? -1 : 1;
        await updateColors(colors => {
            const from = colors.findIndex(c => c.id === id);
            const to = from + offset;
            if ((from < 0) || (to < 0) || (to >= colors.length)) return null;
            colors.splice(to, 0, colors.splice(from, 1)[0]);
            return colors;
        });
    }
}

/** The property of a marker that a field shows. Field names are "colors.<id>.<property>". */
function getFieldKey(field) {
    return field.getAttribute("name").split(".").pop();
}

/**
 * @param {string} key
 * @param {string} value
 * @returns {string|null} The value to save, or null if it is invalid
 */
function cleanValue(key, value) {
    value = String(value ?? "").trim();
    switch (key) {
        case "label": return value || null;
        case "text": return limitText(value);
        case "hex":
        case "textColor": return HEX_PATTERN.test(value) ? value.toLowerCase() : null;
        default: return value;
    }
}
