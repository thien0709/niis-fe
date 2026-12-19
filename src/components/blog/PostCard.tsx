"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  FileText,
  Heart,
  MessageCircle,
  User,
} from "lucide-react";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PostSummary } from "@/types";

export type PostLayoutMode = "grid" | "list" | "horizontal";

interface PostCardProps {
  post: PostSummary;
  layout: PostLayoutMode;
  categoryName?: string;
}

function formatPostDate(dateStr: string | null, locale: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale === "en" ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function PostCover({
  url,
  title,
  className,
}: {
  url: string | null;
  title: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-muted/60",
        className
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted/80 via-muted/40 to-background">
          <FileText
            className="size-8 text-muted-foreground/30 transition-transform duration-500 ease-out group-hover:scale-110 group-hover:text-muted-foreground/50"
            strokeWidth={1.5}
          />
        </div>
      )}
    </div>
  );
}

function PostStats({ post }: { post: PostSummary }) {
  const { t } = useLanguage();
  const likes = post.like_count ?? 0;
  const comments = post.comment_count ?? 0;
  const saves = post.save_count ?? 0;

  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1" title={t.postCard.likes}>
        <Heart className="size-3" />
        {likes}
      </span>
      <span className="inline-flex items-center gap-1" title={t.postCard.comments}>
        <MessageCircle className="size-3" />
        {comments}
      </span>
      <span className="inline-flex items-center gap-1" title={t.postCard.saves}>
        <Bookmark className="size-3" />
        {saves}
      </span>
    </div>
  );
}

export function PostCard({ post, layout, categoryName }: PostCardProps) {
  const { locale, t } = useLanguage();
  const formattedDate = formatPostDate(post.created_at, locale);
  const topics = post.topics ?? [];

  if (layout === "list") {
    return (
      <Link href={`/blog/${post.slug}`} className="group block">
        <Card className="overflow-hidden border-border/70 bg-card/80 py-0 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-border hover:bg-accent/20 hover:shadow-sm">
          <div className="flex flex-col sm:flex-row">
            <PostCover
              url={post.cover_image_url}
              title={post.title}
              className="aspect-[16/9] w-full shrink-0 border-b border-border/60 sm:aspect-auto sm:w-52 sm:border-r sm:border-b-0 md:w-60"
            />

            <div className="flex flex-1 flex-col justify-between gap-4 p-5">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {categoryName && (
                      <Badge
                        variant="secondary"
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                      >
                        {categoryName}
                      </Badge>
                    )}
                    {formattedDate && (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarDays className="size-3" />
                        {formattedDate}
                      </span>
                    )}
                  </div>

                  <ArrowUpRight className="size-4 text-muted-foreground/60 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                </div>

                <h3 className="line-clamp-2 text-lg font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
                  {post.title}
                </h3>

                {topics.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {topics.slice(0, 4).map((topic) => (
                      <span
                        key={topic}
                        className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] text-muted-foreground"
                      >
                        #{topic}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <User className="size-3.5" />
                  <span className="max-w-40 truncate font-medium text-foreground/80">
                    {post.author_name}
                  </span>
                </span>
                <PostStats post={post} />
              </div>
            </div>
          </div>
        </Card>
      </Link>
    );
  }

  const isHorizontal = layout === "horizontal";

  return (
    <Link href={`/blog/${post.slug}`} className="group block h-full">
      <Card
        className={cn(
          "flex h-full flex-col overflow-hidden border-border/70 bg-card/80 py-0 transition-all duration-200 ease-out hover:-translate-y-1 hover:border-border hover:bg-accent/20 hover:shadow-md",
          isHorizontal && "select-none"
        )}
      >
        <PostCover
          url={post.cover_image_url}
          title={post.title}
          className={cn(
            "w-full border-b border-border/60",
            isHorizontal ? "aspect-[16/10]" : "aspect-[16/9]"
          )}
        />

        <div className="flex flex-1 flex-col justify-between gap-4 p-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              {categoryName ? (
                <Badge
                  variant="secondary"
                  className="max-w-[65%] truncate rounded-full px-2 py-0 text-[11px] font-medium"
                >
                  {categoryName}
                </Badge>
              ) : (
                <span className="text-[11px] font-medium text-muted-foreground">
                  {t.postCard.fallbackCategory}
                </span>
              )}

              {formattedDate && (
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {formattedDate}
                </span>
              )}
            </div>

            <h3
              className={cn(
                "line-clamp-2 font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary",
                isHorizontal ? "text-base" : "text-[15px]"
              )}
            >
              {post.title}
            </h3>

            {topics.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {topics.slice(0, 3).map((topic) => (
                  <span
                    key={topic}
                    className="rounded-full border border-border/60 bg-muted/45 px-2 py-0 text-[10px] text-muted-foreground"
                  >
                    #{topic}
                  </span>
                ))}
                {topics.length > 3 && (
                  <span className="text-[10px] text-muted-foreground">
                    +{topics.length - 3}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-3">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <User className="size-3 shrink-0" />
              <span className="truncate">{post.author_name}</span>
            </span>

            <PostStats post={post} />
          </div>
        </div>
      </Card>
    </Link>
  );
}
