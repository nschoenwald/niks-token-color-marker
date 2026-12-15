/**
 * The Marker Colors window (module settings): add, change, sort and delete markers.
 *
 * Every change is saved right away. Changed icons are saved as new files and markers already on tokens are switched
 * to them (`refresh.js`).
 *
 * @introduced v14.0.0
 */
import { MODULE_ID } from "./context.js";
import { HEX_PATTERN, MAX_TEXT_LENGTH, createColor, createImage, getColors, saveColors } from "./colors.js";
import { getDisplayImage } from "./icons.js";
import { applyIconChanges } from "./refresh.js";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

export class ColorConfig extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
        id: "niks-tcm-color-config",
        tag: "form",
        classes: ["standard-form", "ntcm-color-config"],
        form: {
            handler: ColorConfig.#onSubmit,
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

    /** @inheritDoc */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const colors = getColors();
        context.maxTextLength = MAX_TEXT_LENGTH;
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
        if (options.scrollToEnd) {
            const scroll = this.element.querySelector(".ntcm-scroll");
            if (scroll) scroll.scrollTop = scroll.scrollHeight;
        }
    }

    /**
     * Save the changed fields. Invalid colors are not saved; the form shows the stored value again.
     * @this {ColorConfig}
     * @param {SubmitEvent|Event} event
     * @param {HTMLFormElement} form
     * @param {FormDataExtended} formData
     */
    static async #onSubmit(event, form, formData) {
        const submitted = foundry.utils.expandObject(formData.object).colors ?? {};
        const colors = foundry.utils.deepClone(getColors());
        let changed = false;
        let invalid = false;

        for (const color of colors) {
            const values = submitted[color.id];
            if (!values) continue;
            const set = (field, value) => {
                if (value === color[field]) return;
                color[field] = value;
                changed = true;
            };
            const label = String(values.label ?? "").trim();
            if (label) set("label", label);
            if (color.isCustom) {
                if (typeof values.filePath === "string") set("filePath", values.filePath.trim());
                continue;
            }
            for (const field of ["hex", "textColor"]) {
                const value = String(values[field] ?? "").trim().toLowerCase();
                if (HEX_PATTERN.test(value)) set(field, value);
                else invalid = true;
            }
            if (typeof values.text === "string") set("text", values.text.trim().slice(0, MAX_TEXT_LENGTH));
        }

        if (invalid) ui.notifications.warn("NTCM.config.invalidColor", { localize: true });
        if (changed) await this.#save(colors);
        else if (invalid) this.render();
    }

    /** @this {ColorConfig} */
    static async #onAddColor() {
        await this.#save([...getColors(), createColor()], { scrollToEnd: true });
    }

    /** @this {ColorConfig} */
    static async #onAddImage() {
        await this.#save([...getColors(), createImage()], { scrollToEnd: true });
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
        if (confirmed) await this.#save(getColors().filter(c => c.id !== id));
    }

    /** @this {ColorConfig} */
    static async #onMove(event, target) {
        const id = target.closest("[data-color-id]")?.dataset.colorId;
        const colors = [...getColors()];
        const from = colors.findIndex(c => c.id === id);
        const to = from + (target.dataset.action === "moveUp" ? -1 : 1);
        if ((from < 0) || (to < 0) || (to >= colors.length)) return;
        colors.splice(to, 0, colors.splice(from, 1)[0]);
        await this.#save(colors);
    }

    /**
     * Store the list, show it, then save new icons and update existing markers.
     * @param {object[]} colors
     * @param {object} [renderOptions]
     */
    async #save(colors, renderOptions = {}) {
        await saveColors(colors);
        this.render(renderOptions);
        await applyIconChanges();
    }
}
