import type { Metadata } from "next";
import Link from "next/link";
import { FileText, PenSquare } from "lucide-react";

import { Header } from "@/components/shared/Header";
import { T } from "@/components/shared/T";
import { PostListView } from "@/components/blog/PostListView";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth-actions";

export const metadata: Metadata = {
  title: "Bài viết | niis",
  description:
    "Chia sẻ kiến thức lập trình, hướng dẫn kỹ thuật và ghi chép cá nhân.",
};

interface BlogPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    topic?: string;
  }>;
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <Header />

      <main className="container mx-auto flex-1 max-w-6xl px-4 pt-24 pb-20">
        <section className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              <T k="blog.title" />
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              <T k="blog.subtitle" />
            </p>
          </div>

          {user && (
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full px-3.5"
                asChild
              >
                <Link href="/blog/me">
                  <FileText className="size-3.5" />
                  <T k="blog.myPosts" />
                </Link>
              </Button>
              <Button size="sm" className="rounded-full px-4" asChild>
                <Link href="/blog/new">
                  <PenSquare className="size-3.5" />
                  <T k="blog.writePost" />
                </Link>
              </Button>
            </div>
          )}
        </section>

        <PostListView
          initialQuery={params.q ?? ""}
          initialCategory={params.category ?? null}
          initialTopic={params.topic ?? null}
        />
      </main>
    </div>
  );
}
