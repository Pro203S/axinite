import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import BitWise from "../../lib/bitwise.js";
import { colorToNum, type Color } from "../../lib/color.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import type { MSG_Embed, MSG_EmbedImage } from "../types.js";

const EmbedFlags = {
    "CONTAINS_EXPLICIT_CONTENT": 1 << 4,
    "IS_CONTENT_INVENTORY_ENTRY": 1 << 5,
    "CONTAINS_GORE_CONTENT": 1 << 6,
    "CONTAINS_SELF_HARM_CONTENT": 1 << 7
};

const EmbedTypes = ["rich", "image", "video", "audio", "gifv", "article", "link", "poll_result", "components"];

export default class Embed {
    private _body: MSG_Embed = {};

    title(data: string) {
        this._body.title = data;
        return this;
    }

    type(data: (typeof EmbedTypes)[number]) {
        this._body.type = data;
        return this;
    }

    description(data: string) {
        this._body.description = data;
        return this;
    }

    url(data: string) {
        this._body.url = data;
        return this;
    }

    timestamp(data: string | Date) {
        if (typeof data === "string") {
            this._body.timestamp = data;
            return this;
        }

        this._body.timestamp = data.toISOString();
        return this;
    }

    color(data: Color) {
        this._body.color = colorToNum(data);
        return this;
    }

    footer(data: MSG_Embed["footer"]) {
        this._body.footer = data;
        return this;
    }

    image(data: MSG_Embed["image"]) {
        this._body.image = data;
        return this;
    }

    thumbnail(data: MSG_Embed["thumbnail"]) {
        this._body.thumbnail = data;
        return this;
    }

    video(data: MSG_Embed["video"]) {
        this._body.video = data;
        return this;
    }

    audio(data: MSG_Embed["audio"]) {
        this._body.audio = data;
        return this;
    }

    provider(data: MSG_Embed["provider"]) {
        this._body.provider = data;
        return this;
    }

    author(data: MSG_Embed["author"]) {
        this._body.author = data;
        return this;
    }

    addField(data: Required<MSG_Embed>["fields"][number]) {
        if (!this._body.fields) this._body.fields = [];
        this._body.fields.push(data);
        return this;
    }

    addComponent(data: Required<MSG_Embed>["components"][number]) {
        if (!this._body.components) this._body.components = [];
        this._body.components.push(data);
        return this;
    }

    addFlag(data: keyof typeof EmbedFlags) {
        if (!this._body.flags) this._body.flags = 0;
        this._body.flags = BitWise.combine([this._body.flags, EmbedFlags[data]]);
        return this;
    }

    getJSON() {
        const { footer, author, image, thumbnail, fields } = this._body;
        if (footer !== undefined) {
            const keys = ["text"] satisfies (keyof typeof footer)[];
            if (!IncludesKeys(footer, keys)) throw new AxiniteTypeError("Missing required properties for Embed footer.", {
                "need": keys
            });
        }
        if (author !== undefined) {
            const keys = ["name"] satisfies (keyof typeof author)[];
            if (!IncludesKeys(author, keys)) throw new AxiniteTypeError("Missing required properties for Embed author.", {
                "need": keys
            });
        }

        const mediaKeys = ["url"] satisfies (keyof MSG_EmbedImage)[];
        if (image !== undefined && !IncludesKeys(image, mediaKeys)) throw new AxiniteTypeError("Missing required properties for Embed image.", {
            "need": mediaKeys
        });
        if (thumbnail !== undefined && !IncludesKeys(thumbnail, mediaKeys)) throw new AxiniteTypeError("Missing required properties for Embed thumbnail.", {
            "need": mediaKeys
        });

        for (const field of fields ?? []) {
            const keys = ["name", "value"] satisfies (keyof typeof field)[];
            if (!IncludesKeys(field, keys)) throw new AxiniteTypeError("Missing required properties for Embed field.", {
                "need": keys
            });
        }

        return this._body;
    }
}
