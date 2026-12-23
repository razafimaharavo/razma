import { DatabaseSync } from "node:sqlite";
import { createHmac, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
export function limiter(dir: string) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, "limits.sqlite"));
  db.exec(
    "PRAGMA busy_timeout=2000; CREATE TABLE IF NOT EXISTS counters (id TEXT PRIMARY KEY,until INTEGER,n INTEGER); CREATE INDEX IF NOT EXISTS expiry ON counters(until); CREATE TABLE IF NOT EXISTS salt (id INTEGER PRIMARY KEY,key TEXT)",
  );
  db.prepare("INSERT OR IGNORE INTO salt VALUES(1,?)").run(
    randomBytes(32).toString("hex"),
  );
  const key = String(db.prepare("SELECT key FROM salt").get()!.key);
  const purge = db.prepare("DELETE FROM counters WHERE until<=?");
  const add = db.prepare(
    "INSERT INTO counters VALUES(?,?,1) ON CONFLICT(id) DO UPDATE SET n=n+1 WHERE n<?",
  );
  return (bucket: string, limit: number, seconds: number) => {
    if (!Number.isSafeInteger(limit) || limit < 1) return false;
    const now = Math.floor(Date.now() / 1000);
    purge.run(now);
    return (
      add.run(
        createHmac("sha256", key).update(bucket).digest("hex"),
        now + seconds,
        limit,
      ).changes === 1
    );
  };
}
export type Limit = ReturnType<typeof limiter>;
