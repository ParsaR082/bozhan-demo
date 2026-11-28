"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Banner } from "@/types/api";
import { resolveMediaUrl } from "@/lib/format";

const AUTOPLAY_MS = 5500;

export function HeroBannerSlider({ banners }: { banners: Banner[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = banners.length;

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActive((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActive((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const id = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      goNext();
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [count, paused, goNext]);

  if (!count) return null;

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  }

  function onTouchEnd(e: React.TouchEvent) {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setPaused(false);
    if (startX === null || endX === null) return;
    const diff = endX - startX;
    if (Math.abs(diff) > 40) {
      // RTL-natural swipe direction
      if (diff > 0) goNext();
      else goPrev();
    }
  }

  const firstImgUrl = resolveMediaUrl(banners[0]?.image);

  return (
    <section
      aria-label="بنرهای ویژه فروشگاه بوژان"
      className="w-full"
    >
      <div
        className="relative w-full overflow-hidden bg-[#0E0E0E] select-none"
        style={{ touchAction: "pan-y" }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Natural aspect-ratio sizer: ensures 100% edge-to-edge width with ZERO cropping */}
        {firstImgUrl && (
          <img
            src={firstImgUrl}
            alt=""
            aria-hidden="true"
            className="w-full h-auto block invisible pointer-events-none"
          />
        )}

        {/* Slides (GPU compositor-only opacity + subtle scale transition, zero crop) */}
        {banners.map((banner, idx) => {
          const isCurrent = idx === active;
          const imgUrl = resolveMediaUrl(banner.image);
          return (
            <Link
              key={banner.id}
              href={banner.cta_url || "/shop"}
              aria-hidden={!isCurrent}
              tabIndex={isCurrent ? 0 : -1}
              className="absolute inset-0 block w-full h-full"
              style={{
                opacity: isCurrent ? 1 : 0,
                transform: isCurrent ? "scale(1)" : "scale(1.02)",
                transition:
                  "opacity 650ms cubic-bezier(0.23, 1, 0.32, 1), transform 900ms cubic-bezier(0.23, 1, 0.32, 1)",
                pointerEvents: isCurrent ? "auto" : "none",
                zIndex: isCurrent ? 10 : 0,
              }}
            >
              {imgUrl && (
                <img
                  src={imgUrl}
                  alt={banner.title}
                  loading={idx === 0 ? "eager" : "lazy"}
                  draggable={false}
                  className="w-full h-full object-contain block"
                />
              )}
            </Link>
          );
        })}

        {/* Subtle bottom vignette for crisp indicator legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent z-20"
        />

        {/* Prev / Next Navigation Arrows (Desktop & Tablet) */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="اسلاید قبلی"
              className="hidden sm:flex btn-press absolute right-3.5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/40 hover:bg-black/65 text-white border border-white/20 backdrop-blur-md items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="اسلاید بعدی"
              className="hidden sm:flex btn-press absolute left-3.5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/40 hover:bg-black/65 text-white border border-white/20 backdrop-blur-md items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Pill Indicators with Compositor Progress Bar */}
        {count > 1 && (
          <div
            role="tablist"
            aria-label="انتخاب اسلاید"
            className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15"
          >
            {banners.map((b, idx) => {
              const isCurrent = idx === active;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`اسلاید ${idx + 1}: ${b.title}`}
                  onClick={() => setActive(idx)}
                  className="relative h-2 rounded-full overflow-hidden cursor-pointer"
                  style={{
                    width: isCurrent ? "2.25rem" : "0.5rem",
                    backgroundColor: "rgba(255,255,255,0.35)",
                    transition: "width 280ms cubic-bezier(0.23, 1, 0.32, 1)",
                  }}
                >
                  {isCurrent && (
                    <span
                      key={`prog-${active}`}
                      className="bozhan-slide-progress absolute inset-0 rounded-full bg-[#7B9669]"
                      style={{ animationPlayState: paused ? "paused" : "running" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
