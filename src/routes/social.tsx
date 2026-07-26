import { createFileRoute } from "@tanstack/react-router";
import { Reveal } from "@/components/motion/Reveal";
import { Marquee } from "@/components/site/Marquee";
import { SocialEmbed, socialPosts } from "@/components/site/SocialEmbeds";

export const Route = createFileRoute("/social")({
  head: () => ({
    meta: [
      { title: "The Feed — TikTok & Instagram | M.tech Electronics" },
      {
        name: "description",
        content:
          "Live TikTok and Instagram posts from the M.tech bench: unboxings, grading tests, delivery runs and honest device comparisons.",
      },
      { property: "og:title", content: "The Feed — TikTok & Instagram | M.tech Electronics" },
      {
        property: "og:description",
        content: "Unboxings, grading tests and delivery runs, straight from our socials.",
      },
    ],
  }),
  component: SocialPage,
});

function SocialPage() {
  return (
    <>
      <section className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-32 sm:px-6 sm:pt-40">
        <Reveal>
          <p className="eyebrow text-muted-foreground">The feed</p>
          <h1 className="display-lg mt-4 max-w-3xl text-[clamp(2.25rem,6vw,4.5rem)] text-ink">
            We film the bench. You decide if we're telling the truth.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Every unit we grade, every delivery run, every awkward comparison test — posted as it
            happens on TikTok and Instagram, pulled in live below.
          </p>
        </Reveal>
      </section>

      <Marquee />

      <section className="mx-auto w-full max-w-[1400px] px-4 py-20 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {socialPosts.map((post, i) => (
            <Reveal key={post.url} delay={(i % 3) * 100} className={i % 3 === 1 ? "lg:translate-y-10" : undefined}>
              <article className="overflow-hidden rounded-[28px] border border-ink/10 bg-card p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="eyebrow text-muted-foreground">{post.platform}</span>
                  <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                </div>
                <SocialEmbed post={post} />
                <p className="px-1 py-3 text-sm text-muted-foreground">{post.caption}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}