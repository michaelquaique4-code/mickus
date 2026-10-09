import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CartProvider } from "@/lib/cart";
import { AppearanceProvider, appearanceBootScript, useAppearance } from "@/lib/appearance";
import { getSiteOrigin } from "@/lib/site.functions";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { CartDrawer } from "@/components/site/CartDrawer";
import { ScrollRail } from "@/components/site/ScrollRail";
import { BottomTabs } from "@/components/site/BottomTabs";
import { MenuSheet } from "@/components/site/MenuSheet";
import { MenuProvider } from "@/lib/menu";
import { Toaster } from "@/components/ui/sonner";

const primaryButton =
  "inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-bold tracking-[0.1em] text-paper uppercase transition-transform duration-300 hover:scale-[1.02]";
const secondaryButton =
  "inline-flex items-center justify-center rounded-full border border-ink/15 px-6 py-3 text-sm font-bold tracking-[0.1em] text-ink uppercase transition-colors hover:border-ink";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 pb-16 pt-32">
      <div className="max-w-md text-center">
        <p className="eyebrow text-muted-foreground">Error 404</p>
        <h1 className="display-lg mt-4 text-[clamp(2.5rem,8vw,4rem)] text-ink">
          That page isn't on the bench.
        </h1>
        <p className="mt-4 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has moved.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className={primaryButton}>
            Go home
          </Link>
          <Link to="/shop" className={secondaryButton}>
            Browse the shop
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error as Error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 pb-16 pt-32">
      <div className="max-w-md text-center">
        <h1 className="display-lg text-[clamp(2rem,6vw,3rem)] text-ink">This page didn't load</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          Something went wrong on our end. You can try again or head back home.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className={primaryButton}
          >
            Try again
          </button>
          <a href="/" className={secondaryButton}>
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: () => getSiteOrigin(),
  head: ({ loaderData: origin }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "M.tech Electronics" },
      {
        name: "description",
        content:
          "Brand new and UK used iPhones, laptops, consoles and wearables — bench-checked, delivered nationwide.",
      },
      { name: "author", content: "M.tech Electronics" },
      { name: "theme-color", content: "#1b1c20" },
      { property: "og:title", content: "M.tech Electronics" },
      {
        property: "og:description",
        content: "Bench-checked new and UK used tech, delivered nationwide.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      // Share previews need absolute URLs, so only add the picture once the server has told us the address.
      ...(origin
        ? [
            { property: "og:image", content: `${origin}/og-image.jpg` },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
            { property: "og:image:alt", content: "M.tech Electronics: Good tech, no gamble." },
            { name: "twitter:image", content: `${origin}/og-image.jpg` },
          ]
        : []),
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: appearanceBootScript }} />
        {/* Scroll reveals start hidden; without JavaScript they would never appear. */}
        <noscript>
          <style>{`[style*="opacity: 0"]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-[100] rounded-full bg-primary px-5 py-3 text-sm font-bold text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const isAdmin = useRouterState({
    select: (s) => s.location.pathname.startsWith("/admin"),
  });

  return (
    <QueryClientProvider client={queryClient}>
      <AppearanceProvider>
        <CartProvider>
          <MenuProvider>
            {isAdmin ? null : (
              <>
                <Header />
                <ScrollRail />
              </>
            )}
            {/* On phones the tab bar covers the bottom edge, so leave room for it. */}
            <div className={isAdmin ? undefined : "pb-[var(--tabbar-h)]"}>
              <main id="main" tabIndex={-1} className="outline-none">
                {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
                <Outlet />
              </main>
              {isAdmin ? null : <Footer />}
            </div>
            {isAdmin ? null : (
              <>
                <BottomTabs />
                <CartDrawer />
                <MenuSheet />
              </>
            )}
            <ThemedToaster />
          </MenuProvider>
        </CartProvider>
      </AppearanceProvider>
    </QueryClientProvider>
  );
}

/** Messages appear at the top, clear of the tab bar and the thumb, and follow the chosen theme. */
function ThemedToaster() {
  const { resolved } = useAppearance();
  return <Toaster position="top-center" theme={resolved} duration={3000} />;
}
