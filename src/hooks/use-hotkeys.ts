"use client";

import { useEffect, useRef } from "react";

export interface Hotkey {
  /** e.g. "mod+s", "mod+shift+c", "/" — `mod` is ⌘ on macOS and Ctrl elsewhere. */
  combo: string;
  handler: (e: KeyboardEvent) => void;
  /** Fire even while typing in an input/textarea/editor (default: only for `mod` combos). */
  allowInInputs?: boolean;
}

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

function matches(e: KeyboardEvent, combo: string) {
  const parts = combo.toLowerCase().split("+");
  const key = parts.pop()!;
  const want = {
    mod: parts.includes("mod"),
    shift: parts.includes("shift"),
    alt: parts.includes("alt"),
  };
  const mod = isMac() ? e.metaKey : e.ctrlKey;
  return (
    e.key.toLowerCase() === key &&
    mod === want.mod &&
    e.shiftKey === want.shift &&
    e.altKey === want.alt
  );
}

function isEditable(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

/** Global keyboard shortcuts with a stable listener (handlers may change every render). */
export function useHotkeys(hotkeys: Hotkey[]) {
  const ref = useRef(hotkeys);
  useEffect(() => {
    ref.current = hotkeys;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      for (const hk of ref.current) {
        if (!matches(e, hk.combo)) continue;
        const allow = hk.allowInInputs ?? hk.combo.includes("mod");
        if (!allow && isEditable(e.target)) continue;
        e.preventDefault();
        hk.handler(e);
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

export const modKeyLabel = () => (isMac() ? "⌘" : "Ctrl");
