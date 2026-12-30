import { Buffer } from "node:buffer";
import { createPublicKey, verify } from "node:crypto";
import AxiniteTypeError from "../errors/AxiniteTypeError.js";

export type Ed25519Verifier = (message: Uint8Array, signatureHex: unknown) => boolean;

export function createEd25519Verifier(publicKeyHex: string): Ed25519Verifier {
    if (typeof publicKeyHex !== "string" || publicKeyHex.length !== 64 || /[^0-9a-f]/i.test(publicKeyHex)) {
        throw new AxiniteTypeError("An Ed25519 public key must be a 32-byte hexadecimal string.");
    }

    const publicKey = createPublicKey({
        key: { kty: "OKP", crv: "Ed25519", x: Buffer.from(publicKeyHex, "hex").toString("base64url") },
        format: "jwk"
    });

    return (message, signatureHex) => {
        if (typeof signatureHex !== "string" || signatureHex.length !== 128 || /[^0-9a-f]/i.test(signatureHex)) return false;
        return verify(null, message, publicKey, Buffer.from(signatureHex, "hex"));
    };
}
