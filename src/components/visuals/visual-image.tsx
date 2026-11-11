import Image from "next/image";

/**
 * A screenshot as record media: square and ruled, like the record it belongs to (Pulse's document register).
 * Screenshots come from our auth-checked file route, so Next's optimiser (which fetches anonymously) is skipped.
 */
export function VisualImage({ url, alt, sizes }: { url: string; alt: string; sizes: string }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden border border-pulse-rule bg-muted">
      <Image src={url} alt={alt} fill sizes={sizes} unoptimized className="object-cover object-top" />
    </div>
  );
}
