import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getCollection, getPosts, getPostBySlug } from "./query";

type Prepared = {
  bind: (...args: unknown[]) => {
    all: () => Promise<{ results: unknown[] }>;
    first: () => Promise<unknown>;
  };
};

function recordingDb() {
  const calls: { sql: string; args: unknown[] }[] = [];
  const db = {
    prepare: (sql: string): Prepared => ({
      bind: (...args) => {
        calls.push({ sql, args });
        return {
          all: async () => ({ results: [] }),
          first: async () => null,
        };
      },
    }),
  } as unknown as D1Database;
  return { db, calls };
}

const throwingDb = {
  prepare: () => { throw new Error("prepare must not be called when name is invalid"); },
} as unknown as D1Database;

describe("getCollection — name validation", () => {
  it.each([
    ["empty", ""],
    ["uppercase", "Posts"],
    ["leading digit", "1posts"],
    ["injection attempt", "posts; DROP TABLE ec_posts"],
    ["quote", `posts"`],
    ["space", "posts events"],
    ["hyphen", "news-items"],
    ["too long (>64 chars)", "a".repeat(65)],
  ])("rejects %s", async (_label, name) => {
    await expect(getCollection(throwingDb, name)).rejects.toThrow(/Invalid collection name/);
  });

  it.each([
    ["snake_case", "events"],
    ["underscores", "news_items"],
    ["digits in middle", "audio2024"],
  ])("accepts %s and quotes table name correctly", async (_label, name) => {
    const { db, calls } = recordingDb();
    await expect(getCollection(db, name)).resolves.toEqual([]);
    expect(calls[0]!.sql).toContain(`FROM "ec_${name}"`);
  });
});

describe("getPosts — list query shape", () => {
  it("binds given limit and does NOT select content", async () => {
    const { db, calls } = recordingDb();
    await getPosts(db, 7);
    expect(calls[0]!.args).toEqual([7]);
    expect(calls[0]!.sql).toMatch(/FROM ec_posts/);
    expect(calls[0]!.sql).not.toMatch(/\bcontent\b/);
  });

  it("uses default limit 50 when omitted", async () => {
    const { db, calls } = recordingDb();
    await getPosts(db);
    expect(calls[0]!.args).toEqual([50]);
  });
});

describe("getPostBySlug — detail query shape", () => {
  it("includes content column and binds slug", async () => {
    const { db, calls } = recordingDb();
    await getPostBySlug(db, "hello-world");
    expect(calls[0]!.args).toEqual(["hello-world"]);
    expect(calls[0]!.sql).toMatch(/\bcontent\b/);
  });
});

describe("schema contract — seed.sql ↔ query column lists", () => {
  const SEED = readFileSync(
    join(__dirname, "../../../sites/demo/seed.sql"),
    "utf8",
  );
  const EXPECTED_POST_COLS = [
    "id", "slug", "status", "locale", "version", "author_id",
    "title", "excerpt", "featured_image", "content",
    "published_at", "created_at", "updated_at", "deleted_at",
  ];

  it("seed.sql ec_posts declares every column the queries SELECT", () => {
    for (const col of EXPECTED_POST_COLS) {
      expect(SEED).toMatch(new RegExp(`"${col}"`));
    }
  });
});
