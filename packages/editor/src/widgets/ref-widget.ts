import { create, DOMNode } from "@/duct-tape";
import { Editor, SchemaElementRef } from "~/editor";
import { Widget } from "./widget";
import { resolveRefPath } from "~/utils/ref-path";

export class RefWidget extends Widget {
    private _schema: SchemaElementRef;
    private _data: Record<string, any>;
    private _ref: DOMNode<"div">;

    constructor(editor: Editor, key: string, schema: SchemaElementRef, data: Record<string, any>) {
        super(editor, key);

        this._schema = schema;
        this._data = data;
        this.class("ref-widget");

        if (schema.help || schema.helpFile || schema.label) {
            const label = this._schema.label || key;
            create(this, "label")
                .text(label)
                .style("display", "block")
                .style("marginBottom", "4px")
                .mount(this);
        }

        this._ref = create(this, "div")
            .style("display", "block")
            .style("marginBottom", "8px")
            .mount(this);

        this.build();

    }

    async build(): Promise<void> {
        let value = await resolveRefPath(this._editor, this._schema.path, this._data);

        const labels = this._schema.enum;
        if (labels && typeof labels === "object" && typeof value === "string" && labels[value] !== undefined) {
            value = labels[value];
        }

        this._ref.text(value || "");
    }

    getValue(): any {
        return null; // RefWidget does not have a direct value to return
    }
}