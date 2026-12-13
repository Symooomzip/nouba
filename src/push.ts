// Alerts carry no content. The phone wakes up and asks the shop for its own
// ticket, so the push services of Apple, Google or Mozilla learn nothing.
const services = [
  "fcm.googleapis.com",
  "push.apple.com",
  "push.services.mozilla.com",
  "notify.windows.com",
];
// A visitor chooses this address, so only real push services are accepted.
export function pushable(endpoint: unknown, test?: string): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 1024) return false;
  if (test && endpoint.startsWith(test)) return true;
  if (!URL.canParse(endpoint)) return false;
  const u = new URL(endpoint);
  return (
    u.protocol === "https:" &&
    !u.port &&
    !u.username &&
    services.some((s) => u.hostname === s || u.hostname.endsWith("." + s))
  );
}
const base64 = (b: ArrayBuffer | Uint8Array) =>
  Buffer.from(b as Uint8Array).toString("base64url");
export type Keys = { pub: string; jwk: JsonWebKey };
export async function makeKeys(): Promise<Keys> {
  const pair = (await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  return {
    pub: base64(
      (await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer,
    ),
    jwk: (await crypto.subtle.exportKey("jwk", pair.privateKey)) as JsonWebKey,
  };
}
// VAPID, RFC 8292: proves to the push service which site is sending.
export async function authorize(k: Keys, audience: string, site: string) {
  const part = (v: object) => base64(Buffer.from(JSON.stringify(v)));
  const body =
    part({ typ: "JWT", alg: "ES256" }) +
    "." +
    part({
      aud: audience,
      exp: Math.floor(Date.now() / 1000) + 12 * 3600,
      sub: site,
    });
  const key = await crypto.subtle.importKey(
    "jwk",
    k.jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    Buffer.from(body),
  );
  return `vapid t=${body}.${base64(signature)}, k=${k.pub}`;
}
