import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function useInView<T extends HTMLElement>(threshold = 0.18) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Elements taller than the screen can never reach `threshold` of their own height,
        // so also reveal once a good chunk of the viewport is covered by them.
        const coversViewport = entry.intersectionRect.height >= window.innerHeight * 0.3;
        if (entry.isIntersecting && (entry.intersectionRatio >= threshold || coversViewport)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: [0, threshold], rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: ElementType;
  from?: "up" | "left" | "right" | "scale";
};

const offsets: Record<NonNullable<RevealProps["from"]>, string> = {
  up: "translateY(34px)",
  left: "translateX(-40px)",
  right: "translateX(40px)",
  scale: "scale(0.94)",
};

export function Reveal({ children, className, delay = 0, as, from = "up" }: RevealProps) {
  const Tag = (as ?? "div") as ElementType;
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <Tag
      ref={ref}
      data-reveal
      className={cn("motion-reduce:!opacity-100 motion-reduce:!transform-none", className)}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "none" : offsets[from],
        transition: `opacity 760ms cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 760ms cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
        willChange: "opacity, transform",
      }}
    >
      {children}
    </Tag>
  );
}

/** Per-word mask-up reveal for display headings. */
export function RevealWords({ text, className }: { text: string; className?: string }) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.3);
  const words = text.split(" ");

  return (
    <span ref={ref} className={cn("inline-block", className)}>
      {words.map((word, i) => (
        <span
          key={`${word}-${i}`}
          className="inline-block overflow-hidden pb-[0.08em] align-bottom"
        >
          <span
            data-reveal
            className="inline-block"
            style={{
              transform: inView ? "none" : "translateY(105%)",
              opacity: inView ? 1 : 0,
              transition: `transform 820ms cubic-bezier(0.16,1,0.3,1) ${i * 70}ms, opacity 500ms linear ${i * 70}ms`,
            }}
          >
            {word}
          </span>
          {i < words.length - 1 ? <span>&nbsp;</span> : null}
        </span>
      ))}
    </span>
  );
}
