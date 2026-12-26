// Stands in for LINE's ID token verify endpoint so the real-channel code path can be tested without LINE.
// Load it into the dev server, then run the smoke test with LINE_STUB=1 (see mobile/README.md).
// Accepts "stub.<nonce>.<id>.<name>"; the nonce must match, as it does at LINE.
const VERIFY_URL = "https://api.line.me/oauth2/v2.1/verify";
const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  if (String(input) !== VERIFY_URL) return realFetch(input, init);
  const form = new URLSearchParams(init.body);
  const refuse = (error_description) => Response.json({ error: "invalid_request", error_description }, { status: 400 });

  if (form.get("id_token") === "stub-down") return new Response("Bad Gateway", { status: 502 });
  const match = /^stub\.([^.]+)\.([a-z0-9]+)\.(.+)$/.exec(form.get("id_token") ?? "");
  if (!match) return refuse("Invalid IdToken.");
  if (form.get("client_id") !== process.env.LINE_LOGIN_CHANNEL_ID) return refuse("Invalid IdToken Audience.");
  if (form.get("nonce") !== match[1]) return refuse("Invalid IdToken Nonce.");
  return Response.json({ sub: `Ustub${match[2]}`, name: decodeURIComponent(match[3]), nonce: match[1] });
};
