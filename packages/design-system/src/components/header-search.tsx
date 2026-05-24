"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";

import { cn } from "../lib/utils";
import { Input } from "../primitives/input";

export interface SearchSuggestion {
  id: string;
  label: string;
  type?: "product" | "category" | "term";
  url?: string;
}

export interface HeaderSearchProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSearch?: (query: string) => void;
  suggestions?: SearchSuggestion[];
  onSuggestionSelect?: (suggestion: SearchSuggestion) => void;
  placeholder?: string;
  loading?: boolean;
  className?: string;
}

export function HeaderSearch({
  query,
  onQueryChange,
  onSearch,
  suggestions = [],
  onSuggestionSelect,
  placeholder = "Search...",
  loading = false,
  className,
}: HeaderSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const hasSuggestions = suggestions.length > 0;

  const handleOpen = useCallback(() => {
    if (hasSuggestions) setIsOpen(true);
  }, [hasSuggestions]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setHighlightedIndex(-1);
  }, []);

  // Open dropdown when suggestions arrive while input is focused
  useEffect(() => {
    if (hasSuggestions && document.activeElement === inputRef.current) {
      setIsOpen(true);
    }
  }, [hasSuggestions, suggestions]);

  // Global Escape to close
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        handleClose();
        inputRef.current?.blur();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  // Click outside to close
  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleClose();
      }
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [handleClose]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || !hasSuggestions) {
      if (e.key === "Enter" && onSearch) {
        e.preventDefault();
        onSearch(query);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % suggestions.length);
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex(
          (prev) => (prev - 1 + suggestions.length) % suggestions.length
        );
        break;
      case "Enter":
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
          onSuggestionSelect?.(suggestions[highlightedIndex]!);
        } else if (onSearch) {
          onSearch(query);
        }
        handleClose();
        break;
      case "Escape":
        e.preventDefault();
        handleClose();
        break;
      default:
        break;
    }
  };

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    onSuggestionSelect?.(suggestion);
    handleClose();
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <div className="relative flex items-center">
        {loading ? (
          <Loader2 className="absolute left-2.5 h-4 w-4 animate-spin text-muted-foreground" />
        ) : (
          <Search className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
        )}

        <Input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={handleOpen}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="h-8 w-full pl-8 pr-8"
          aria-label="Search"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={isOpen ? "search-suggestions" : undefined}
          aria-activedescendant={
            highlightedIndex >= 0 && suggestions[highlightedIndex]
              ? `search-suggestion-${suggestions[highlightedIndex].id}`
              : undefined
          }
        />

        {query.length > 0 && !loading && (
          <button
            type="button"
            onClick={() => {
              onQueryChange("");
              inputRef.current?.focus();
            }}
            className="absolute right-2.5 text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {isOpen && hasSuggestions && (
        <div
          id="search-suggestions"
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-1 max-h-60 overflow-auto border border-border bg-background/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/60"
        >
          {suggestions.map((suggestion, index) => (
            <div
              key={suggestion.id}
              id={`search-suggestion-${suggestion.id}`}
              role="option"
              aria-selected={index === highlightedIndex}
              onMouseEnter={() => setHighlightedIndex(index)}
              onMouseDown={(e) => {
                // Prevent blur so click can fire
                e.preventDefault();
                handleSuggestionClick(suggestion);
              }}
              className={cn(
                "flex cursor-pointer items-center gap-2 px-3 py-2 text-xs transition-colors",
                index === highlightedIndex
                  ? "bg-accent text-accent-foreground"
                  : "text-foreground"
              )}
            >
              {suggestion.type && (
                <span
                  className={cn(
                    "inline-flex shrink-0 rounded-none border px-1 py-0.5 text-[10px] font-medium uppercase tracking-wider",
                    suggestion.type === "product" &&
                      "border-border bg-muted text-muted-foreground",
                    suggestion.type === "category" &&
                      "border-border bg-secondary text-secondary-foreground",
                    suggestion.type === "term" &&
                      "border-border bg-background text-muted-foreground"
                  )}
                >
                  {suggestion.type}
                </span>
              )}
              <span className="truncate">{suggestion.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
