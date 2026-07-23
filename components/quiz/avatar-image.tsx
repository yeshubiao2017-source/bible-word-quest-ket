import type { ReactNode } from "react";
import { avatarOptionFor } from "../../lib/cloud/avatars";

export type AvatarImageProps = Readonly<{
  avatar: string;
  className?: string;
  decorative?: boolean;
  priority?: boolean;
}>;

export function AvatarImage({
  avatar,
  className = "size-14",
  decorative = false,
  priority = false,
}: AvatarImageProps): ReactNode {
  const option = avatarOptionFor(avatar);
  if (!option.imageSrc) {
    return (
      <span
        className={`${className} flex shrink-0 items-center justify-center text-3xl`}
        aria-hidden={decorative || undefined}
        aria-label={decorative ? undefined : option.label}
        role={decorative ? undefined : "img"}
      >
        {option.emoji}
      </span>
    );
  }

  return (
    // The avatar files are already 384 px optimized assets; a plain image keeps
    // the same markup in Vinext, tests, and the Cloudflare Worker runtime.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={option.imageSrc}
      width={384}
      height={384}
      alt={decorative ? "" : option.label}
      aria-hidden={decorative || undefined}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={`${className} shrink-0 rounded-full border-2 border-white object-cover shadow-sm`}
    />
  );
}
