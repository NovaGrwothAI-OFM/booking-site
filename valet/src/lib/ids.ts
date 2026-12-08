import { randomBytes, randomUUID } from "crypto";
export const newToken = () => randomBytes(24).toString("base64url");
export const newUploadSession = () => randomUUID();
export function newRef() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = randomBytes(6);
  return "BK-" + Array.from(b, (x) => alphabet[x % alphabet.length]).join("");
}
