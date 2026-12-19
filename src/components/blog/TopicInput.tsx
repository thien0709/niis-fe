"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Hash, Plus, X } from "lucide-react";

import { useLanguage } from "@/components/providers/LanguageProvider";
import clientApi from "@/lib/clientApi";
import { cn } from "@/lib/utils";
import type { ApiResponse, Topic } from "@/types";

const MAX_TOPICS = 5;
const MAX_TOPIC_LEN = 50;

interface TopicInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  className?: string;
  compact?: boolean;
}

function cleanTopic(raw: string): string {
  return raw.trim().replace(/^#+/, "").trim().slice(0, MAX_TOPIC_LEN);
}

export function TopicInput({
  value,
  onChange,
  className,
  compact = false,
}: TopicInputProps) {
  const { locale } = useLanguage();
  const isEn = locale === "en";

  const [inputValue, setInputValue] = useState("");
  const [suggestions, setSuggestions] = useState<Topic[]>([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch topic suggestions from backend (debounced)
  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const q = cleanTopic(inputValue);
        const res = (await clientApi.get("/topics", {
          params: { q: q || undefined, limit: 10 },
        })) as unknown as ApiResponse<Topic[]>;
        if (active && res.success) {
          setSuggestions(res.data);
        }
      } catch {
        // Suggestions are optional
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [inputValue, open]);

  const normalizedSet = useMemo(
    () => new Set(value.map((t) => t.toLowerCase())),
    [value]
  );

  const filteredSuggestions = useMemo(
    () => suggestions.filter((s) => !normalizedSet.has(s.name.toLowerCase())),
    [suggestions, normalizedSet]
  );

  const addTopic = (raw: string) => {
    const cleaned = cleanTopic(raw);
    if (!cleaned) return;
    if (value.length >= MAX_TOPICS) return;
    if (normalizedSet.has(cleaned.toLowerCase())) {
      setInputValue("");
      return;
    }
    onChange([...value, cleaned]);
    setInputValue("");
  };

  const removeTopic = (topicToRemove: string) => {
    onChange(value.filter((t) => t !== topicToRemove));
  };

  const cleanedInput = cleanTopic(inputValue);
  const canCreateCustom =
    Boolean(cleanedInput) &&
    value.length < MAX_TOPICS &&
    !normalizedSet.has(cleanedInput.toLowerCase()) &&
    !filteredSuggestions.some(
      (s) => s.name.toLowerCase() === cleanedInput.toLowerCase()
    );

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div
        onClick={() => inputRef.current?.focus()}
        className={cn(
          "flex flex-wrap items-center gap-1.5 rounded-xl border border-border/70 bg-background/80 px-2.5 transition-colors focus-within:border-ring",
          compact ? "min-h-9 py-1.5" : "min-h-10 py-1.5"
        )}
      >
        <Hash className="size-3.5 shrink-0 text-muted-foreground" />

        {value.map((topic) => (
          <span
            key={topic}
            className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/70 px-2.5 py-0.5 text-xs font-medium text-foreground"
          >
            <span>#{topic}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeTopic(topic);
              }}
              aria-label={isEn ? `Remove ${topic}` : `Xóa ${topic}`}
              className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}

        {value.length < MAX_TOPICS ? (
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              const next = e.target.value;
              if (next.includes(",")) {
                const parts = next.split(",");
                parts.slice(0, -1).forEach((p) => addTopic(p));
                setInputValue(parts[parts.length - 1]);
              } else {
                setInputValue(next);
              }
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTopic(inputValue);
              } else if (
                e.key === "Backspace" &&
                !inputValue &&
                value.length > 0
              ) {
                removeTopic(value[value.length - 1]);
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            placeholder={
              value.length === 0
                ? isEn
                  ? "Add topics (e.g. rust, axum) & press Enter..."
                  : "Thêm chủ đề (VD: rust, axum) rồi bấm Enter..."
                : isEn
                  ? `Add (${value.length}/${MAX_TOPICS})...`
                  : `Thêm (${value.length}/${MAX_TOPICS})...`
            }
            maxLength={MAX_TOPIC_LEN}
            className="min-w-[140px] flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
          />
        ) : (
          <span className="text-[11px] text-muted-foreground">
            {isEn
              ? `Max ${MAX_TOPICS} topics reached`
              : `Đã đạt tối đa ${MAX_TOPICS} chủ đề`}
          </span>
        )}
      </div>

      {/* Autocomplete Suggestions Dropdown */}
      {open &&
        value.length < MAX_TOPICS &&
        (filteredSuggestions.length > 0 || canCreateCustom) && (
          <div className="absolute right-0 left-0 z-40 mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-border/80 bg-popover p-1.5 shadow-md">
            {canCreateCustom && (
              <button
                type="button"
                onClick={() => addTopic(cleanedInput)}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-accent"
              >
                <Plus className="size-3.5 text-primary" />
                <span>
                  {isEn ? "Create topic" : "Tạo chủ đề"}{" "}
                  <strong className="font-semibold">#{cleanedInput}</strong>
                </span>
              </button>
            )}

            {filteredSuggestions.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => addTopic(topic.name)}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-accent"
              >
                <span className="font-medium text-foreground">
                  #{topic.name}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {topic.post_count} {isEn ? "posts" : "bài"}
                </span>
              </button>
            ))}
          </div>
        )}
    </div>
  );
}
