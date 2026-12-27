import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Tag, X, Check, Plus, ChevronDown } from 'lucide-react';
import type { TagItem } from '@/types';

interface TagSelectorProps {
    selectedTags: string[];
    onChange: (tags: string[]) => void;
    availableTags?: (TagItem | string)[];
    destinationUrl?: string;
    placeholder?: string;
    disabled?: boolean;
}

export function TagSelector({
    selectedTags = [],
    onChange,
    availableTags = [],
    destinationUrl = '',
    placeholder = 'Select or type tags...',
    disabled = false,
}: TagSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [inputValue, setInputValue] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Normalize available tags into simple strings
    const allKnownTags = useMemo(() => {
        const tagMap = new Map<string, number | undefined>();
        availableTags.forEach((item) => {
            if (typeof item === 'string') {
                const clean = item.trim().toLowerCase();
                if (clean) tagMap.set(clean, undefined);
            } else if (item && item.name) {
                const clean = item.name.trim().toLowerCase();
                if (clean) tagMap.set(clean, item.links_count);
            }
        });
        return Array.from(tagMap.entries()).map(([name, count]) => ({
            name,
            count,
        }));
    }, [availableTags]);

    // Extract domain from destination URL for auto-tag preview
    const autoDomain = useMemo(() => {
        if (!destinationUrl) return '';
        try {
            const trimmed = destinationUrl.trim();
            const withProto =
                trimmed.startsWith('http://') || trimmed.startsWith('https://')
                    ? trimmed
                    : `https://${trimmed}`;
            const parsed = new URL(withProto);
            let host = parsed.hostname.toLowerCase();
            if (host.startsWith('www.')) {
                host = host.slice(4);
            }
            return host;
        } catch {
            return '';
        }
    }, [destinationUrl]);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const cleanInput = inputValue.trim().toLowerCase().replace(/,/g, '');

    // Filter available tags matching query
    const filteredTags = useMemo(() => {
        if (!cleanInput) {
            return allKnownTags;
        }
        return allKnownTags.filter((t) => t.name.includes(cleanInput));
    }, [allKnownTags, cleanInput]);

    // Can we create this new tag?
    const canCreateNew = useMemo(() => {
        if (!cleanInput) return false;
        // Check if already in selected
        if (selectedTags.some((t) => t.toLowerCase() === cleanInput))
            return false;
        // Check if already in known tags
        const existsInKnown = allKnownTags.some(
            (t) => t.name.toLowerCase() === cleanInput,
        );
        return !existsInKnown;
    }, [cleanInput, selectedTags, allKnownTags]);

    const addTag = (tagName: string) => {
        const clean = tagName.trim().toLowerCase().replace(/,/g, '');
        if (!clean) return;
        if (!selectedTags.some((t) => t.toLowerCase() === clean)) {
            onChange([...selectedTags, clean]);
        }
        setInputValue('');
        setIsOpen(true);
        inputRef.current?.focus();
    };

    const removeTag = (tagName: string) => {
        const clean = tagName.trim().toLowerCase();
        onChange(selectedTags.filter((t) => t.toLowerCase() !== clean));
    };

    const toggleTag = (tagName: string) => {
        const clean = tagName.trim().toLowerCase();
        if (selectedTags.some((t) => t.toLowerCase() === clean)) {
            removeTag(clean);
        } else {
            addTag(clean);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (cleanInput) {
                // If there's an exact match in filtered, pick it, else create
                const exactMatch = filteredTags.find(
                    (t) => t.name === cleanInput,
                );
                if (exactMatch) {
                    toggleTag(exactMatch.name);
                } else {
                    addTag(cleanInput);
                }
            }
        } else if (
            e.key === 'Backspace' &&
            !inputValue &&
            selectedTags.length > 0
        ) {
            // Remove last tag
            const last = selectedTags[selectedTags.length - 1];
            removeTag(last);
        } else if (e.key === 'Escape') {
            setIsOpen(false);
        } else if (e.key === 'ArrowDown') {
            setIsOpen(true);
        }
    };

    return (
        <div ref={containerRef} className="relative w-full space-y-1.5">
            {/* Input Box with Tag Chips */}
            <div
                onClick={() => {
                    if (!disabled) {
                        setIsOpen(true);
                        inputRef.current?.focus();
                    }
                }}
                className={`flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-lg border bg-background px-3 py-1.5 text-sm transition-colors duration-150 ${
                    isOpen
                        ? 'border-[var(--brand)] ring-2 ring-[var(--brand)]/15'
                        : 'border-input hover:border-muted-foreground/40'
                } ${disabled ? 'pointer-events-none cursor-not-allowed opacity-50' : ''}`}
            >
                {/* Active Selected Tags */}
                {selectedTags.map((tag) => (
                    <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-foreground"
                    >
                        <Tag
                            className="h-3 w-3 shrink-0 text-muted-foreground"
                            strokeWidth={1.5}
                        />
                        <span className="max-w-36 truncate">{tag}</span>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                removeTag(tag);
                            }}
                            className="ml-0.5 rounded p-0.5 text-muted-foreground transition-colors hover:bg-destructive/20 hover:text-destructive"
                            title="Remove tag"
                        >
                            <X className="h-3 w-3" />
                        </button>
                    </span>
                ))}

                {/* Auto-tag Domain Ghost Preview if no tags are selected */}
                {selectedTags.length === 0 && autoDomain && !inputValue && (
                    <span
                        className="inline-flex items-center gap-1 rounded-md border border-dashed border-border bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground select-none"
                        title="Auto-tagging will apply this domain tag on save"
                    >
                        <Tag className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                        <span>
                            Auto:{' '}
                            <strong className="font-medium text-foreground">
                                {autoDomain}
                            </strong>
                        </span>
                    </span>
                )}

                {/* Inline Search / Create Input */}
                <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => {
                        setInputValue(e.target.value);
                        if (!isOpen) setIsOpen(true);
                    }}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                        selectedTags.length === 0 && !autoDomain
                            ? placeholder
                            : selectedTags.length === 0
                              ? 'Add custom tags or keep auto...'
                              : 'Add another tag...'
                    }
                    className="min-w-[120px] flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-hidden"
                    disabled={disabled}
                />

                <ChevronDown
                    className={`ml-auto h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-foreground' : ''
                    }`}
                />
            </div>

            {/* Helper Hint */}
            <div className="flex items-center justify-between px-1 text-[11px] text-muted-foreground">
                <span>
                    {selectedTags.length === 0 && autoDomain ? (
                        <span className="text-muted-foreground">
                            No tags selected. Will auto-tag as{' '}
                            <code className="rounded bg-muted px-1 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                                {autoDomain}
                            </code>
                        </span>
                    ) : (
                        <span>
                            Type and press <strong>Enter</strong> to create new
                            tags
                        </span>
                    )}
                </span>
                {selectedTags.length > 0 && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            onChange([]);
                        }}
                        className="text-[11px] text-muted-foreground underline hover:text-destructive"
                    >
                        Clear all
                    </button>
                )}
            </div>

            {/* Dropdown Menu (WordPress / Bitly style) */}
            {isOpen && (
                <div className="absolute z-50 mt-1 max-h-56 w-full animate-in overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg duration-100 fade-in-80 zoom-in-95">
                    {/* Option to create brand new tag if query entered */}
                    {canCreateNew && (
                        <div
                            onClick={() => addTag(cleanInput)}
                            className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                        >
                            <Plus className="h-3.5 w-3.5 shrink-0" />
                            <span>
                                Create tag &ldquo;<strong>{cleanInput}</strong>
                                &rdquo;
                            </span>
                            <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                                ↵ Enter
                            </span>
                        </div>
                    )}

                    {/* Auto-Domain quick option if not selected */}
                    {autoDomain &&
                        !selectedTags.some(
                            (t) => t.toLowerCase() === autoDomain,
                        ) &&
                        (!cleanInput || autoDomain.includes(cleanInput)) && (
                            <div
                                onClick={() => addTag(autoDomain)}
                                className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors hover:bg-muted/70"
                            >
                                <div className="flex items-center gap-2">
                                    <Tag
                                        className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                                        strokeWidth={1.5}
                                    />
                                    <span className="font-medium text-foreground">
                                        {autoDomain}
                                    </span>
                                    <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                                        Domain
                                    </span>
                                </div>
                                <Plus className="h-3.5 w-3.5 text-muted-foreground" />
                            </div>
                        )}

                    {/* Header for Existing Tags */}
                    {filteredTags.length > 0 && (
                        <div className="px-2.5 py-1 text-xs font-medium text-muted-foreground">
                            {cleanInput ? 'Matching tags' : 'Existing tags'}
                        </div>
                    )}

                    {/* Filtered Known Tags */}
                    {filteredTags.map((tag) => {
                        const isSelected = selectedTags.some(
                            (t) => t.toLowerCase() === tag.name.toLowerCase(),
                        );
                        return (
                            <div
                                key={tag.name}
                                onClick={() => toggleTag(tag.name)}
                                className={`flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                                    isSelected
                                        ? 'bg-indigo-500/10 font-semibold text-indigo-600 dark:text-indigo-400'
                                        : 'text-foreground hover:bg-muted/70'
                                }`}
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    <Tag className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                    <span className="truncate">{tag.name}</span>
                                    {typeof tag.count === 'number' && (
                                        <span className="text-[10px] text-muted-foreground">
                                            ({tag.count})
                                        </span>
                                    )}
                                </div>
                                {isSelected ? (
                                    <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                                ) : (
                                    <span className="text-[10px] text-muted-foreground">
                                        Select
                                    </span>
                                )}
                            </div>
                        );
                    })}

                    {/* Empty State */}
                    {filteredTags.length === 0 && !canCreateNew && (
                        <div className="py-4 text-center text-xs text-muted-foreground">
                            {allKnownTags.length === 0 ? (
                                <span>
                                    No existing tags yet. Type above to create
                                    one.
                                </span>
                            ) : (
                                <span>
                                    No tags matching &ldquo;{cleanInput}&rdquo;
                                </span>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
