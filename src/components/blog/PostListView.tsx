"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertCircle,
  FileText,
  GalleryHorizontalEnd,
  Hash,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Rows3,
  Search,
  X,
} from "lucide-react";

import clientApi from "@/lib/clientApi";
import { PostCard, type PostLayoutMode } from "@/components/blog/PostCard";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { usePageLoader } from "@/components/providers/LoadingProvider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import type {
  ApiResponse,
  Category,
  PaginatedResponse,
  PostSummary,
  Topic,
} from "@/types";

const LAYOUT_STORAGE_KEY = "niis_blog_layout";
const LAYOUT_CHANGE_EVENT = "niis-blog-layout-change";
const PAGE_LIMIT = 12;

function isValidLayout(value: string | null): value is PostLayoutMode {
  return value === "grid" || value === "list" || value === "horizontal";
}

function subscribeLayout(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LAYOUT_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LAYOUT_CHANGE_EVENT, callback);
  };
}

function getLayoutSnapshot(): PostLayoutMode {
  try {
    const stored = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    return isValidLayout(stored) ? stored : "grid";
  } catch {
    return "grid";
  }
}

function getServerLayoutSnapshot(): PostLayoutMode {
  return "grid";
}

function setStoredLayout(next: PostLayoutMode) {
  try {
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors in private mode
  }
  window.dispatchEvent(new Event(LAYOUT_CHANGE_EVENT));
}

const LAYOUT_OPTIONS: Array<{
  mode: PostLayoutMode;
  key: "layoutGrid" | "layoutList" | "layoutHorizontal";
  icon: typeof LayoutGrid;
}> = [
  { mode: "grid", key: "layoutGrid", icon: LayoutGrid },
  { mode: "list", key: "layoutList", icon: Rows3 },
  { mode: "horizontal", key: "layoutHorizontal", icon: GalleryHorizontalEnd },
];

function buildPageRange(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];

  if (current > 3) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (current < total - 2) {
    pages.push("ellipsis");
  }

  pages.push(total);
  return pages;
}

interface PostListViewProps {
  initialQuery?: string;
  initialCategory?: string | null;
  initialTopic?: string | null;
}

export function PostListView({
  initialQuery = "",
  initialCategory = null,
  initialTopic = null,
}: PostListViewProps) {
  const { locale, t } = useLanguage();
  const isEn = locale === "en";
  const layout = useSyncExternalStore(
    subscribeLayout,
    getLayoutSnapshot,
    getServerLayoutSnapshot
  );

  const [categories, setCategories] = useState<Category[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isLoadingMeta, setIsLoadingMeta] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    initialCategory
  );
  const [selectedTopic, setSelectedTopic] = useState<string | null>(
    initialTopic
  );
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [page, setPage] = useState(1);

  const [postsData, setPostsData] =
    useState<PaginatedResponse<PostSummary> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Only show full-screen Chim Lac overlay on initial page load (never interrupt typing in search)
  usePageLoader(
    "blog-posts",
    (isLoading && postsData === null) || isLoadingMeta,
    isEn ? "Loading posts..." : "Đang tải bài viết..."
  );

  // Debounce search query for smooth server-side search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
      setPage(1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    async function loadMeta() {
      try {
        const [catsRes, topicsRes] = await Promise.all([
          clientApi.get("/categories") as unknown as Promise<
            ApiResponse<Category[]>
          >,
          clientApi.get("/topics", {
            params: { limit: 16 },
          }) as unknown as Promise<ApiResponse<Topic[]>>,
        ]);
        if (active && catsRes.success) {
          setCategories(catsRes.data);
        }
        if (active && topicsRes.success) {
          setTopics(topicsRes.data);
        }
      } catch {
        // Categories and topics are optional for displaying posts
      } finally {
        if (active) setIsLoadingMeta(false);
      }
    }
    loadMeta();
    return () => {
      active = false;
    };
  }, []);

  const fetchPosts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const res = (await clientApi.get("/posts", {
        params: {
          page,
          limit: PAGE_LIMIT,
          q: debouncedQuery || undefined,
          category: selectedCategory || undefined,
          topic: selectedTopic || undefined,
        },
      })) as unknown as ApiResponse<PaginatedResponse<PostSummary>>;

      if (!res.success) {
        setError(
          res.error?.message ||
            (isEn ? "Unable to load posts." : "Không thể tải danh sách bài viết.")
        );
        return;
      }

      setPostsData(res.data);
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { data?: { error?: { message?: string } } };
        message?: string;
      };
      setError(
        axiosErr.response?.data?.error?.message ||
          axiosErr.message ||
          (isEn ? "Unable to connect to the server." : "Không thể kết nối đến máy chủ.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedQuery, selectedCategory, selectedTopic, page, isEn]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  const filteredPosts = postsData?.items ?? [];

  const handleSelectCategory = (categoryKey: string | null) => {
    setSelectedCategory(categoryKey);
    setPage(1);
  };

  const handleSelectTopic = (topicKey: string | null) => {
    setSelectedTopic((prev) =>
      prev && topicKey && prev.toLowerCase() === topicKey.toLowerCase()
        ? null
        : topicKey
    );
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setDebouncedQuery("");
    setSelectedCategory(null);
    setSelectedTopic(null);
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    debouncedQuery || selectedCategory || selectedTopic
  );

  const handlePageChange = (nextPage: number) => {
    if (!postsData) return;
    if (nextPage < 1 || nextPage > postsData.total_pages || nextPage === page) {
      return;
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const totalPages = postsData?.total_pages ?? 0;
  const totalPosts = postsData?.total ?? 0;

  return (
    <div className="space-y-6">
      {/* Toolbar: Unified Search (Title / Author / Category / Topic) + Layout Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          {isLoading && postsData !== null ? (
            <Loader2 className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          ) : (
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          )}
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEn
                ? "Search by title, category, or #topic..."
                : "Tìm theo tiêu đề, danh mục hoặc #chủ đề..."
            }
            className="h-9 rounded-full bg-muted/40 pl-9 pr-8 text-sm"
            aria-label={t.blog.searchPlaceholder}
          />
          {searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full text-muted-foreground hover:text-foreground"
              aria-label={isEn ? "Clear search" : "Xóa từ khóa"}
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          {postsData && (
            <span className="text-xs text-muted-foreground">
              {filteredPosts.length} / {totalPosts} {t.blog.postsCount}
            </span>
          )}

          {/* Segmented Layout Switcher */}
          <div
            role="group"
            aria-label="Layout switcher"
            className="inline-flex items-center gap-0.5 rounded-full border border-border/70 bg-muted/50 p-1"
          >
            {LAYOUT_OPTIONS.map(({ mode, key, icon: Icon }) => {
              const active = layout === mode;
              const label = t.blog[key];
              return (
                <Button
                  key={mode}
                  type="button"
                  variant={active ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setStoredLayout(mode)}
                  aria-pressed={active}
                  title={label}
                  className={cn(
                    "h-7 rounded-full px-2.5 text-xs transition-all duration-200",
                    active
                      ? "shadow-xs"
                      : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                  )}
                >
                  <Icon className="size-3.5" />
                  <span className="hidden xs:inline sm:inline">{label}</span>
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Filter Pills (Fixed Categories) */}
      {categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Button
            type="button"
            variant={selectedCategory === null ? "default" : "outline"}
            size="sm"
            onClick={() => handleSelectCategory(null)}
            className="h-7 shrink-0 rounded-full px-3 text-xs"
          >
            {t.blog.allCategories}
          </Button>
          {categories.map((cat) => {
            const active =
              selectedCategory === cat.id || selectedCategory === cat.slug;
            return (
              <Button
                key={cat.id}
                type="button"
                variant={active ? "default" : "outline"}
                size="sm"
                onClick={() => handleSelectCategory(cat.id)}
                className="h-7 shrink-0 rounded-full px-3 text-xs"
              >
                {cat.name}
              </Button>
            );
          })}
        </div>
      )}

      {/* Open Topics Filter Strip */}
      {(topics.length > 0 || selectedTopic) && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-medium text-muted-foreground">
            <Hash className="size-3" />
            {isEn ? "Topics:" : "Chủ đề:"}
          </span>

          {selectedTopic &&
            !topics.some(
              (tp) =>
                tp.slug.toLowerCase() === selectedTopic.toLowerCase() ||
                tp.name.toLowerCase() === selectedTopic.toLowerCase()
            ) && (
              <Button
                type="button"
                variant="default"
                size="xs"
                onClick={() => handleSelectTopic(null)}
                className="h-6 rounded-full px-2.5 text-[11px]"
              >
                #{selectedTopic}
                <X className="ml-1 size-3" />
              </Button>
            )}

          {topics.map((tp) => {
            const active =
              selectedTopic?.toLowerCase() === tp.slug.toLowerCase() ||
              selectedTopic?.toLowerCase() === tp.name.toLowerCase();
            return (
              <Button
                key={tp.id}
                type="button"
                variant={active ? "default" : "secondary"}
                size="xs"
                onClick={() => handleSelectTopic(tp.slug)}
                className={cn(
                  "h-6 rounded-full px-2.5 text-[11px] font-normal",
                  !active &&
                    "border border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground"
                )}
              >
                #{tp.name}
                {tp.post_count > 0 && (
                  <span className="ml-1 opacity-65">{tp.post_count}</span>
                )}
              </Button>
            );
          })}

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={handleResetFilters}
              className="h-6 rounded-full px-2 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
              {t.blog.resetFilter}
            </Button>
          )}
        </div>
      )}

      {/* Content Area */}
      {isLoading && postsData === null ? (
        <div className="min-h-[420px]" aria-hidden="true" />
      ) : error ? (
        <Card className="flex flex-col items-center justify-center gap-4 border-destructive/30 bg-destructive/5 p-10 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertCircle className="size-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              {t.blog.loadError}
            </p>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchPosts}
            className="rounded-full"
          >
            <RefreshCw className="size-3.5" />
            {t.blog.retry}
          </Button>
        </Card>
      ) : filteredPosts.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 border-dashed p-12 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FileText className="size-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              {t.blog.emptySearch}
            </p>
            <p className="text-xs text-muted-foreground">
              {hasActiveFilters
                ? t.blog.emptySearchHint
                : t.blog.emptyPublished}
            </p>
          </div>
          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="mt-1 rounded-full"
            >
              {t.blog.resetFilter}
            </Button>
          )}
        </Card>
      ) : layout === "horizontal" ? (
        <Carousel
          opts={{ align: "start", dragFree: true }}
          className="w-full space-y-4"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {t.blog.scrollHint}
            </p>
            <div className="flex items-center gap-1.5">
              <CarouselPrevious className="static translate-y-0" />
              <CarouselNext className="static translate-y-0" />
            </div>
          </div>

          <CarouselContent className="-ml-4 py-1">
            {filteredPosts.map((post) => (
              <CarouselItem
                key={post.id}
                className="basis-[84%] pl-4 sm:basis-1/2 lg:basis-1/3"
              >
                <PostCard
                  post={post}
                  layout="horizontal"
                  categoryName={
                    post.category_id
                      ? categoryMap.get(post.category_id)
                      : undefined
                  }
                />
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      ) : layout === "list" ? (
        <div className="flex flex-col gap-4">
          {filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              layout="list"
              categoryName={
                post.category_id ? categoryMap.get(post.category_id) : undefined
              }
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredPosts.map((post) => (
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
      )}

      {/* Pagination */}
      {!isLoading && !error && totalPages > 1 && (
        <div className="pt-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    handlePageChange(page - 1);
                  }}
                  aria-disabled={page <= 1}
                  className={cn(
                    "rounded-full",
                    page <= 1 && "pointer-events-none opacity-40"
                  )}
                />
              </PaginationItem>

              {buildPageRange(page, totalPages).map((item, idx) =>
                item === "ellipsis" ? (
                  <PaginationItem key={`ellipsis-${idx}`}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={item}>
                    <PaginationLink
                      href="#"
                      isActive={item === page}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(item);
                      }}
                      className="rounded-full"
                    >
                      {item}
                    </PaginationLink>
                  </PaginationItem>
                )
              )}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    handlePageChange(page + 1);
                  }}
                  aria-disabled={page >= totalPages}
                  className={cn(
                    "rounded-full",
                    page >= totalPages && "pointer-events-none opacity-40"
                  )}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
