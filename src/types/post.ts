export interface Topic {
  id: string;
  name: string;
  slug: string;
  post_count: number;
}

export interface PostSummary {
  id: string;
  author_id: string;
  category_id: string | null;
  title: string;
  slug: string;
  cover_image_url: string | null;
  published: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  like_count: number | null;
  comment_count: number | null;
  save_count: number | null;
  author_name: string;
  author_username?: string;
  is_liked?: boolean;
  is_saved?: boolean;
  topics?: string[];
}

export interface Post extends PostSummary {
  content_markdown: string;
}

export interface LikeResponse {
  post_id: string;
  liked: boolean;
  like_count: number;
}

export interface SaveResponse {
  post_id: string;
  saved: boolean;
  save_count: number;
}

export interface CreatePostPayload {
  title: string;
  content_markdown: string;
  cover_image_url?: string | null;
  category_id?: string | null;
  topics?: string[];
}

export interface UpdatePostPayload {
  title?: string;
  content_markdown?: string;
  category_id?: string | null;
  cover_image_url?: string | null;
  published?: boolean;
  topics?: string[];
}
