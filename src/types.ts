export interface EmDashEntry {
  id: string;
  slug: string;
  status: "published" | "draft" | "scheduled" | "trash";
  locale: string;
  version: number;
  author_id: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  deleted_at: string | null;
}

export interface EmDashPost extends EmDashEntry {
  title: string;
  content: string | null;
  excerpt: string | null;
  featured_image: string | null;
}

export interface EmDashPage extends EmDashEntry {
  title: string;
  content: string | null;
}
