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
// Six digits can be typed. The scan secret in the room QR cannot be guessed.
export const scans = (input: string) => /^[a-f0-9]{32}$/.test(input);
export function acceptsCode(key: string, now: number, input: string) {
  const current = scans(input) ? scan : code;
  return input === current(key, now) || input === current(key, now - period);
}
export const scan = (key: string, now: number) =>
  createHmac("sha256", key)
    .update("scan" + Math.floor(now / period))
    .digest("hex")
    .slice(0, 32);
// One IPv6 customer owns a whole /64, so the first four groups identify them.
export function network(ip: string) {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [],
    right = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? 0 : 8 - left.length - right.length;
  return [...left, ...Array<string>(Math.max(0, zeros)).fill("0"), ...right]
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, ""))
    .join(":");
}
export function code(key: string, now: number) {
  return String(
    createHmac("sha256", key)
      .update(String(Math.floor(now / period)))
      .digest()
      .readUInt32BE(0) % 1000000,
  ).padStart(6, "0");
}
