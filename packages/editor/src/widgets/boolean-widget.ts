import { create, DOMNode } from "@/duct-tape";
import { Editor, SchemaElementBoolean } from "~/editor";
import { Widget } from "./widget";
import { createHelpButton } from "~/components/help";
import { resolveRefPath } from "~/utils/ref-path";

export class BooleanWidget extends Widget {
    private _schema: SchemaElementBoolean;
    private _checkbox: DOMNode<"input">;
    private _value: boolean;

    constructor(editor: Editor, key: string, schema: SchemaElementBoolean, value: boolean, data: Record<string, any> = {}) {
        super(editor, key);

        this._value = value !== undefined ? value : schema.default ?? false;
        this._editor = editor;
        this._schema = schema;
        this.class("boolean-widget");

        const label = schema.label || (schema.labelRef ? "" : key);

        this._checkbox = create(this, "input")
            .attr("type", "checkbox")
            .style("marginRight", "8px")
            .property("checked", this._value)
            .mount(this)
            .on("input", () => {
                this._value = Boolean(this._checkbox.property("checked")) || false;
                this._editor.saveState();
            })
            ;

        const labelText = create(this, "span").text(label);
        create(this, "label")
            .style("cursor", "pointer")
            .mount(this)
            .append(labelText);

        if (schema.labelRef) {
            resolveRefPath(this._editor, schema.labelRef, data)
                .catch(() => undefined)
                .then((resolved) => {
                    const hasValue = resolved !== undefined && resolved !== null && resolved !== "";
                    labelText.text(hasValue ? String(resolved) : schema.label || key);
                });
        }

        if (schema.help || schema.helpFile) {
            createHelpButton(this, this._editor, {
                content: schema.help,
                helpFile: schema.helpFile,
            })
                .mount(this);
        }
    }

    getValue(): any {
        return this._value;
    }
}