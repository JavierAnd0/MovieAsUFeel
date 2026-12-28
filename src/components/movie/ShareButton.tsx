"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";

type Props = {
  title: string;
  text: string;
  /** Path to share; the current page when omitted. */
  path?: string;
  className?: string;
};

export default function ShareButton({ title, text, path, className = "" }: Props) {
  const [shared, setShared] = useState<"idle" | "copied" | "failed">("idle");

  async function share() {
    const url = new URL(path ?? window.location.href, window.location.origin).href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared("copied");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setShared("failed");
    }
    setTimeout(() => setShared("idle"), 2400);
  }

  return (
    <button onClick={share} className={`btn btn-ghost ${className}`} aria-live="polite">
      <Icon name={shared === "copied" ? "check" : "share"} size={15} />
      {shared === "copied" ? "Enlace copiado" : shared === "failed" ? "No se pudo copiar" : "Compartir"}
    </button>
  );
}
