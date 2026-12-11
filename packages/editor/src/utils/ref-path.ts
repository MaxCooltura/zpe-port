import { Editor } from "~/editor";

const cache: Map<string, Promise<any>> = new Map();

function fetchFileData(editor: Editor, file: string): Promise<any> {
    let promise = cache.get(file);
    if (!promise) {
        promise = fetch(editor.api.enginePath(file)).then(async (response) => {
            if (!response.ok) {
                throw new Error(`Failed to fetch file: ${file}`);
            }
            return response.json();
        });
        promise.catch((error) => {
            console.error(`Error fetching file '${file}':`, error);
            cache.delete(file);
        });
        cache.set(file, promise);
    }
    return promise;
}

function fillTokens(template: string, data: Record<string, any>): string {
    return template.replace(/\${(.*?)}/g, (_, key) => {
        const value = data?.[key];
        return value === undefined || value === null ? "" : String(value);
    });
}

function resolveSegments(value: any, segments: string[], data: Record<string, any>): any {
    if (segments.length === 0) {
        return value;
    }
    if (value === undefined || value === null) {
        return undefined;
    }

    const [segment, ...rest] = segments;

    if (segment === "*") {
        const children = Array.isArray(value) ? value : typeof value === "object" ? Object.values(value) : [];
        for (const child of children) {
            const result = resolveSegments(child, rest, data);
            if (result !== undefined) {
                return result;
            }
        }
        return undefined;
    }

    if (segment.startsWith("[") && segment.endsWith("]")) {
        if (!Array.isArray(value)) {
            return undefined;
        }

        const inner = segment.slice(1, -1);

        if (inner.startsWith("{") && inner.endsWith("}")) {
            // Dostęp do elementu tablicy po wartościach właściwości, np. [{id:${id}}]
            const conditions = inner.slice(1, -1).split(",").map((cond) => {
                const [propKey, propValueTemplate = ""] = cond.split(":").map((s) => s.trim());
                return { propKey, propValue: fillTokens(propValueTemplate, data) };
            });
            const found = value.find((item: any) =>
                item && conditions.every(({ propKey, propValue }) => item[propKey] == propValue)
            );
            return resolveSegments(found, rest, data);
        }

        // Dostęp do elementu tablicy po indeksie
        const index = parseInt(inner, 10);
        if (isNaN(index) || index < 0 || index >= value.length) {
            return undefined;
        }
        return resolveSegments(value[index], rest, data);
    }

    const key = fillTokens(segment, data);
    if (typeof value === "object" && Object.prototype.hasOwnProperty.call(value, key)) {
        return resolveSegments(value[key], rest, data);
    }
    return undefined;
}

export async function resolveRefPath(editor: Editor, rawPath: string, data: Record<string, any>): Promise<any> {
    const hashIndex = rawPath.indexOf("#");
    const file = fillTokens(hashIndex >= 0 ? rawPath.slice(0, hashIndex) : rawPath, data);
    const pointer = hashIndex >= 0 ? rawPath.slice(hashIndex + 1) : "";
    const segments = pointer.split("/").filter((seg) => seg.length > 0);

    const fileData = await fetchFileData(editor, file);
    const value = resolveSegments(fileData, segments, data);
    if (value === undefined) {
        console.warn(`Ref path '${rawPath}' could not be resolved.`);
    }
    return value;
}
