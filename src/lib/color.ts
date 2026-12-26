import AxiniteTypeError from "../errors/AxiniteTypeError.js";

export type Color = `#${string}` | number;

export function colorToNum(color: Color): number {
    if (typeof color === "number") return color;

    let hex = color.slice(1);

    if (color.length === 4) {
        hex = color.split("")
            .map(c => c.repeat(2))
            .join("");
    }

    const result = parseInt(hex, 16);
    if (isNaN(result)) throw new AxiniteTypeError(`${color} is not valid color value.`);

    return result;
}
