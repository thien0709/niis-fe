import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, User } from "lucide-react";

import { Header } from "@/components/shared/Header";
import { T } from "@/components/shared/T";
import { MarkdownRenderer } from "@/components/blog/MarkdownRenderer";
import { PostActionToolbar } from "@/components/blog/PostActionToolbar";
import { Button } from "@/components/ui/button";
import { type Locale } from "@/lib/i18n";
import { getServerLocale } from "@/lib/locale-server";
import { getPostBySlug } from "@/lib/serverApi";
import type { Post } from "@/types";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function getReadTimeMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function formatDate(dateStr: string | null, locale: Locale): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale === "en" ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const post = await getPostBySlug(slug);
    return {
      title: `${post.title} | niis`,
      description: post.content_markdown.slice(0, 150),
    };
  } catch {
    return { title: "Bài viết | niis" };
  }
}

export default async function BlogPostPage({ params }: PageProps) {
  const [{ slug }, cookieStore, locale] = await Promise.all([
    params,
    cookies(),
    getServerLocale(),
  ]);
  const token = cookieStore.get("token")?.value;

  let post: Post;
  try {
    post = await getPostBySlug(slug, token);
  } catch {
    return notFound();
  }

  const formattedDate = formatDate(post.created_at, locale);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <Header />

      <div className="mx-auto mt-14 w-full max-w-6xl flex-1 px-4 py-10 pb-24 sm:px-6 lg:px-10 lg:pb-16 xl:max-w-[1280px] 2xl:max-w-[1400px]">
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            className="group rounded-full px-3 text-muted-foreground hover:text-foreground"
            asChild
          >
            <Link href="/blog">
              <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              <T k="blog.backToList" />
            </Link>
          </Button>
        </div>

        {/* Article + Vertical Sticky Toolbar on the Right */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-8">
          <article className="min-w-0 rounded-2xl border border-border/70 bg-card/80 p-6 shadow-xs sm:p-10 lg:p-12">
            <header className="mb-8 border-b border-border/60 pb-8">
              <div className="mb-5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {formattedDate && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/60 px-3 py-1 font-medium text-foreground">
                    <Calendar className="size-3.5" />
                    {formattedDate}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" />
                  {getReadTimeMinutes(post.content_markdown)}{" "}
                  <T k="blog.minRead" />
                </span>
                {post.author_username ? (
                  <Link
                    href={`/u/${encodeURIComponent(post.author_username)}`}
                    className="inline-flex items-center gap-1 font-medium text-foreground/85 transition-colors hover:text-primary hover:underline"
                  >
                    <User className="size-3.5" />
                    {post.author_name || post.author_username}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <User className="size-3.5" />
                    {post.author_name || post.author_id.slice(0, 8)}
                  </span>
                )}
              </div>

              <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
                {post.title}
              </h1>

              {post.topics && post.topics.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {post.topics.map((topic) => (
                    <Link
                      key={topic}
                      href={`/blog?topic=${encodeURIComponent(topic)}`}
                      className="inline-flex items-center rounded-full border border-border/70 bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:bg-accent hover:text-foreground"
                    >
                      #{topic}
                    </Link>
                  ))}
                </div>
              )}

              {post.cover_image_url && (
                <div className="mt-6 aspect-[16/9] max-h-[520px] w-full overflow-hidden rounded-xl border border-border/70 bg-muted lg:aspect-[21/9]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.cover_image_url}
                    alt={post.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </header>

            <MarkdownRenderer content={post.content_markdown} />

            <footer className="mt-12 border-t border-border/60 pt-6">
              <p className="text-xs italic text-muted-foreground">
                <T k="blog.thanksFooter" />
              </p>
            </footer>
          </article>

          <PostActionToolbar
            postId={post.id}
            postTitle={post.title}
            postSlug={post.slug}
            initialLiked={Boolean(post.is_liked)}
            initialLikeCount={post.like_count ?? 0}
            initialSaved={Boolean(post.is_saved)}
            initialSaveCount={post.save_count ?? 0}
            initialCommentCount={post.comment_count ?? 0}
          />
        </div>
      </div>
    </div>
  );
}
