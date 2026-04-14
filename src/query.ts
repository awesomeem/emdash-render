import type { EmDashEntry, EmDashPost, EmDashPage } from "./types";

export type EmDashPostSummary = Omit<EmDashPost, "content">;
export type EmDashPageSummary = Omit<EmDashPage, "content">;

const POST_LIST_COLUMNS =
  "id, slug, status, locale, version, author_id, title, excerpt, featured_image, published_at, created_at, updated_at, deleted_at";
const POST_DETAIL_COLUMNS = `${POST_LIST_COLUMNS}, content`;
const PAGE_LIST_COLUMNS =
  "id, slug, status, locale, version, author_id, title, published_at, created_at, updated_at, deleted_at";
const PAGE_DETAIL_COLUMNS = `${PAGE_LIST_COLUMNS}, content`;

const COLLECTION_NAME_RE = /^[a-z][a-z0-9_]*$/;

export async function getPosts(db: D1Database, limit = 50): Promise<EmDashPostSummary[]> {
  const { results } = await db.prepare(
    `SELECT ${POST_LIST_COLUMNS} FROM ec_posts WHERE status = 'published' AND deleted_at IS NULL ORDER BY published_at DESC LIMIT ?`
  ).bind(limit).all<EmDashPostSummary>();
  return results;
}

export async function getPostBySlug(db: D1Database, slug: string): Promise<EmDashPost | null> {
  return db.prepare(
    `SELECT ${POST_DETAIL_COLUMNS} FROM ec_posts WHERE slug = ? AND status = 'published' AND deleted_at IS NULL`
  ).bind(slug).first<EmDashPost>();
}

export async function getPages(db: D1Database): Promise<EmDashPageSummary[]> {
  const { results } = await db.prepare(
    `SELECT ${PAGE_LIST_COLUMNS} FROM ec_pages WHERE status = 'published' AND deleted_at IS NULL ORDER BY title`
  ).all<EmDashPageSummary>();
  return results;
}

export async function getPageBySlug(db: D1Database, slug: string): Promise<EmDashPage | null> {
  return db.prepare(
    `SELECT ${PAGE_DETAIL_COLUMNS} FROM ec_pages WHERE slug = ? AND status = 'published' AND deleted_at IS NULL`
  ).bind(slug).first<EmDashPage>();
}

export async function getCollection(
  db: D1Database,
  collection: string,
  limit = 50,
): Promise<(Partial<EmDashEntry> & Record<string, unknown>)[]> {
  if (!COLLECTION_NAME_RE.test(collection)) {
    throw new Error(`Invalid collection name: ${JSON.stringify(collection)}`);
  }
  const table = `ec_${collection}`;
  const { results } = await db.prepare(
    `SELECT * FROM "${table}" WHERE status = 'published' AND deleted_at IS NULL ORDER BY published_at DESC LIMIT ?`
  ).bind(limit).all<Partial<EmDashEntry> & Record<string, unknown>>();
  return results;
}
