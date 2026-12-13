import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  pbkdf2Sync,
  timingSafeEqual,
} from "node:crypto";
export const secret = () => randomBytes(32).toString("hex");
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export function derive(s: string, salt: string) {
  let value = s;
  for (let i = 0; i < 6; i++)
    value = pbkdf2Sync(value, salt, 100000, 32, "sha256").toString("hex");
  return value;
}
export const verify = (s: string, salt: string, expected: string) =>
  timingSafeEqual(Buffer.from(derive(s, salt)), Buffer.from(expected));
export const pin = () => String(randomInt(100000, 1000000));
export const period = 300000;
export function acceptsCode(key: string, now: number, input: string) {
  return input === code(key, now) || input === code(key, now - period);
}
export function code(key: string, now: number) {
  return String(
    createHmac("sha256", key)
      .update(String(Math.floor(now / period)))
      .digest()
      .readUInt32BE(0) % 10000,
  ).padStart(4, "0");
}
