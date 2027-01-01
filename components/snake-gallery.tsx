"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import type { SnakePhoto } from "@/lib/types";

function extractTikTokVideoId(url: string): string | null {
  const match = url.match(/tiktok\.com\/(?:@[^/]+\/video|embed\/v2|player\/v1)\/(\d+)/i);
  return match?.[1] ?? null;
}

function extractYouTubeVideoId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/i,
  );
  return match?.[1] ?? null;
}

function extractInstagramShortcode(url: string): { type: "p" | "reel"; code: string } | null {
  const match = url.match(/instagram\.com\/(p|reel|reels)\/([a-zA-Z0-9_-]+)/i);
  if (!match) return null;
  const type = match[1].toLowerCase() === "p" ? "p" : "reel";
  return { type, code: match[2] };
}

function isDirectVideoUrl(url: string): boolean {
  if (/^(data:video\/|blob:)/i.test(url)) return true;
  return /\.(mp4|webm|ogg|mov)(\?|$)/i.test(url);
}

function isVideoItem(item: SnakePhoto): boolean {
  if (item.media_type === "video") return true;
  if (extractTikTokVideoId(item.url)) return true;
  if (extractYouTubeVideoId(item.url)) return true;
  if (extractInstagramShortcode(item.url)) return true;
  return isDirectVideoUrl(item.url);
}

export function SnakeGallery({
  photos,
  title,
}: {
  photos: SnakePhoto[];
  title: string;
}) {
  const safeMedia: SnakePhoto[] =
    photos.length > 0
      ? photos
      : [
          {
            id: "fallback",
            snake_id: "",
            url: "/images/bp-banana-pastel.jpg",
            media_type: "image",
            sort_order: 0,
          },
        ];

  const [selectedIndex, setSelectedIndex] = useState(0);
  const current = safeMedia[selectedIndex] ?? safeMedia[0];
  const tiktokId = extractTikTokVideoId(current.url);
  const youtubeId = extractYouTubeVideoId(current.url);
  const instagram = extractInstagramShortcode(current.url);
  const isVideo = isVideoItem(current);

  function prevSlide() {
    setSelectedIndex((i) => (i - 1 + safeMedia.length) % safeMedia.length);
  }

  function nextSlide() {
    setSelectedIndex((i) => (i + 1) % safeMedia.length);
  }

  return (
    <div className="space-y-3">
      {/* Slider utama */}
      <div className="relative overflow-hidden rounded-2xl border border-ink/12 bg-paper p-2 sm:p-3">
        <div className={`relative w-full overflow-hidden rounded-xl bg-paper-dark ${isVideo ? "aspect-[3/4] max-w-[75%] mx-auto" : "aspect-[4/3]"}`}>
          {tiktokId ? (
            <iframe
              key={tiktokId}
              src={`https://www.tiktok.com/player/v1/${tiktokId}?autoplay=1&mute=1&muted=1&loop=1&rel=0`}
              title={`Video ${title}`}
              className="h-full w-full bg-ink border-0"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : youtubeId ? (
            <iframe
              key={youtubeId}
              src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&loop=1&playlist=${youtubeId}&rel=0`}
              title={`Video ${title}`}
              className="h-full w-full bg-ink border-0"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : instagram ? (
            <iframe
              key={instagram.code}
              src={`https://www.instagram.com/${instagram.type}/${instagram.code}/embed`}
              title={`Video ${title}`}
              className="h-full w-full bg-paper border-0"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : isVideo ? (
            <video
              key={current.url}
              src={current.url}
              autoPlay
              muted
              loop
              playsInline
              controls
              className="h-full w-full object-cover bg-ink"
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={current.url}
              alt={title}
              className="h-full w-full object-cover"
            />
          )}

          {safeMedia.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Slide sebelumnya"
                className="absolute left-3 top-1/2 -translate-y-1/2 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream/92 text-ink shadow-sm hover:bg-cream transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Slide berikutnya"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream/92 text-ink shadow-sm hover:bg-cream transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <span className="pointer-events-none absolute top-3 right-3 z-10 rounded-full bg-ink/75 px-2.5 py-1 text-[11px] font-medium text-cream backdrop-blur-xs">
                {selectedIndex + 1} / {safeMedia.length}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Thumbnail slider */}
      {safeMedia.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {safeMedia.map((media, idx) => {
            const thumbVideo = isVideoItem(media);
            return (
              <button
                key={media.id}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                  idx === selectedIndex
                    ? "border-moss opacity-100"
                    : "border-transparent opacity-65 hover:opacity-100"
                }`}
                aria-label={`Lihat media ${idx + 1}`}
              >
                {thumbVideo ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 bg-ink text-cream">
                    <Play className="h-4 w-4 fill-cream" />
                    <span className="text-[9px] font-semibold uppercase tracking-wider">
                      Video
                    </span>
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={media.url}
                    alt={`${title} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
