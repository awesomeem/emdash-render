import { describe, it, expect } from "vitest";
import { getCollection } from "./query";

type PreparedLike = {
  bind: (...args: unknown[]) => { all: () => Promise<{ results: unknown[] }> };
};

function makeDb(onPrepare: (sql: string) => PreparedLike) {
  return { prepare: onPrepare } as unknown as D1Database;
}

const throwingDb = makeDb(() => {
  throw new Error("prepare() must not be called when name is invalid");
});

describe("getCollection — name validation", () => {
  it.each([
    ["empty string", ""],
    ["uppercase", "Posts"],
    ["leading digit", "1posts"],
    ["injection attempt", "posts; DROP TABLE ec_posts"],
    ["quote", `posts"`],
    ["space", "posts events"],
    ["hyphen", "news-items"],
  ])("rejects %s", async (_label, name) => {
    await expect(getCollection(throwingDb, name)).rejects.toThrow(/Invalid collection name/);
  });

  it.each([
    ["snake_case", "events"],
    ["underscores", "news_items"],
    ["digits in middle", "audio2024"],
  ])("accepts %s", async (_label, name) => {
    let captured: string | undefined;
    const db = makeDb((sql) => {
      captured = sql;
      return {
        bind: () => ({ all: async () => ({ results: [] }) }),
      };
    });
    await expect(getCollection(db, name)).resolves.toEqual([]);
    expect(captured).toContain(`FROM "ec_${name}"`);
  });
});
