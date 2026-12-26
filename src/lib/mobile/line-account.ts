import { getAccountStore, LineAlreadyLinkedError } from "@/lib/mobile/accounts";
import type { LineIdentity } from "@/lib/mobile/line-login";

export const LINE_LINKED_ELSEWHERE = "這個 LINE 帳號已經綁定在其他帳號";

/**
 * Turns a verified LINE identity into one of our accounts and returns its id: links LINE to
 * `linkUserId` when given, otherwise finds or creates the account that belongs to this LINE user.
 * Throws `LineAlreadyLinkedError` when linking a LINE user that another account already has.
 */
export async function resolveLineAccount(identity: LineIdentity, linkUserId: string | null): Promise<string> {
  const store = getAccountStore();
  const existing = await store.findByLineId(identity.lineUserId);

  if (linkUserId) {
    if (existing && existing.id !== linkUserId) throw new LineAlreadyLinkedError();
    if (!existing) await store.attachLine(linkUserId, identity.lineUserId);
    return linkUserId;
  }

  if (existing) return existing.id;
  try {
    return (await store.create({ name: identity.displayName, lineUserId: identity.lineUserId })).id;
  } catch (err) {
    // The app may repeat a request whose response was lost while the first one is still creating the account.
    const created = err instanceof LineAlreadyLinkedError ? await store.findByLineId(identity.lineUserId) : null;
    if (!created) throw err;
    return created.id;
  }
}
