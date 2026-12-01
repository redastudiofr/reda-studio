/**
 * Is the Notion database that stores the pop-up's phone numbers really
 * reachable — token valid, database shared with the integration?
 *
 * The phone pop-up hands out REDA10 only once the number is saved in Notion
 * (app/routes/newsletter.tsx). Checking that the two environment variables
 * exist was not enough: on 1 December 2026 they were set, but pointed at a
 * database the integration could not find (Notion 404), and every visitor
 * who left a number got an error instead of a code. So the pop-up is only
 * shown while Notion actually answers.
 *
 * One request to Notion per server instance every few minutes, never one per
 * visit: the answer is kept in memory. A slow Notion counts as unreachable
 * (no pop-up) rather than slowing the page down.
 */
const NOTION_VERSION = '2022-06-28';
const CHECK_TIMEOUT_MS = 1500;
const FRESH_MS = 5 * 60 * 1000;

let cached: {ok: boolean; at: number; key: string} | null = null;

export async function notionReady(env: {
  NOTION_API_KEY?: string;
  NOTION_PHONE_DATABASE_ID?: string;
}): Promise<boolean> {
  const token = env.NOTION_API_KEY;
  const databaseId = env.NOTION_PHONE_DATABASE_ID;
  if (!token || !databaseId) return false;

  // Keyed on the database, so changing the variable is picked up at once.
  const key = databaseId;
  if (cached && cached.key === key && Date.now() - cached.at < FRESH_MS) {
    return cached.ok;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  let ok = false;
  try {
    const res = await fetch(
      `https://api.notion.com/v1/databases/${databaseId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Notion-Version': NOTION_VERSION,
        },
        signal: controller.signal,
      },
    );
    ok = res.ok;
  } catch {
    ok = false;
  } finally {
    clearTimeout(timer);
  }
  cached = {ok, at: Date.now(), key};
  return ok;
}
