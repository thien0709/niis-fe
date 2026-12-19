import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  FileText,
  Heart,
  MessageCircle,
  PenSquare,
  Sparkles,
  User,
} from "lucide-react";

import { PostCard } from "@/components/blog/PostCard";
import { Header } from "@/components/shared/Header";
import { T } from "@/components/shared/T";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth-actions";
import { type Locale } from "@/lib/i18n";
import { getServerLocale } from "@/lib/locale-server";
import { getCategories, getPosts } from "@/lib/serverApi";
import type { Category, PostSummary } from "@/types";

export const dynamic = "force-dynamic";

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

export default async function HomePage() {
  const [locale, user, postsResult, categoriesResult] = await Promise.all([
    getServerLocale(),
    getCurrentUser(),
    getPosts(1, 7).catch(() => null),
    getCategories().catch(() => [] as Category[]),
  ]);

  const posts: PostSummary[] = postsResult?.items ?? [];
  const totalPosts = postsResult?.total ?? posts.length;
  const categories = categoriesResult ?? [];

  const categoryMap = new Map<string, string>();
  for (const cat of categories) {
    categoryMap.set(cat.id, cat.name);
  }

  const featuredPost = posts[0] ?? null;
  const recentPosts = posts.slice(1, 7);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-28 pb-20 sm:px-6">
        {/* Hero Section */}
        <section className="relative mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-foreground/70" />
            <T k="home.badge" />
          </div>

          <h1 className="bg-gradient-to-b from-foreground via-foreground to-muted-foreground bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl lg:text-6xl">
            <T k="home.title" />
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            <T k="home.subtitle" />
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" className="rounded-full px-6" asChild>
              <Link href="/blog">
                <T k="home.explorePosts" />
                <ArrowRight className="size-4" />
              </Link>
            </Button>

            {user ? (
              <Button
                size="lg"
                variant="outline"
                className="rounded-full px-6"
                asChild
              >
                <Link href="/blog/new">
                  <PenSquare className="size-4" />
                  <T k="home.writeNew" />
                </Link>
              </Button>
            ) : (
              <Button
                size="lg"
                variant="outline"
                className="rounded-full px-6"
                asChild
              >
                <Link href="/about">
                  <T k="home.aboutMe" />
                </Link>
              </Button>
            )}
          </div>

          {/* Categories Strip */}
          {categories.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
              {categories.slice(0, 8).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/blog?category=${encodeURIComponent(cat.slug)}`}
                >
                  <Badge
                    variant="secondary"
                    className="rounded-full border border-border/60 bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:text-foreground"
                  >
                    {cat.name}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Featured Post */}
        {featuredPost ? (
          <section className="mt-16 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <T k="home.latestPost" />
              </h2>
              <span className="text-xs text-muted-foreground">
                {totalPosts} <T k="home.publishedCount" />
              </span>
            </div>

            <Link href={`/blog/${featuredPost.slug}`} className="group block">
              <Card className="overflow-hidden border-border/70 bg-card/85 py-0 transition-all duration-300 hover:border-border hover:shadow-md">
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Cover */}
                  <div className="relative aspect-[16/10] overflow-hidden border-b border-border/60 bg-muted/60 lg:col-span-7 lg:aspect-auto lg:min-h-[320px] lg:border-r lg:border-b-0">
                    {featuredPost.cover_image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={featuredPost.cover_image_url}
                        alt={featuredPost.title}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted/80 via-muted/40 to-background">
                        <FileText
                          className="size-14 text-muted-foreground/25 transition-transform duration-500 group-hover:scale-110"
                          strokeWidth={1.3}
                        />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-5">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {featuredPost.category_id &&
                          categoryMap.get(featuredPost.category_id) && (
                            <Badge
                              variant="secondary"
                              className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                            >
                              {categoryMap.get(featuredPost.category_id)}
                            </Badge>
                          )}
                        {featuredPost.created_at && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <CalendarDays className="size-3.5" />
                            {formatDate(featuredPost.created_at, locale)}
                          </span>
                        )}
                      </div>

                      <h3 className="text-2xl font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-3xl">
                        {featuredPost.title}
                      </h3>

                      <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <User className="size-3.5" />
                        <span className="font-medium text-foreground/80">
                          {featuredPost.author_name}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-border/60 pt-4">
                      <div className="flex items-center gap-3.5 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="size-3.5" />
                          {featuredPost.like_count ?? 0}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="size-3.5" />
                          {featuredPost.comment_count ?? 0}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Bookmark className="size-3.5" />
                          {featuredPost.save_count ?? 0}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground transition-transform duration-200 group-hover:translate-x-0.5">
                        <T k="home.readArticle" />
                        <ArrowRight className="size-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          </section>
        ) : (
          <section className="mt-16">
            <Card className="flex flex-col items-center justify-center gap-3 border-dashed p-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <FileText className="size-5" />
              </div>
              <p className="text-sm font-medium text-foreground">
                <T k="home.emptyTitle" />
              </p>
              <p className="text-xs text-muted-foreground">
                <T k="home.emptyDesc" />
              </p>
              {user && (
                <Button size="sm" className="mt-2 rounded-full" asChild>
                  <Link href="/blog/new">
                    <T k="home.writeFirst" />
                  </Link>
                </Button>
              )}
            </Card>
          </section>
        )}

        {/* Recent Posts Grid */}
        {recentPosts.length > 0 && (
          <section className="mt-16 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                <T k="home.recentPosts" />
              </h2>
              <Button
                variant="ghost"
                size="sm"
                className="group rounded-full text-xs text-muted-foreground hover:text-foreground"
                asChild
              >
                <Link href="/blog">
                  <T k="home.viewAll" />
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recentPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  layout="grid"
                  categoryName={
                    post.category_id ? categoryMap.get(post.category_id) : undefined
                  }
                />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
