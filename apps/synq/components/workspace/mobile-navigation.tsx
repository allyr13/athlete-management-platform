"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { Menu } from "lucide-react";

import {
  WorkspaceSidebar,
  type WorkspaceNavigationProps,
} from "./workspace-sidebar";

export function MobileNavigation(
  navigation: WorkspaceNavigationProps
) {
  const [isOpen, setIsOpen] = useState(false);

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const triggerRef =
    useRef<HTMLButtonElement>(null);

  function openNavigation() {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
      setIsOpen(true);
    }
  }

  function closeNavigation() {
    dialogRef.current?.close();
    setIsOpen(false);
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(min-width: 1024px)"
    );

    function handleResize() {
      if (mediaQuery.matches) {
        dialogRef.current?.close();
        setIsOpen(false);
      }
    }

    mediaQuery.addEventListener(
      "change",
      handleResize
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleResize
      );
    };
  }, []);

  return (
    <div className="shrink-0 lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={openNavigation}
        aria-label="Open navigation"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="mobile-navigation"
        className="flex h-11 w-11 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-background"
      >
        <Menu className="h-6 w-6" />
      </button>

      <dialog
        ref={dialogRef}
        id="mobile-navigation"
        aria-label="Mobile workspace navigation"
        onClose={() => {
          setIsOpen(false);
          triggerRef.current?.focus();
        }}
        onClick={(event) => {
          if (
            event.target === event.currentTarget
          ) {
            closeNavigation();
          }
        }}
        className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-[min(85vw,320px)] max-w-none overflow-hidden border-0 bg-primary p-0 text-primary-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="h-full w-full">
          {isOpen && (
            <WorkspaceSidebar
              {...navigation}
              mobile
              onNavigate={closeNavigation}
              onClose={closeNavigation}
            />
          )}
        </div>
      </dialog>
    </div>
  );
}