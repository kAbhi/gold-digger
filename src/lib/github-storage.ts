import type { PriceHistory, PriceSnapshot } from "@/types";

const GITHUB_API_BASE = "https://api.github.com";

function getEnvVar(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getConfig() {
  return {
    token: getEnvVar("GITHUB_TOKEN"),
    owner: getEnvVar("GITHUB_REPO_OWNER"),
    repo: getEnvVar("GITHUB_REPO_NAME"),
    filePath: getEnvVar("GITHUB_FILE_PATH", "data/prices-history.json"),
  };
}

/** Cached sha from the last GET — used by appendSnapshot to avoid a second round-trip */
let cachedSha: string | undefined;

/**
 * Read the current price history from the GitHub repo.
 * Returns `{ snapshots: [] }` if the file does not exist yet (404).
 * Caches the file's `sha` in module scope for use by `appendSnapshot`.
 */
export async function readHistory(): Promise<PriceHistory> {
  const { token, owner, repo, filePath } = getConfig();

  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${filePath}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
    cache: "no-store",
  });

  if (response.status === 404) {
    // File doesn't exist yet — first run
    cachedSha = undefined;
    return { snapshots: [] };
  }

  if (!response.ok) {
    throw new Error(
      `GitHub GET contents failed: ${response.status} ${response.statusText}`
    );
  }

  const data = (await response.json()) as { content: string; sha: string };

  // Cache sha for the subsequent PUT
  cachedSha = data.sha;

  const decoded = Buffer.from(data.content, "base64").toString("utf-8");
  return JSON.parse(decoded) as PriceHistory;
}

/**
 * Append a new snapshot to the history file and commit it to the GitHub repo.
 * Creates the file if it doesn't exist yet (omits `sha` from the PUT body).
 */
export async function appendSnapshot(snapshot: PriceSnapshot): Promise<void> {
  const { token, owner, repo, filePath } = getConfig();

  const history = await readHistory();
  history.snapshots.push(snapshot);

  const updatedJson = JSON.stringify(history, null, 2);
  const encoded = Buffer.from(updatedJson, "utf-8").toString("base64");

  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${filePath}`;

  const body: Record<string, string> = {
    message: `chore: append price snapshot ${snapshot.fetchedAt}`,
    content: encoded,
  };

  // Only include sha when the file already exists; omit it for initial creation
  if (cachedSha) {
    body.sha = cachedSha;
  }

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `GitHub PUT contents failed: ${response.status} ${response.statusText} — ${errorText}`
    );
  }

  // Update cached sha to the new commit's sha so a subsequent call in the
  // same module lifetime doesn't reuse the now-stale sha
  const result = (await response.json()) as { content?: { sha?: string } };
  cachedSha = result.content?.sha ?? undefined;
}
