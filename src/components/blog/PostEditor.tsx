"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bold,
  Check,
  ChevronDown,
  Code,
  Columns2,
  Eye,
  FileCode2,
  FileUp,
  Heading2,
  Heading3,
  Image as ImageIcon,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  PenLine,
  Quote,
  RotateCcw,
  Send,
  Sparkles,
  Strikethrough,
  Tag,
  Upload,
  X,
} from "lucide-react";

import clientApi from "@/lib/clientApi";
import { compressImageToDataUrl } from "@/lib/image-utils";
import { MarkdownRenderer } from "@/components/blog/MarkdownRenderer";
import { TopicInput } from "@/components/blog/TopicInput";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { ApiResponse, Category, CreatePostPayload, Post } from "@/types";

type EditorMode = "write" | "split" | "preview";
type CoverTab = "upload" | "url";

interface AttachedImage {
  id: string;
  name: string;
  dataUrl: string;
  sizeKb: number;
}

interface DraftData {
  title: string;
  content: string;
  coverImageUrl: string;
  categoryId: string | null;
  topics?: string[];
  attachedImages?: AttachedImage[];
}

function buildFullMarkdown(
  content: string,
  attachedImages: AttachedImage[]
): string {
  if (attachedImages.length === 0) return content;
  const used = attachedImages.filter((img) =>
    content.includes(`[${img.id}]`)
  );
  if (used.length === 0) return content;
  const refs = used.map((img) => `[${img.id}]: ${img.dataUrl}`).join("\n");
  return `${content.trimEnd()}\n\n${refs}`;
}

const DRAFT_STORAGE_KEY = "niis_draft_new_post";
const DRAFT_EVENT = "niis-draft-change";

function subscribeDraft(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(DRAFT_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(DRAFT_EVENT, cb);
  };
}

function getRawDraftSnapshot(): string | null {
  try {
    return window.localStorage.getItem(DRAFT_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerDraftSnapshot(): string | null {
  return null;
}

function saveDraftToStorage(draft: DraftData) {
  try {
    if (
      !draft.title.trim() &&
      !draft.content.trim() &&
      !draft.coverImageUrl.trim()
    ) {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    }
  } catch {
    // Ignore storage quota errors (e.g. large base64 cover)
  }
}

function clearDraftFromStorage() {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    window.dispatchEvent(new Event(DRAFT_EVENT));
  } catch {
    // Ignore storage errors
  }
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

const TOOLBAR_ITEMS = [
  {
    vi: "Tiêu đề 2",
    en: "Heading 2",
    icon: Heading2,
    before: "## ",
    after: "",
    viPlaceholder: "Tiêu đề mục",
    enPlaceholder: "Section heading",
    newLinePrefix: true,
  },
  {
    vi: "Tiêu đề 3",
    en: "Heading 3",
    icon: Heading3,
    before: "### ",
    after: "",
    viPlaceholder: "Tiêu đề phụ",
    enPlaceholder: "Subheading",
    newLinePrefix: true,
  },
  {
    vi: "In đậm (Ctrl+B)",
    en: "Bold (Ctrl+B)",
    icon: Bold,
    before: "**",
    after: "**",
    viPlaceholder: "chữ đậm",
    enPlaceholder: "bold text",
    newLinePrefix: false,
  },
  {
    vi: "In nghiêng (Ctrl+I)",
    en: "Italic (Ctrl+I)",
    icon: Italic,
    before: "*",
    after: "*",
    viPlaceholder: "chữ nghiêng",
    enPlaceholder: "italic text",
    newLinePrefix: false,
  },
  {
    vi: "Gạch ngang",
    en: "Strikethrough",
    icon: Strikethrough,
    before: "~~",
    after: "~~",
    viPlaceholder: "gạch ngang",
    enPlaceholder: "strikethrough",
    newLinePrefix: false,
  },
  {
    vi: "Code nội tuyến",
    en: "Inline code",
    icon: Code,
    before: "`",
    after: "`",
    viPlaceholder: "code",
    enPlaceholder: "code",
    newLinePrefix: false,
  },
  {
    vi: "Khối code",
    en: "Code block",
    icon: FileCode2,
    before: "```ts\n",
    after: "\n```",
    viPlaceholder: "// code...",
    enPlaceholder: "// code...",
    newLinePrefix: true,
  },
  {
    vi: "Trích dẫn",
    en: "Blockquote",
    icon: Quote,
    before: "> ",
    after: "",
    viPlaceholder: "Trích dẫn",
    enPlaceholder: "Quote",
    newLinePrefix: true,
  },
  {
    vi: "Danh sách",
    en: "Bullet list",
    icon: List,
    before: "- ",
    after: "",
    viPlaceholder: "Mục danh sách",
    enPlaceholder: "List item",
    newLinePrefix: true,
  },
  {
    vi: "Danh sách đánh số",
    en: "Numbered list",
    icon: ListOrdered,
    before: "1. ",
    after: "",
    viPlaceholder: "Mục đầu tiên",
    enPlaceholder: "First item",
    newLinePrefix: true,
  },
  {
    vi: "Liên kết",
    en: "Link",
    icon: Link2,
    before: "[",
    after: "](https://)",
    viPlaceholder: "văn bản liên kết",
    enPlaceholder: "link text",
    newLinePrefix: false,
  },
  {
    vi: "Đường kẻ ngang",
    en: "Horizontal rule",
    icon: Minus,
    before: "\n---\n",
    after: "",
    viPlaceholder: "",
    enPlaceholder: "",
    newLinePrefix: true,
  },
] as const;

const STARTER_TEMPLATES = {
  vi: [
    {
      label: "Hướng dẫn kỹ thuật",
      title: "Hướng dẫn từng bước...",
      content: `## Giới thiệu\n\nTóm tắt ngắn gọn vấn đề bạn đang giải quyết và lý do bài viết này hữu ích.\n\n## Chuẩn bị\n\n- Yêu cầu 1\n- Yêu cầu 2\n\n## Các bước thực hiện\n\n### Bước 1: Thiết lập\n\n\`\`\`bash\n# Lệnh khởi tạo\n\`\`\`\n\n### Bước 2: Triển khai\n\nMô tả chi tiết cách thực hiện.\n\n## Kết luận\n\nTổng kết những điểm chính và gợi ý mở rộng.\n`,
    },
    {
      label: "Ghi chép nhanh",
      title: "Ghi chép: ...",
      content: `## Bối cảnh\n\nHôm nay mình gặp vấn đề này và đây là cách xử lý gọn nhất.\n\n## Giải pháp\n\n\`\`\`ts\n// Đoạn code mẫu\n\`\`\`\n\n> **Lưu ý:** Điểm cần nhớ khi áp dụng.\n`,
    },
    {
      label: "Chia sẻ / Review",
      title: "Trải nghiệm thực tế với...",
      content: `## Ấn tượng đầu tiên\n\nChia sẻ cảm nhận tổng quan.\n\n## Điểm thích\n\n- Điểm mạnh 1\n- Điểm mạnh 2\n\n## Điểm chưa ưng\n\n- Hạn chế 1\n\n## Tổng kết\n\nCó đáng dùng hay không và phù hợp với ai?\n`,
    },
  ],
  en: [
    {
      label: "Technical Guide",
      title: "Step-by-step guide to...",
      content: `## Introduction\n\nBriefly summarize the problem you're solving and why this guide helps.\n\n## Prerequisites\n\n- Requirement 1\n- Requirement 2\n\n## Steps\n\n### Step 1: Setup\n\n\`\`\`bash\n# Init command\n\`\`\`\n\n### Step 2: Implementation\n\nExplain the implementation details.\n\n## Conclusion\n\nKey takeaways and next steps.\n`,
    },
    {
      label: "Quick Note",
      title: "Note: ...",
      content: `## Context\n\nRan into this issue today and here is the cleanest fix.\n\n## Solution\n\n\`\`\`ts\n// Example snippet\n\`\`\`\n\n> **Note:** Key detail to keep in mind.\n`,
    },
    {
      label: "Share / Review",
      title: "Hands-on review of...",
      content: `## First Impressions\n\nShare your overall thoughts.\n\n## What I Like\n\n- Pro 1\n- Pro 2\n\n## Trade-offs\n\n- Con 1\n\n## Verdict\n\nIs it worth using and who is it best for?\n`,
    },
  ],
} as const;

export function PostEditor() {
  const router = useRouter();
  const { locale } = useLanguage();
  const isEn = locale === "en";
  const templates = STARTER_TEMPLATES[locale];
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const inlineImageInputRef = useRef<HTMLInputElement | null>(null);
  const mdFileInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<EditorMode>("write");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const [coverTab, setCoverTab] = useState<CoverTab>("upload");
  const [showCoverPanel, setShowCoverPanel] = useState(false);
  const [isProcessingCover, setIsProcessingCover] = useState(false);
  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const [isDraggingEditor, setIsDraggingEditor] = useState(false);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [topics, setTopics] = useState<string[]>([]);
  const [attachedImages, setAttachedImages] = useState<AttachedImage[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draftDismissed, setDraftDismissed] = useState(false);
  const [submitAction, setSubmitAction] = useState<"draft" | "publish" | null>(
    null
  );
  const [isSubmitting, startSubmit] = useTransition();

  const rawSavedDraft = useSyncExternalStore(
    subscribeDraft,
    getRawDraftSnapshot,
    getServerDraftSnapshot
  );

  const savedDraft = useMemo<DraftData | null>(() => {
    if (!rawSavedDraft) return null;
    try {
      const parsed = JSON.parse(rawSavedDraft) as DraftData;
      if (parsed.title?.trim() || parsed.content?.trim()) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }, [rawSavedDraft]);

  const hasRestorableDraft =
    Boolean(savedDraft) &&
    !draftDismissed &&
    !title.trim() &&
    !content.trim();

  // Fetch categories for dropdown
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
        // Categories are optional
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  // Debounced auto-save draft when user has typed
  useEffect(() => {
    if (
      !title &&
      !content &&
      !coverImageUrl &&
      topics.length === 0 &&
      attachedImages.length === 0
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      saveDraftToStorage({
        title,
        content,
        coverImageUrl,
        categoryId,
        topics,
        attachedImages,
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [title, content, coverImageUrl, categoryId, topics, attachedImages]);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId]
  );

  const words = useMemo(() => countWords(content), [content]);
  const readMinutes = Math.max(1, Math.ceil(words / 200));

  const handleRestoreDraft = () => {
    if (!savedDraft) return;
    setTitle(savedDraft.title || "");
    setContent(savedDraft.content || "");
    setCoverImageUrl(savedDraft.coverImageUrl || "");
    setCategoryId(savedDraft.categoryId ?? null);
    setTopics(savedDraft.topics ?? []);
    setAttachedImages(savedDraft.attachedImages ?? []);
    setDraftDismissed(true);
  };

  const applyMarkdown = useCallback(
    (
      before: string,
      after = "",
      placeholder = "",
      newLinePrefix = false
    ) => {
      const textarea = textareaRef.current;
      if (!textarea) {
        setContent((prev) => `${prev}${before}${placeholder}${after}`);
        return;
      }

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const prevScrollTop = textarea.scrollTop;
      const selected = content.slice(start, end);
      const inner = selected || placeholder;

      const needsLeadingNewline =
        newLinePrefix && start > 0 && content[start - 1] !== "\n";
      const prefix = needsLeadingNewline ? `\n${before}` : before;

      const nextValue =
        content.slice(0, start) + prefix + inner + after + content.slice(end);
      setContent(nextValue);

      requestAnimationFrame(() => {
        textarea.focus({ preventScroll: true });
        const selectionStart = start + prefix.length;
        const selectionEnd = selectionStart + inner.length;
        textarea.setSelectionRange(selectionStart, selectionEnd);
        textarea.scrollTop = prevScrollTop;
      });
    },
    [content]
  );

  const handleCoverFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setIsProcessingCover(true);
    try {
      const { dataUrl } = await compressImageToDataUrl(file, 1280, 0.8);
      setCoverImageUrl(dataUrl);
      setShowCoverPanel(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not process cover image."
            : "Không thể xử lý ảnh bìa."
      );
    } finally {
      setIsProcessingCover(false);
    }
  };

  const handleInsertInlineImage = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setError("");
      try {
        const { dataUrl, sizeKb } = await compressImageToDataUrl(
          file,
          1000,
          0.78
        );
        const altName = file.name.replace(/\.[^.]+$/, "") || "image";
        const nextIndex = attachedImages.length + 1;
        let id = `img-${nextIndex}`;
        const existingIds = new Set(attachedImages.map((img) => img.id));
        let counter = nextIndex;
        while (existingIds.has(id)) {
          counter++;
          id = `img-${counter}`;
        }

        setAttachedImages((prev) => [
          ...prev,
          { id, name: altName, dataUrl, sizeKb },
        ]);
        applyMarkdown(`![${altName}][${id}]\n`, "", "", true);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : isEn
              ? "Could not insert image."
              : "Không thể chèn ảnh vào bài."
        );
      }
    },
    [applyMarkdown, attachedImages, isEn]
  );

  const previewMarkdown = useMemo(
    () => buildFullMarkdown(content, attachedImages),
    [content, attachedImages]
  );

  const handleImportMarkdownFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    try {
      const rawText = await file.text();
      let nextContent = rawText;

      if (!title.trim()) {
        const h1Match = rawText.match(/^#\s+(.+)$/m);
        if (h1Match) {
          setTitle(h1Match[1].trim().slice(0, 255));
          nextContent = rawText.replace(/^#\s+.+\r?\n?/, "").trimStart();
        } else {
          const fallbackTitle = file.name.replace(/\.(md|markdown|txt)$/i, "");
          if (fallbackTitle) {
            setTitle(fallbackTitle.slice(0, 255));
          }
        }
      }

      setContent(nextContent);
      setDraftDismissed(true);
    } catch {
      setError(
        isEn
          ? "Could not read this Markdown file."
          : "Không thể đọc tệp Markdown này."
      );
    }
  };

  const handleEditorPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleInsertInlineImage(file);
          return;
        }
      }
    }
  };

  const handleEditorDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingEditor(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (file.type.startsWith("image/")) {
      void handleInsertInlineImage(file);
    } else if (/\.(md|markdown|txt)$/i.test(file.name)) {
      void handleImportMarkdownFile(file);
    }
  };

  const handleSubmit = useCallback(
    (publishImmediately: boolean) => {
      setError("");
      setNotice("");
      const trimmedTitle = title.trim();
      const trimmedContent = content.trim();
      const trimmedCover = coverImageUrl.trim();

      if (!trimmedTitle) {
        setError(
          isEn ? "Please enter a post title." : "Vui lòng nhập tiêu đề bài viết."
        );
        return;
      }
      if (trimmedTitle.length > 255) {
        setError(
          isEn
            ? "Title must not exceed 255 characters."
            : "Tiêu đề không được vượt quá 255 ký tự."
        );
        return;
      }
      if (!trimmedContent) {
        setError(
          isEn
            ? "Please enter post content."
            : "Vui lòng nhập nội dung bài viết."
        );
        return;
      }

      const finalMarkdown = buildFullMarkdown(trimmedContent, attachedImages);
      const payload: CreatePostPayload = {
        title: trimmedTitle,
        content_markdown: finalMarkdown,
        cover_image_url: trimmedCover || null,
        category_id: categoryId,
        topics,
      };

      setSubmitAction(publishImmediately ? "publish" : "draft");
      startSubmit(async () => {
        try {
          const createRes = (await clientApi.post(
            "/posts",
            payload
          )) as unknown as ApiResponse<Post>;

          if (!createRes.success) {
            if (createRes.error?.code === "CONFLICT") {
              setError(
                isEn
                  ? "A post with this title/slug already exists. Please choose another title."
                  : "Đã tồn tại bài viết có tiêu đề/slug này. Vui lòng đổi tiêu đề khác."
              );
            } else if (createRes.error?.code === "UNAUTHORIZED") {
              setError(
                isEn
                  ? "Session expired. Please sign in again."
                  : "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
              );
            } else {
              setError(
                createRes.error?.message ||
                  (isEn ? "Could not create post." : "Không thể tạo bài viết.")
              );
            }
            return;
          }

          if (publishImmediately) {
            const publishRes = (await clientApi.patch(
              `/posts/${createRes.data.id}`,
              { published: true }
            )) as unknown as ApiResponse<Post>;

            if (!publishRes.success) {
              setError(
                publishRes.error?.message ||
                  (isEn
                    ? "Post saved as draft, but could not be published."
                    : "Bài viết đã được lưu dạng nháp nhưng chưa thể xuất bản.")
              );
              return;
            }

            clearDraftFromStorage();
            router.push(`/blog/${publishRes.data.slug}`);
            router.refresh();
            return;
          }

          clearDraftFromStorage();
          setTitle("");
          setContent("");
          setCoverImageUrl("");
          setCategoryId(null);
          setTopics([]);
          setAttachedImages([]);
          setNotice(
            isEn
              ? `Saved draft "${createRes.data.title}".`
              : `Đã lưu bản nháp "${createRes.data.title}" trên hệ thống.`
          );
        } catch (err: unknown) {
          const axiosErr = err as {
            response?: {
              status?: number;
              data?: { error?: { code?: string; message?: string } };
            };
            message?: string;
          };
          const status = axiosErr.response?.status;
          const apiErr = axiosErr.response?.data?.error;

          if (status === 409 || apiErr?.code === "CONFLICT") {
            setError(
              isEn
                ? "A post with this title/slug already exists. Please choose another title."
                : "Đã tồn tại bài viết có tiêu đề/slug này. Vui lòng đổi tiêu đề khác."
            );
          } else if (status === 401 || apiErr?.code === "UNAUTHORIZED") {
            setError(
              isEn
                ? "Session expired. Please sign in again."
                : "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
            );
          } else if (status === 413) {
            setError(
              isEn
                ? "Post or image size is too large. Try a smaller image or paste an image URL."
                : "Dung lượng bài viết hoặc ảnh quá lớn. Hãy thử dùng ảnh nhẹ hơn hoặc dán URL ảnh."
            );
          } else {
            setError(
              apiErr?.message ||
                axiosErr.message ||
                (isEn
                  ? "Could not connect to server."
                  : "Không thể kết nối đến máy chủ.")
            );
          }
        } finally {
          setSubmitAction(null);
        }
      });
    },
    [title, content, coverImageUrl, categoryId, topics, attachedImages, router, isEn]
  );

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === "Tab") {
      e.preventDefault();
      applyMarkdown("  ", "", "");
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      applyMarkdown("**", "**", isEn ? "bold" : "in đậm");
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") {
      e.preventDefault();
      applyMarkdown("*", "*", isEn ? "italic" : "in nghiêng");
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit(true);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Hidden File Inputs */}
      <input
        ref={coverFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleCoverFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={inlineImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleInsertInlineImage(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={mdFileInputRef}
        type="file"
        accept=".md,.markdown,.txt,text/markdown,text/plain"
        className="hidden"
        onChange={(e) => {
          void handleImportMarkdownFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* Minimal Sticky Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="container mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="group rounded-full px-3 text-muted-foreground hover:text-foreground"
              asChild
            >
              <Link href="/blog">
                <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span className="hidden sm:inline">
                  {isEn ? "Articles" : "Bài viết"}
                </span>
              </Link>
            </Button>

            <span className="hidden text-xs text-muted-foreground/80 md:inline">
              {words > 0
                ? `${words} ${isEn ? "words" : "từ"} · ~${readMinutes} ${isEn ? "min read" : "phút đọc"}`
                : isEn
                  ? "New draft"
                  : "Bản mới"}
            </span>
          </div>

          {/* Segmented Mode Switcher */}
          <div
            role="group"
            aria-label={isEn ? "Editor mode" : "Chế độ soạn thảo"}
            className="inline-flex items-center gap-0.5 rounded-full border border-border/70 bg-muted/50 p-1"
          >
            <Button
              type="button"
              variant={mode === "write" ? "default" : "ghost"}
              size="sm"
              onClick={() => setMode("write")}
              className={cn(
                "h-7 rounded-full px-2.5 text-xs",
                mode !== "write" &&
                  "text-muted-foreground hover:bg-background/60 hover:text-foreground"
              )}
            >
              <PenLine className="size-3.5" />
              <span>{isEn ? "Write" : "Viết"}</span>
            </Button>
            <Button
              type="button"
              variant={mode === "split" ? "default" : "ghost"}
              size="sm"
              onClick={() => setMode("split")}
              className={cn(
                "hidden h-7 rounded-full px-2.5 text-xs lg:inline-flex",
                mode !== "split" &&
                  "text-muted-foreground hover:bg-background/60 hover:text-foreground"
              )}
            >
              <Columns2 className="size-3.5" />
              <span>{isEn ? "Split" : "Chia đôi"}</span>
            </Button>
            <Button
              type="button"
              variant={mode === "preview" ? "default" : "ghost"}
              size="sm"
              onClick={() => setMode("preview")}
              className={cn(
                "h-7 rounded-full px-2.5 text-xs",
                mode !== "preview" &&
                  "text-muted-foreground hover:bg-background/60 hover:text-foreground"
              )}
            >
              <Eye className="size-3.5" />
              <span>{isEn ? "Preview" : "Xem trước"}</span>
            </Button>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleSubmit(false)}
              disabled={isSubmitting}
              className="hidden rounded-full px-3.5 sm:inline-flex"
            >
              {isSubmitting && submitAction === "draft" ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{isEn ? "Saving..." : "Đang lưu..."}</span>
                </>
              ) : (
                <span>{isEn ? "Save draft" : "Lưu nháp"}</span>
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => handleSubmit(true)}
              disabled={isSubmitting}
              className="rounded-full px-4"
            >
              {isSubmitting && submitAction === "publish" ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{isEn ? "Publishing..." : "Đang xuất bản..."}</span>
                </>
              ) : (
                <>
                  <Send className="size-3.5" />
                  <span>{isEn ? "Publish" : "Xuất bản"}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Editor Workspace */}
      <main
        className={cn(
          "container mx-auto flex-1 px-4 py-8 transition-all",
          mode === "split" ? "max-w-6xl" : "max-w-3xl"
        )}
      >
        {/* Restore Draft Banner */}
        {hasRestorableDraft && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-2.5 text-xs">
            <span className="text-muted-foreground">
              {isEn
                ? "You have an autosaved draft from earlier."
                : "Bạn có một bản nháp chưa đăng được lưu tự động trước đó."}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleRestoreDraft}
                className="rounded-full"
              >
                <RotateCcw className="size-3" />
                {isEn ? "Restore" : "Khôi phục"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => {
                  clearDraftFromStorage();
                  setDraftDismissed(true);
                }}
                className="rounded-full text-muted-foreground"
              >
                {isEn ? "Dismiss" : "Bỏ qua"}
              </Button>
            </div>
          </div>
        )}

        {/* Success Notice Banner */}
        {notice && (
          <div
            role="status"
            className="mb-6 flex flex-wrap items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400"
          >
            <Check className="size-4 shrink-0" />
            <span className="flex-1">{notice}</span>
            <Button
              variant="outline"
              size="xs"
              className="rounded-full"
              asChild
            >
              <Link href="/blog/me">
                {isEn ? "View my posts" : "Xem bài viết của tôi"}
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setNotice("")}
              aria-label={isEn ? "Close notice" : "Đóng thông báo"}
            >
              <X className="size-3.5" />
            </Button>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setError("")}
              className="text-destructive/80 hover:text-destructive"
              aria-label={isEn ? "Close error" : "Đóng thông báo lỗi"}
            >
              <X className="size-3.5" />
            </Button>
          </div>
        )}

        {/* Cover Image Preview */}
        {coverImageUrl.trim() && (
          <div className="group relative mb-6 overflow-hidden rounded-2xl border border-border/70 bg-muted/40">
            {failedCoverUrl === coverImageUrl.trim() ? (
              <div className="flex aspect-[21/9] w-full flex-col items-center justify-center gap-2 px-6 text-center">
                <AlertCircle className="size-5 text-destructive/80" />
                <p className="text-sm font-medium text-foreground">
                  {isEn
                    ? "Could not load image from this URL"
                    : "Không tải được ảnh từ đường dẫn này"}
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                  {isEn ? (
                    <>
                      Please paste a direct image URL (right-click image →{" "}
                      <span className="font-medium text-foreground">
                        Copy image address
                      </span>
                      , e.g. <code className="font-mono">images.unsplash.com/...</code>
                      ) instead of a webpage link.
                    </>
                  ) : (
                    <>
                      Hãy dán link ảnh trực tiếp (chuột phải vào ảnh →{" "}
                      <span className="font-medium text-foreground">
                        Sao chép địa chỉ hình ảnh
                      </span>
                      , ví dụ <code className="font-mono">images.unsplash.com/...</code>
                      ) thay vì link trang web.
                    </>
                  )}
                </p>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverImageUrl.trim()}
                alt={title || (isEn ? "Post cover image" : "Ảnh bìa bài viết")}
                onError={() => setFailedCoverUrl(coverImageUrl.trim())}
                className="aspect-[21/9] w-full object-cover"
              />
            )}
            {mode !== "preview" && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-95 transition-opacity group-hover:opacity-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => setShowCoverPanel((prev) => !prev)}
                  className="rounded-full shadow-sm backdrop-blur-sm"
                >
                  {isEn ? "Change" : "Đổi ảnh"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    setCoverImageUrl("");
                    setShowCoverPanel(false);
                  }}
                  className="rounded-full shadow-sm backdrop-blur-sm"
                >
                  <X className="size-3" />
                  {isEn ? "Remove" : "Xóa"}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Metadata Controls (Hidden in pure preview) */}
        {mode !== "preview" && (
          <div className="mb-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Tag className="size-3.5" />
                    <span>
                      {selectedCategory
                        ? selectedCategory.name
                        : isEn
                          ? "Select category"
                          : "Chọn danh mục"}
                    </span>
                    <ChevronDown className="size-3 opacity-60" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52">
                  <DropdownMenuItem
                    onClick={() => setCategoryId(null)}
                    className="cursor-pointer justify-between"
                  >
                    <span>
                      {isEn ? "No category" : "Không chọn danh mục"}
                    </span>
                    {categoryId === null && <Check className="size-3.5" />}
                  </DropdownMenuItem>
                  {categories.length > 0 && <DropdownMenuSeparator />}
                  {categories.map((cat) => (
                    <DropdownMenuItem
                      key={cat.id}
                      onClick={() => setCategoryId(cat.id)}
                      className="cursor-pointer justify-between"
                    >
                      <span className="truncate">{cat.name}</span>
                      {categoryId === cat.id && <Check className="size-3.5" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                type="button"
                variant={
                  showCoverPanel || coverImageUrl ? "secondary" : "outline"
                }
                size="sm"
                onClick={() => setShowCoverPanel((prev) => !prev)}
                className="h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
              >
                <ImagePlus className="size-3.5" />
                <span>
                  {coverImageUrl
                    ? isEn
                      ? "Change cover"
                      : "Đổi ảnh bìa"
                    : isEn
                      ? "Add cover"
                      : "Thêm ảnh bìa"}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => mdFileInputRef.current?.click()}
                disabled={isSubmitting}
                className="h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
                title={
                  isEn
                    ? "Import content from a local .md file"
                    : "Nhập nội dung từ file .md trên máy"
                }
              >
                <FileUp className="size-3.5" />
                <span>{isEn ? "Import .md" : "Nhập file .md"}</span>
              </Button>

              <span className="ml-auto text-xs text-muted-foreground/70">
                {title.length}/255
              </span>
            </div>

            {/* Cover Image Panel: Upload OR Paste URL */}
            {showCoverPanel && (
              <div className="space-y-3 rounded-2xl border border-border/70 bg-card/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-0.5 rounded-full border border-border/70 bg-muted/50 p-0.5">
                    <Button
                      type="button"
                      variant={coverTab === "upload" ? "default" : "ghost"}
                      size="xs"
                      onClick={() => setCoverTab("upload")}
                      className={cn(
                        "rounded-full px-3",
                        coverTab !== "upload" && "text-muted-foreground"
                      )}
                    >
                      <Upload className="size-3" />
                      {isEn ? "Upload image" : "Tải ảnh từ máy"}
                    </Button>
                    <Button
                      type="button"
                      variant={coverTab === "url" ? "default" : "ghost"}
                      size="xs"
                      onClick={() => setCoverTab("url")}
                      className={cn(
                        "rounded-full px-3",
                        coverTab !== "url" && "text-muted-foreground"
                      )}
                    >
                      <Link2 className="size-3" />
                      {isEn ? "Paste URL" : "Dán liên kết"}
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setShowCoverPanel(false)}
                    className="rounded-full text-muted-foreground"
                    aria-label={isEn ? "Close cover panel" : "Đóng bảng ảnh bìa"}
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>

                {coverTab === "upload" ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => coverFileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        coverFileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingCover(true);
                    }}
                    onDragLeave={() => setIsDraggingCover(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingCover(false);
                      void handleCoverFile(e.dataTransfer.files?.[0]);
                    }}
                    className={cn(
                      "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-7 text-center transition-colors",
                      isDraggingCover
                        ? "border-primary bg-primary/5"
                        : "border-border/80 bg-muted/25 hover:border-muted-foreground/60 hover:bg-muted/40"
                    )}
                  >
                    {isProcessingCover ? (
                      <>
                        <Loader2 className="size-5 animate-spin text-muted-foreground" />
                        <p className="text-xs text-muted-foreground">
                          {isEn
                            ? "Optimizing cover image..."
                            : "Đang tối ưu ảnh bìa..."}
                        </p>
                      </>
                    ) : (
                      <>
                        <Upload className="size-5 text-muted-foreground" />
                        <p className="text-xs font-medium text-foreground">
                          {isEn
                            ? "Click to pick an image or drag and drop here"
                            : "Nhấn để chọn ảnh hoặc kéo thả vào đây"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {isEn
                            ? "PNG, JPG, WebP (auto-compressed up to 1280px)"
                            : "PNG, JPG, WebP (tự động nén gọn nhẹ tối đa 1280px)"}
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Input
                      type="url"
                      value={
                        coverImageUrl.startsWith("data:") ? "" : coverImageUrl
                      }
                      onChange={(e) => setCoverImageUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="h-9 rounded-lg bg-muted/30 text-sm"
                      disabled={isSubmitting}
                    />
                    {coverImageUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setCoverImageUrl("")}
                        aria-label={
                          isEn ? "Clear cover URL" : "Xóa URL ảnh bìa"
                        }
                      >
                        <X className="size-4" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Title Input / Preview Header */}
        {mode === "preview" ? (
          <header className="mb-8 space-y-3 border-b border-border/60 pb-6">
            {selectedCategory && (
              <Badge
                variant="secondary"
                className="rounded-full px-3 py-0.5 text-xs"
              >
                {selectedCategory.name}
              </Badge>
            )}
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {title.trim() || (
                <span className="text-muted-foreground/50">
                  {locale === "en" ? "Untitled post" : "Chưa có tiêu đề"}
                </span>
              )}
            </h1>
            <p className="text-xs text-muted-foreground">
              {words} {locale === "en" ? "words" : "từ"} · ~{readMinutes}{" "}
              {locale === "en" ? "min read" : "phút đọc"}
            </p>
            {topics.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {topics.map((topic) => (
                  <Badge
                    key={topic}
                    variant="outline"
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-normal text-muted-foreground"
                  >
                    #{topic}
                  </Badge>
                ))}
              </div>
            )}
          </header>
        ) : (
          <div className="mb-4 space-y-3">
            <input
              type="text"
              value={title}
              maxLength={255}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError("");
              }}
              placeholder={
                locale === "en" ? "Post title..." : "Tiêu đề bài viết..."
              }
              disabled={isSubmitting}
              className="w-full border-0 bg-transparent py-2 text-3xl font-bold tracking-tight text-foreground placeholder:text-muted-foreground/40 focus:outline-none sm:text-4xl"
            />
            <TopicInput value={topics} onChange={setTopics} />
          </div>
        )}

        {/* Quick Starter Templates when empty */}
        {mode !== "preview" && !content.trim() && (
          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 pr-1 text-xs text-muted-foreground">
              <Sparkles className="size-3" />
              {locale === "en" ? "Quick templates:" : "Mẫu nhanh:"}
            </span>
            {templates.map((tpl) => (
              <Button
                key={tpl.label}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  if (!title.trim()) setTitle(tpl.title);
                  setContent(tpl.content);
                }}
                className="rounded-full text-muted-foreground hover:text-foreground"
              >
                {tpl.label}
              </Button>
            ))}
          </div>
        )}

        {/* Markdown Formatting Toolbar */}
        {mode !== "preview" && (
          <div className="mb-4 flex items-center gap-0.5 overflow-x-auto rounded-xl border border-border/70 bg-muted/35 p-1">
            {TOOLBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const label = isEn ? item.en : item.vi;
              const placeholder = isEn ? item.enPlaceholder : item.viPlaceholder;
              return (
                <Button
                  key={item.en}
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() =>
                    applyMarkdown(
                      item.before,
                      item.after,
                      placeholder,
                      item.newLinePrefix
                    )
                  }
                  title={label}
                  aria-label={label}
                  disabled={isSubmitting}
                  className="size-7 shrink-0 rounded-lg text-muted-foreground hover:bg-background/80 hover:text-foreground"
                >
                  <Icon className="size-3.5" />
                </Button>
              );
            })}

            <div className="mx-1 h-4 w-px shrink-0 bg-border/70" />

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => inlineImageInputRef.current?.click()}
              title={isEn ? "Insert image" : "Tải ảnh chèn vào bài"}
              aria-label={isEn ? "Insert image" : "Tải ảnh chèn vào bài"}
              disabled={isSubmitting}
              className="size-7 shrink-0 rounded-lg text-muted-foreground hover:bg-background/80 hover:text-foreground"
            >
              <ImageIcon className="size-3.5" />
            </Button>
          </div>
        )}

        {/* Editor / Split / Preview Body */}
        {mode === "preview" ? (
          <article className="min-h-[55vh] py-2">
            {content.trim() ? (
              <MarkdownRenderer content={previewMarkdown} />
            ) : (
              <p className="text-sm italic text-muted-foreground/70">
                {isEn
                  ? "Nothing to preview yet. Switch to Write mode to start writing in Markdown."
                  : "Chưa có nội dung để xem trước. Chuyển sang chế độ Viết để bắt đầu soạn thảo bằng Markdown."}
              </p>
            )}
          </article>
        ) : mode === "split" ? (
          <div className="grid min-h-[60vh] grid-cols-1 gap-6 lg:grid-cols-2">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingEditor(true);
              }}
              onDragLeave={() => setIsDraggingEditor(false)}
              onDrop={handleEditorDrop}
              className={cn(
                "flex flex-col rounded-2xl border bg-card/50 p-4 transition-colors focus-within:border-ring/60",
                isDraggingEditor
                  ? "border-primary bg-primary/5"
                  : "border-border/70"
              )}
            >
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (error) setError("");
                }}
                onKeyDown={handleTextareaKeyDown}
                onPaste={handleEditorPaste}
                placeholder={
                  isEn
                    ? "Start writing in Markdown...\n\n• Use ## Heading (with a space after #)\n• Drag & drop or paste (Ctrl+V) images directly here\n• Or drop a .md file to import"
                    : "Bắt đầu viết bằng Markdown...\n\n• Dùng ## Tiêu đề (có dấu cách sau #)\n• Kéo thả ảnh hoặc dán (Ctrl+V) ảnh trực tiếp vào đây\n• Hoặc kéo thả file .md vào khung này"
                }
                disabled={isSubmitting}
                className="min-h-[56vh] w-full flex-1 resize-none bg-transparent font-mono text-sm leading-7 text-foreground placeholder:text-muted-foreground/45 focus:outline-none"
              />
            </div>

            <div className="overflow-y-auto rounded-2xl border border-border/70 bg-card/30 p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {isEn ? "Live preview" : "Xem trước trực tiếp"}
                </span>
                {selectedCategory && (
                  <Badge
                    variant="secondary"
                    className="rounded-full text-[11px]"
                  >
                    {selectedCategory.name}
                  </Badge>
                )}
              </div>
              <Separator className="mb-5" />
              {content.trim() ? (
                <MarkdownRenderer content={previewMarkdown} />
              ) : (
                <p className="text-sm italic text-muted-foreground/60">
                  {isEn
                    ? "Live preview will appear here as you type..."
                    : "Nội dung xem trước sẽ hiển thị tại đây khi bạn gõ..."}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingEditor(true);
            }}
            onDragLeave={() => setIsDraggingEditor(false)}
            onDrop={handleEditorDrop}
            className={cn(
              "rounded-2xl border bg-card/40 p-5 transition-colors focus-within:border-ring/60",
              isDraggingEditor
                ? "border-primary bg-primary/5"
                : "border-border/70"
            )}
          >
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (error) setError("");
              }}
              onKeyDown={handleTextareaKeyDown}
              onPaste={handleEditorPaste}
              placeholder={
                isEn
                  ? "Start writing in Markdown...\n\n• Use ## Heading (with a space after #), **bold**, `code`\n• Drag & drop or paste (Ctrl+V) images directly here\n• Drop a .md file to import quickly, press Ctrl+Enter to publish"
                  : "Bắt đầu viết bằng Markdown...\n\n• Dùng ## Tiêu đề (có dấu cách sau #), **đậm**, `code`\n• Kéo thả hoặc dán (Ctrl+V) ảnh trực tiếp vào khung viết\n• Kéo thả file .md để nhập nhanh, bấm Ctrl+Enter để đăng bài"
              }
              disabled={isSubmitting}
              className="min-h-[58vh] w-full resize-y bg-transparent font-mono text-sm leading-7 text-foreground placeholder:text-muted-foreground/45 focus:outline-none"
            />
          </div>
        )}

        {/* Attached Inline Images Tray */}
        {mode !== "preview" && attachedImages.length > 0 && (
          <div className="mt-4 rounded-2xl border border-border/70 bg-card/40 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {isEn
                  ? `Attached images (${attachedImages.length})`
                  : `Ảnh đính kèm trong bài (${attachedImages.length})`}
              </span>
              <span className="text-[11px] text-muted-foreground/70">
                {isEn ? (
                  <>
                    Use <code className="font-mono">![alt][img-1]</code> for
                    clean inline references
                  </>
                ) : (
                  <>
                    Dùng mã <code className="font-mono">![mô tả][img-1]</code>{" "}
                    gọn nhẹ trong khung viết
                  </>
                )}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {attachedImages.map((img) => (
                <div
                  key={img.id}
                  className="flex items-center gap-2 rounded-xl border border-border/70 bg-background/80 p-1.5 pr-2 text-xs"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="size-9 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-medium text-foreground">
                      [{img.id}]
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {img.sizeKb} KB
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      setAttachedImages((prev) =>
                        prev.filter((item) => item.id !== img.id)
                      )
                    }
                    className="ml-1 rounded-full text-muted-foreground hover:text-destructive"
                    title={isEn ? "Remove attached image" : "Xóa ảnh đính kèm"}
                  >
                    <X className="size-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
