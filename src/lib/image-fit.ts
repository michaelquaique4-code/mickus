/** Apple's official product shots are transparent colour line-ups: show them whole, with breathing room. */
export const isStudioImage = (url: string | null | undefined) =>
  !!url && url.startsWith("/catalogue/apple/");

/** Tailwind classes for an <img> that fills its box: studio shots are contained, photos are cropped to fill. */
export const imageFit = (url: string | null | undefined, padding = "p-4") =>
  isStudioImage(url) ? `object-contain ${padding}` : "object-cover";
