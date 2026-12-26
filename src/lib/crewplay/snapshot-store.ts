import { promises as fs } from "fs";
import path from "path";
import { getStore } from "@netlify/blobs";
import type { RawTeam } from "./types";

export interface Snapshot {
  /** When the site last confirmed this list. */
  fetchedAt: number;
  rows: RawTeam[];
  /** Set while the site keeps answering with far fewer teams than `rows`. */
  shrunkSince?: number;
}

export interface SnapshotStore {
  read(): Promise<Snapshot | null>;
  write(snapshot: Snapshot): Promise<void>;
}

const KEY = "teams-v1";

/** Shared by every serverless instance and kept across deploys. */
const blobStore: SnapshotStore = {
  read: async () => (await getStore("crewplay-teams").get(KEY, { type: "json" })) as Snapshot | null,
  write: async (snapshot) => {
    await getStore("crewplay-teams").setJSON(KEY, snapshot);
  },
};

const FILE = path.join(process.cwd(), ".data", "crewplay-teams.json");

const fileStore: SnapshotStore = {
  async read() {
    try {
      return JSON.parse(await fs.readFile(FILE, "utf-8")) as Snapshot;
    } catch {
      return null;
    }
  },
  async write(snapshot) {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(`${FILE}.tmp`, JSON.stringify(snapshot));
    await fs.rename(`${FILE}.tmp`, FILE);
  },
};

export const defaultSnapshotStore = (): SnapshotStore =>
  process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT || process.env.AWS_LAMBDA_FUNCTION_NAME || "netlifyBlobsContext" in globalThis
    ? blobStore
    : fileStore;
