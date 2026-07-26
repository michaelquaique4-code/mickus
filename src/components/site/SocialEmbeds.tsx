import { useEffect, useRef, useState } from "react";

export type SocialPost =
  | { platform: "instagram"; url: string; caption: string }
  | { platform: "tiktok"; url: string; videoId: string; caption: string };

/** Edit this list to change what appears in the feed. */
export const socialPosts: SocialPost[] = [
  {
    platform: "instagram",
    url: "https://www.instagram.com/p/C1c1c1cAAAA/",
    caption: "Unboxing day at the bench.",
  },
  {
    platform: "tiktok",
    url: "https://www.tiktok.com/@mtechelectronics/video/7300000000000000000",
    videoId: "7300000000000000000",
    caption: "UK used vs brand new — the honest test.",
  },
  {
    platform: "instagram",
    url: "https://www.instagram.com/p/C2d2d2dBBBB/",
    caption: "Delivery run, 6:40am.",
  },
  {
    platform: "tiktok",
    url: "https://www.tiktok.com/@mtechelectronics/video/7300000000000000001",
    videoId: "7300000000000000001",
    caption: "42 checkpoints in 60 seconds.",
  },
];

function useScript(src: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    if (document.querySelector(`script[src="${src}"]`)) return;
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    document.body.appendChild(script);
  }, [src, enabled]);
}

/** Official TikTok + Instagram embeds, mounted client-side only. */
export function SocialEmbed({ post }: { post: SocialPost }) {
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => setMounted(true), []);
  useScript("https://www.instagram.com/embed.js", mounted && post.platform === "instagram");
  useScript("https://www.tiktok.com/embed.js", mounted && post.platform === "tiktok");

  if (!mounted) {
    return <div className="aspect-[9/14] w-full animate-pulse rounded-2xl bg-muted" />;
  }

  return (
    <div ref={ref} className="[&_iframe]:!w-full [&_iframe]:!min-w-0 [&_blockquote]:!m-0 [&_blockquote]:!w-full">
      {post.platform === "instagram" ? (
        <blockquote
          className="instagram-media"
          data-instgrm-permalink={post.url}
          data-instgrm-version="14"
        >
          <a href={post.url}>View this post on Instagram</a>
        </blockquote>
      ) : (
        <blockquote className="tiktok-embed" cite={post.url} data-video-id={post.videoId}>
          <section>
            <a href={post.url}>Watch on TikTok</a>
          </section>
        </blockquote>
      )}
    </div>
  );
}