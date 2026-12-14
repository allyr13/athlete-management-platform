"use client";

import Link from "next/link";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  useId,
} from "react";

import {
  Check,
  ChevronsUpDown,
  Loader2,
  type LucideIcon,
} from "lucide-react";

export type SwitcherItem = {
  id: string;
  name: string;
  description?: string;
};

export type SwitcherLink = {
  label: string;
  href: string;
  icon: LucideIcon;
};

type WorkspaceSwitcherProps = {
  label: string;
  menuLabel: string;
  activeId: string;
  activeName: string;
  activeDescription?: string;
  items: SwitcherItem[];
  links?: SwitcherLink[];
  icon: LucideIcon;
  variant?: "team" | "organization";
  onSelect: (
    id: string
  ) => Promise<{ error: string } | void>;
  onNavigate?: () => void;
};

export function WorkspaceSwitcher({
  label,
  menuLabel,
  activeId,
  activeName,
  activeDescription,
  items,
  links = [],
  icon: Icon,
  variant = "team",
  onSelect,
  onNavigate,
}: WorkspaceSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [isPending, startTransition] =
    useTransition();

  const containerRef =
    useRef<HTMLDivElement>(null);

  const triggerRef =
    useRef<HTMLButtonElement>(null);

  const panelId = useId();

  useEffect(() => {
    function handleOutsideClick(
      event: PointerEvent
    ) {
      if (
        containerRef.current &&
        !containerRef.current.contains(
          event.target as Node
        )
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape" && isOpen) {
        event.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen]);

  function handleSelect(id: string) {
    if (id === activeId) {
      setIsOpen(false);
      return;
    }

    setSelectedId(id);
    setError(null);

    startTransition(async () => {
      try {
        const result = await onSelect(id);

        if (result?.error) {
          setError(result.error);
          return;
        }

        setIsOpen(false);
        onNavigate?.();
      } catch {
        setError(
          "Unable to switch workspaces. Please try again."
        );
      } finally {
        setSelectedId(null);
      }
    });
  }

  return (
    <div
      ref={containerRef}
      className="relative"
    >
      {/* Selector trigger */}
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        disabled={isPending}
        onClick={() => {
          setError(null);
          setIsOpen((current) => !current);
        }}
        className={`flex w-full items-center gap-3 rounded-xl text-left transition-colors ${
          variant === "team"
            ? "border border-primary-foreground/15 bg-primary-foreground/10 p-3 hover:bg-primary-foreground/15"
            : "p-2 hover:bg-primary-foreground/10"
        }`}
      >
        {variant === "team" ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <Icon className="h-5 w-5" />
          </div>
        ) : (
          <Icon className="h-5 w-5 shrink-0 opacity-70" />
        )}

        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
            {label}
          </p>

          <p className="truncate text-sm font-semibold">
            {activeName}
          </p>

          {activeDescription && (
            <p className="truncate text-xs opacity-70">
              {activeDescription}
            </p>
          )}
        </div>

        {isPending ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
        ) : (
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-70" />
        )}
      </button>

      {/* Selection panel */}
      {isOpen && (
        <div
          id={panelId}
          className="mt-2 overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-lg"
        >
          <div className="px-3 pb-1 pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              {menuLabel}
            </p>
          </div>

          <div className="max-h-64 space-y-1 overflow-y-auto p-2">
            {items.map((item) => {
              const isActive =
                item.id === activeId;

              const isLoading =
                isPending &&
                selectedId === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isPending}
                  aria-current={
                    isActive ? "true" : undefined
                  }
                  onClick={() =>
                    handleSelect(item.id)
                  }
                  className={`flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors disabled:opacity-60 ${
                    isActive
                      ? "bg-primary-soft"
                      : "hover:bg-background"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-primary" />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {item.name}
                    </p>

                    {item.description && (
                      <p className="truncate text-xs capitalize text-muted">
                        {item.description}
                      </p>
                    )}
                  </div>

                  {isLoading ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
                  ) : isActive ? (
                    <Check className="h-4 w-4 shrink-0 text-primary" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {error && (
            <p
              role="alert"
              className="px-3 pb-3 text-xs text-danger"
            >
              {error}
            </p>
          )}

          {links.length > 0 && (
            <div className="space-y-1 border-t border-border p-2">
              {links.map((link) => {
                const LinkIcon = link.icon;

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => {
                      setIsOpen(false);
                      onNavigate?.();
                    }}
                    className="flex items-center gap-3 rounded-lg p-2.5 text-sm transition-colors hover:bg-background"
                  >
                    <LinkIcon className="h-4 w-4 shrink-0 text-muted" />

                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}