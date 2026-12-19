"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bookmark,
  CalendarDays,
  ExternalLink,
  EyeOff,
  FileText,
  Globe,
  Heart,
  Loader2,
  MessageCircle,
  Pencil,
  PenSquare,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import clientApi from "@/lib/clientApi";
import { TopicInput } from "@/components/blog/TopicInput";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { usePageLoader } from "@/components/providers/LoadingProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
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
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type {
  ApiResponse,
  Category,
  PaginatedResponse,
  Post,
  PostSummary,
  UpdatePostPayload,
} from "@/types";

type StatusFilter = "all" | "published" | "draft";

const PAGE_LIMIT = 10;

function formatDate(dateStr: string | null, isEn: boolean): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(isEn ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function buildPageRange(
  current: number,
  total: number
): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function MyPostsView() {
  const { locale } = useLanguage();
  const isEn = locale === "en";
  const [postsData, setPostsData] =
    useState<PaginatedResponse<PostSummary> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  usePageLoader(
    "my-posts",
    isLoading,
    isEn ? "Loading your posts..." : "Đang tải bài viết của bạn..."
  );
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Delete dialog state
  const [deletingPost, setDeletingPost] = useState<PostSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Edit dialog state
  const [editingPost, setEditingPost] = useState<PostSummary | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCoverUrl, setEditCoverUrl] = useState("");
  const [editCategoryId, setEditCategoryId] = useState<string>("");
  const [editTopics, setEditTopics] = useState<string[]>([]);
  const [editPublished, setEditPublished] = useState(false);
  const [editContent, setEditContent] = useState("");
  const [canEditContent, setCanEditContent] = useState(false);
  const [isLoadingEditContent, setIsLoadingEditContent] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = (await clientApi.get(
          "/categories"
        )) as unknown as ApiResponse<Category[]>;
        if (active && res.success) {
          setCategories(res.data);
        }
      } catch {
        // Optional
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const fetchMyPosts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = (await clientApi.get("/posts/me", {
        params: { page, limit: PAGE_LIMIT },
      })) as unknown as ApiResponse<PaginatedResponse<PostSummary>>;

      if (!res.success) {
        setError(
          res.error?.message ||
            (isEn
              ? "Could not load your posts."
              : "Không thể tải danh sách bài viết.")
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
          (isEn
            ? "Could not connect to server."
            : "Không thể kết nối đến máy chủ.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, isEn]);

  useEffect(() => {
    fetchMyPosts();
  }, [fetchMyPosts]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  const counts = useMemo(() => {
    const items = postsData?.items ?? [];
    let published = 0;
    let draft = 0;
    for (const post of items) {
      if (post.published) published++;
      else draft++;
    }
    return { all: items.length, published, draft };
  }, [postsData]);

  const filteredPosts = useMemo(() => {
    const items = postsData?.items ?? [];
    const query = searchQuery.trim().toLowerCase();

    return items.filter((post) => {
      if (statusFilter === "published" && !post.published) return false;
      if (statusFilter === "draft" && post.published) return false;
      if (query && !post.title.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [postsData, statusFilter, searchQuery]);

  const handleTogglePublish = async (post: PostSummary) => {
    setTogglingId(post.id);
    setError(null);
    try {
      const nextPublished = !post.published;
      const res = (await clientApi.patch(`/posts/${post.id}`, {
        published: nextPublished,
      })) as unknown as ApiResponse<Post>;

      if (!res.success) {
        setError(
          res.error?.message ||
            (isEn
              ? "Could not update post status."
              : "Không thể cập nhật trạng thái bài viết.")
        );
        return;
      }

      setPostsData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.id === post.id
              ? {
                  ...item,
                  published: res.data.published,
                  updated_at: res.data.updated_at,
                }
              : item
          ),
        };
      });
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { data?: { error?: { message?: string } } };
        message?: string;
      };
      setError(
        axiosErr.response?.data?.error?.message ||
          axiosErr.message ||
          (isEn
            ? "Could not update status."
            : "Không thể cập nhật trạng thái.")
      );
    } finally {
      setTogglingId(null);
    }
  };

  const openEditDialog = async (post: PostSummary) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditCoverUrl(post.cover_image_url || "");
    setEditCategoryId(post.category_id || "");
    setEditTopics(post.topics ?? []);
    setEditPublished(Boolean(post.published));
    setEditContent("");
    setCanEditContent(false);
    setEditError("");

    if (post.published) {
      setIsLoadingEditContent(true);
      try {
        const res = (await clientApi.get(
          `/posts/slug/${post.slug}`
        )) as unknown as ApiResponse<Post>;
        if (res.success) {
          setEditContent(res.data.content_markdown);
          setCanEditContent(true);
        }
      } catch {
        // Fallback to metadata-only edit
      } finally {
        setIsLoadingEditContent(false);
      }
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;
    setEditError("");

    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setEditError(
        isEn ? "Title cannot be empty." : "Tiêu đề không được để trống."
      );
      return;
    }

    const payload: UpdatePostPayload = {
      title: trimmedTitle,
      cover_image_url: editCoverUrl.trim() || undefined,
      category_id: editCategoryId || undefined,
      published: editPublished,
      topics: editTopics,
    };

    if (canEditContent && editContent.trim()) {
      payload.content_markdown = editContent.trim();
    }

    setIsSavingEdit(true);
    try {
      const res = (await clientApi.patch(
        `/posts/${editingPost.id}`,
        payload
      )) as unknown as ApiResponse<Post>;

      if (!res.success) {
        setEditError(
          res.error?.message ||
            (isEn ? "Could not save changes." : "Không thể lưu thay đổi.")
        );
        return;
      }

      setPostsData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.id === editingPost.id
              ? {
                  ...item,
                  title: res.data.title,
                  slug: res.data.slug,
                  category_id: res.data.category_id,
                  cover_image_url: res.data.cover_image_url,
                  published: res.data.published,
                  updated_at: res.data.updated_at,
                  topics: res.data.topics ?? [],
                }
              : item
          ),
        };
      });

      setEditingPost(null);
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: {
          status?: number;
          data?: { error?: { message?: string } };
        };
        message?: string;
      };
      if (axiosErr.response?.status === 409) {
        setEditError(
          isEn
            ? "A post with this title/slug already exists. Please choose another title."
            : "Tiêu đề/slug này đã tồn tại. Vui lòng chọn tiêu đề khác."
        );
      } else {
        setEditError(
          axiosErr.response?.data?.error?.message ||
            axiosErr.message ||
            (isEn ? "Could not save changes." : "Không thể lưu thay đổi.")
        );
      }
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPost) return;
    setIsDeleting(true);
    setError(null);
    try {
      await clientApi.delete(`/posts/${deletingPost.id}`);
      setPostsData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          total: Math.max(0, prev.total - 1),
          items: prev.items.filter((item) => item.id !== deletingPost.id),
        };
      });
      setDeletingPost(null);
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { data?: { error?: { message?: string } } };
        message?: string;
      };
      setError(
        axiosErr.response?.data?.error?.message ||
          axiosErr.message ||
          (isEn ? "Could not delete post." : "Không thể xóa bài viết.")
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePageChange = (nextPage: number) => {
    if (!postsData) return;
    if (nextPage < 1 || nextPage > postsData.total_pages || nextPage === page) {
      return;
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const totalPages = postsData?.total_pages ?? 0;

  return (
    <div className="space-y-6">
      {/* Toolbar: Status Filter Tabs + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label={isEn ? "Filter by status" : "Lọc theo trạng thái bài viết"}
          className="inline-flex w-fit items-center gap-0.5 rounded-full border border-border/70 bg-muted/50 p-1"
        >
          {(
            [
              { key: "all", label: isEn ? "All" : "Tất cả", count: counts.all },
              {
                key: "published",
                label: isEn ? "Published" : "Đã xuất bản",
                count: counts.published,
              },
              {
                key: "draft",
                label: isEn ? "Drafts" : "Bản nháp",
                count: counts.draft,
              },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <Button
                key={tab.key}
                type="button"
                variant={active ? "default" : "ghost"}
                size="sm"
                onClick={() => setStatusFilter(tab.key)}
                className={cn(
                  "h-7 rounded-full px-3 text-xs",
                  !active &&
                    "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "ml-1 text-[11px]",
                    active
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground/70"
                  )}
                >
                  {tab.count}
                </span>
              </Button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEn
                ? "Search your posts..."
                : "Tìm trong bài viết của bạn..."
            }
            className="h-9 rounded-full bg-muted/40 pl-9 pr-8 text-sm"
          />
          {searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full text-muted-foreground"
              aria-label={isEn ? "Clear keyword" : "Xóa từ khóa"}
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Inline Error */}
      {error && !isLoading && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="ghost"
            size="xs"
            onClick={fetchMyPosts}
            className="rounded-full text-destructive hover:text-destructive"
          >
            <RefreshCw className="size-3" />
            {isEn ? "Retry" : "Thử lại"}
          </Button>
        </div>
      )}

      {/* List Content */}
      {isLoading ? (
        <div className="min-h-[360px]" aria-hidden="true" />
      ) : filteredPosts.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 border-dashed p-12 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FileText className="size-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              {statusFilter === "draft"
                ? isEn
                  ? "No drafts yet"
                  : "Bạn chưa có bản nháp nào"
                : statusFilter === "published"
                  ? isEn
                    ? "No published posts yet"
                    : "Bạn chưa xuất bản bài viết nào"
                  : isEn
                    ? "You don't have any posts yet"
                    : "Bạn chưa có bài viết nào"}
            </p>
            <p className="text-xs text-muted-foreground">
              {isEn
                ? "Start writing a new Markdown post to share with others."
                : "Bắt đầu viết bài mới bằng Markdown để chia sẻ với mọi người."}
            </p>
          </div>
          <Button size="sm" className="mt-1 rounded-full px-4" asChild>
            <Link href="/blog/new">
              <PenSquare className="size-3.5" />
              {isEn ? "Write first post" : "Viết bài đầu tiên"}
            </Link>
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post) => {
            const isPublished = Boolean(post.published);
            const isToggling = togglingId === post.id;
            const categoryName = post.category_id
              ? categoryMap.get(post.category_id)
              : undefined;

            return (
              <Card
                key={post.id}
                className="border-border/70 bg-card/80 p-4 transition-all duration-200 hover:border-border hover:bg-accent/15"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  {/* Small Thumbnail */}
                  <div className="hidden h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted/50 sm:block">
                    {post.cover_image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.cover_image_url}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <FileText className="size-5 text-muted-foreground/35" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={isPublished ? "default" : "secondary"}
                        className={cn(
                          "gap-1.5 rounded-full px-2.5 py-0 text-[11px]",
                          isPublished
                            ? "bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
                            : "bg-amber-500/15 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            isPublished ? "bg-emerald-500" : "bg-amber-500"
                          )}
                        />
                        {isPublished
                          ? isEn
                            ? "Published"
                            : "Đã xuất bản"
                          : isEn
                            ? "Draft"
                            : "Bản nháp"}
                      </Badge>

                      {categoryName && (
                        <Badge
                          variant="outline"
                          className="rounded-full px-2 py-0 text-[11px] font-normal"
                        >
                          {categoryName}
                        </Badge>
                      )}

                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarDays className="size-3" />
                        {formatDate(post.updated_at || post.created_at, isEn)}
                      </span>
                    </div>

                    {isPublished ? (
                      <Link
                        href={`/blog/${post.slug}`}
                        className="block truncate text-base font-semibold tracking-tight text-foreground transition-colors hover:text-primary"
                      >
                        {post.title}
                      </Link>
                    ) : (
                      <h3 className="truncate text-base font-semibold tracking-tight text-foreground">
                        {post.title}
                      </h3>
                    )}

                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="size-3" />
                        {post.like_count ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="size-3" />
                        {post.comment_count ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Bookmark className="size-3" />
                        {post.save_count ?? 0}
                      </span>
                      <span className="hidden truncate font-mono text-[11px] text-muted-foreground/70 md:inline">
                        /{post.slug}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                    <Button
                      type="button"
                      variant={isPublished ? "outline" : "default"}
                      size="sm"
                      onClick={() => void handleTogglePublish(post)}
                      disabled={isToggling}
                      className="h-8 rounded-full px-3 text-xs"
                    >
                      {isToggling ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : isPublished ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Globe className="size-3.5" />
                      )}
                      <span>
                        {isPublished
                          ? isEn
                            ? "Unpublish"
                            : "Ẩn về nháp"
                          : isEn
                            ? "Publish"
                            : "Xuất bản"}
                      </span>
                    </Button>

                    {isPublished && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-full text-muted-foreground hover:text-foreground"
                        title={isEn ? "View post" : "Xem bài viết"}
                        asChild
                      >
                        <Link href={`/blog/${post.slug}`}>
                          <ExternalLink className="size-4" />
                          <span className="sr-only">
                            {isEn ? "View post" : "Xem bài viết"}
                          </span>
                        </Link>
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => void openEditDialog(post)}
                      className="rounded-full text-muted-foreground hover:text-foreground"
                      title={isEn ? "Edit" : "Chỉnh sửa"}
                    >
                      <Pencil className="size-4" />
                      <span className="sr-only">
                        {isEn ? "Edit" : "Chỉnh sửa"}
                      </span>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeletingPost(post)}
                      className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      title={isEn ? "Delete post" : "Xóa bài viết"}
                    >
                      <Trash2 className="size-4" />
                      <span className="sr-only">
                        {isEn ? "Delete post" : "Xóa bài viết"}
                      </span>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && totalPages > 1 && (
        <div className="pt-2">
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

      {/* Edit Post Dialog */}
      <Dialog
        open={Boolean(editingPost)}
        onOpenChange={(open) => {
          if (!open) setEditingPost(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {isEn ? "Edit post" : "Chỉnh sửa bài viết"}
            </DialogTitle>
            <DialogDescription>
              {isEn
                ? "Update post details or publishing status."
                : "Cập nhật thông tin hoặc trạng thái xuất bản của bài viết."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            {editError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {editError}
              </div>
            )}

            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="edit-post-title">
                  {isEn ? "Title" : "Tiêu đề"}
                </FieldLabel>
                <Input
                  id="edit-post-title"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  maxLength={255}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-post-category">
                  {isEn ? "Category" : "Danh mục"}
                </FieldLabel>
                <select
                  id="edit-post-category"
                  value={editCategoryId}
                  onChange={(e) => setEditCategoryId(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">
                    {isEn ? "Keep unchanged / None" : "Giữ nguyên / Không chọn"}
                  </option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field>
                <FieldLabel>
                  {isEn ? "Topics (up to 5)" : "Chủ đề (tối đa 5)"}
                </FieldLabel>
                <TopicInput
                  value={editTopics}
                  onChange={setEditTopics}
                  compact
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-post-cover">
                  {isEn ? "Cover image URL" : "URL ảnh bìa"}
                </FieldLabel>
                <Input
                  id="edit-post-cover"
                  type="url"
                  value={editCoverUrl.startsWith("data:") ? "" : editCoverUrl}
                  onChange={(e) => setEditCoverUrl(e.target.value)}
                  placeholder={
                    editCoverUrl.startsWith("data:")
                      ? isEn
                        ? "Using uploaded image (paste a new URL to replace)"
                        : "Đang dùng ảnh tải lên (dán URL mới nếu muốn đổi)"
                      : "https://images.unsplash.com/..."
                  }
                />
              </Field>

              {isLoadingEditContent ? (
                <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  {isEn
                    ? "Loading Markdown content..."
                    : "Đang tải nội dung Markdown..."}
                </div>
              ) : (
                canEditContent && (
                  <Field>
                    <FieldLabel htmlFor="edit-post-content">
                      {isEn ? "Markdown content" : "Nội dung Markdown"}
                    </FieldLabel>
                    <textarea
                      id="edit-post-content"
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={8}
                      className="w-full rounded-md border border-input bg-background p-3 font-mono text-xs leading-6 focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </Field>
                )
              )}

              <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">
                    {isEn ? "Publish publicly" : "Xuất bản công khai"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isEn
                      ? "Enable to display this post on /blog."
                      : "Bật để hiển thị bài viết trên trang /blog."}
                  </p>
                </div>
                <Switch
                  checked={editPublished}
                  onCheckedChange={setEditPublished}
                  aria-label={isEn ? "Publish publicly" : "Xuất bản công khai"}
                />
              </div>
            </FieldGroup>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingPost(null)}
                disabled={isSavingEdit}
                className="rounded-full"
              >
                {isEn ? "Cancel" : "Hủy"}
              </Button>
              <Button
                type="submit"
                disabled={isSavingEdit}
                className="rounded-full"
              >
                {isSavingEdit ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    {isEn ? "Saving..." : "Đang lưu..."}
                  </>
                ) : isEn ? (
                  "Save changes"
                ) : (
                  "Lưu thay đổi"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingPost)}
        onOpenChange={(open) => {
          if (!open) setDeletingPost(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isEn ? "Delete post?" : "Xóa bài viết?"}
            </DialogTitle>
            <DialogDescription>
              {isEn ? (
                <>
                  Are you sure you want to delete{" "}
                  <span className="font-medium text-foreground">
                    &ldquo;{deletingPost?.title}&rdquo;
                  </span>
                  ? This action cannot be undone.
                </>
              ) : (
                <>
                  Bạn có chắc muốn xóa{" "}
                  <span className="font-medium text-foreground">
                    &ldquo;{deletingPost?.title}&rdquo;
                  </span>
                  ? Hành động này không thể hoàn tác.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingPost(null)}
              disabled={isDeleting}
              className="rounded-full"
            >
              {isEn ? "Cancel" : "Hủy"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={isDeleting}
              className="rounded-full"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  {isEn ? "Deleting..." : "Đang xóa..."}
                </>
              ) : isEn ? (
                "Delete permanently"
              ) : (
                "Xóa vĩnh viễn"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
