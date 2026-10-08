import { Check } from "lucide-react";
import type { EstimatorCatalog } from "@/lib/tradein-types";
import { cn } from "@/lib/utils";

type CatalogCondition = EstimatorCatalog["conditions"][number];

type Question = {
  id: string;
  title: string;
  help?: string;
  kind: "single" | "multi";
  /** `code: null` is the "nothing to report" answer for single-choice questions. */
  options: { code: string | null; label?: string }[];
};

// The same order Apple's own Trade In asks: does it work, how does it look, is it damaged, what's broken.
const QUESTIONS: Question[] = [
  {
    id: "power",
    title: "Does it turn on and work normally?",
    kind: "single",
    options: [
      { code: null, label: "Yes, it turns on and works" },
      { code: "wont_power_on", label: "No, it doesn't turn on" },
    ],
  },
  {
    id: "look",
    title: "How does it look overall?",
    kind: "single",
    options: [
      { code: "looks_new" },
      { code: "light_wear" },
      { code: null, label: "Clear signs of use, but no cracks" },
    ],
  },
  {
    id: "damage",
    title: "Is any part cracked or damaged?",
    help: "Tick everything that applies.",
    kind: "multi",
    options: [{ code: "screen_cracked" }, { code: "back_cracked" }, { code: "housing_dented" }],
  },
  {
    id: "broken",
    title: "Is anything not working?",
    help: "Tick everything that applies. Leave blank if it all works.",
    kind: "multi",
    options: [
      { code: "face_id_broken" },
      { code: "camera_broken" },
      { code: "audio_broken" },
      { code: "port_broken" },
      { code: "buttons_broken" },
      { code: "wireless_broken" },
    ],
  },
];

export function TradeInQuestions({
  conditions,
  value,
  onChange,
  findMyOff,
  onFindMyChange,
  idPrefix,
}: {
  conditions: CatalogCondition[];
  value: string[];
  onChange: (codes: string[]) => void;
  findMyOff: boolean;
  onFindMyChange: (on: boolean) => void;
  idPrefix: string;
}) {
  const byCode = new Map(conditions.map((c) => [c.code, c]));

  return (
    <div className="mt-6 space-y-7">
      {QUESTIONS.map((q) => {
        const options = q.options
          .filter((o) => o.code === null || byCode.has(o.code))
          .map((o) => ({
            code: o.code,
            label: o.label ?? byCode.get(o.code!)?.label ?? o.code!,
            helper: o.code ? byCode.get(o.code)?.helper : null,
          }));
        // Skip a question when the database doesn't know any of its answers yet.
        if (!options.some((o) => o.code !== null)) return null;
        const groupCodes = options.flatMap((o) => (o.code ? [o.code] : []));

        return (
          <fieldset key={q.id}>
            <legend className="text-base font-extrabold tracking-[-0.02em] text-ink">
              {q.title}
            </legend>
            {q.help ? <p className="mt-1 text-xs text-muted-foreground">{q.help}</p> : null}
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {options.map((o) => {
                const checked =
                  o.code === null
                    ? !groupCodes.some((c) => value.includes(c))
                    : value.includes(o.code);
                const id = `${idPrefix}-${q.id}-${o.code ?? "none"}`;
                return (
                  <label
                    key={id}
                    htmlFor={id}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-primary",
                      checked
                        ? "border-ink bg-ink text-paper"
                        : "border-ink/15 bg-paper text-ink hover:border-ink",
                    )}
                  >
                    <input
                      id={id}
                      type={q.kind === "single" ? "radio" : "checkbox"}
                      name={`${idPrefix}-${q.id}`}
                      checked={checked}
                      onChange={() => {
                        if (q.kind === "single") {
                          const rest = value.filter((c) => !groupCodes.includes(c));
                          onChange(o.code ? [...rest, o.code] : rest);
                        } else {
                          onChange(
                            checked ? value.filter((c) => c !== o.code) : [...value, o.code!],
                          );
                        }
                      }}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-5 shrink-0 place-items-center border",
                        q.kind === "single" ? "rounded-full" : "rounded-md",
                        checked ? "border-primary bg-primary text-ink" : "border-ink/30",
                      )}
                    >
                      {checked ? <Check className="size-3" /> : null}
                    </span>
                    <span>{o.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      <fieldset>
        <legend className="text-base font-extrabold tracking-[-0.02em] text-ink">
          Is Find My turned off?
        </legend>
        <p className="mt-1 text-xs text-muted-foreground">
          Required. A phone still signed in to iCloud can't be traded in — on the device go to
          Settings → your name → Find My → Find My iPhone, and turn it off.
        </p>
        <label
          htmlFor={`${idPrefix}-findmy`}
          className={cn(
            "mt-3 flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-primary",
            findMyOff
              ? "border-ink bg-ink text-paper"
              : "border-ink/15 bg-paper text-ink hover:border-ink",
          )}
        >
          <input
            id={`${idPrefix}-findmy`}
            type="checkbox"
            checked={findMyOff}
            onChange={(e) => onFindMyChange(e.target.checked)}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={cn(
              "grid size-5 shrink-0 place-items-center rounded-md border",
              findMyOff ? "border-primary bg-primary text-ink" : "border-ink/30",
            )}
          >
            {findMyOff ? <Check className="size-3" /> : null}
          </span>
          <span>Yes, Find My is off and the device is signed out of iCloud</span>
        </label>
      </fieldset>
    </div>
  );
}
