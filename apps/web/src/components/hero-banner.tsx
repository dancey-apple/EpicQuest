import Image from "next/image";
import type { ReactNode } from "react";
import { avatarSrc, cx } from "./ui";

// Fixed star positions, so the sky doesn't change between renders.
const STARS = [
  [42, 38, 1.4], [96, 92, 1], [150, 24, 1.8], [210, 70, 1], [268, 30, 1.2], [318, 104, 0.9], [372, 52, 1.6],
  [430, 20, 1], [486, 84, 1.3], [538, 40, 0.9], [612, 22, 1.5], [662, 70, 1], [724, 34, 1.2], [770, 96, 1],
  [22, 128, 0.9], [128, 150, 1.1], [246, 136, 0.8], [402, 140, 1], [520, 128, 0.8], [704, 150, 1.1],
] as const;

/**
 * The fallback backdrop, drawn in SVG: a night sky over a citadel, with a
 * glowing portal behind the hero. Used when there's no banner image.
 */
function Backdrop() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 800 320"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
    >
      <defs>
        <linearGradient id="hb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d0b45" />
          <stop offset="0.6" stopColor="#3a1470" />
          <stop offset="1" stopColor="#12082b" />
        </linearGradient>
        <radialGradient id="hb-portal" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f5d0ff" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#c084fc" stopOpacity="0.75" />
          <stop offset="0.7" stopColor="#7e22ce" stopOpacity="0.35" />
          <stop offset="1" stopColor="#7e22ce" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hb-nebula" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff5fa2" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ff5fa2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hb-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#110b26" stopOpacity="0.85" />
          <stop offset="0.55" stopColor="#110b26" stopOpacity="0.15" />
          <stop offset="1" stopColor="#110b26" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="800" height="320" fill="url(#hb-sky)" />
      <ellipse cx="250" cy="70" rx="260" ry="110" fill="url(#hb-nebula)" />
      {STARS.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#f6f3ff" opacity={0.5 + r * 0.25} />
      ))}

      {/* The portal behind the hero. */}
      <circle cx="640" cy="150" r="170" fill="url(#hb-portal)" />
      <circle cx="640" cy="150" r="108" fill="none" stroke="#e9c6ff" strokeOpacity="0.55" strokeWidth="3" />
      <circle cx="640" cy="150" r="128" fill="none" stroke="#c084fc" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 10" />

      {/* Far mountains. */}
      <path d="M0 250 L70 205 L130 232 L210 180 L290 228 L360 196 L430 236 L520 190 L600 232 L680 200 L800 240 V320 H0 Z" fill="#2a1158" />

      {/* The citadel. */}
      <g fill="#1a0a3a">
        <path d="M120 320 V214 h14 v-20 l10 -16 l10 16 v20 h14 v-30 l12 -22 l12 22 v30 h12 v-44 l16 -30 l16 30 v44 h12 v-26 l11 -18 l11 18 v26 h14 v106 Z" />
        <rect x="102" y="236" width="230" height="84" />
      </g>
      <g fill="#fbbf24" opacity="0.85">
        <rect x="198" y="226" width="4" height="8" rx="1" />
        <rect x="218" y="214" width="4" height="9" rx="1" />
        <rect x="240" y="244" width="4" height="8" rx="1" />
        <rect x="168" y="250" width="4" height="7" rx="1" />
        <rect x="286" y="248" width="4" height="7" rx="1" />
      </g>

      {/* Near ridge, darkest. */}
      <path d="M0 286 C120 262 220 300 340 280 C470 258 560 296 680 276 C740 266 780 272 800 278 V320 H0 Z" fill="#0f0624" />

      {/* Darken the left so the title stays readable. */}
      <rect width="800" height="320" fill="url(#hb-shade)" />
    </svg>
  );
}

/**
 * The big banner at the top of Today, in the style of a game's season
 * banner: a scene, a bold title, and the hero standing in a portal.
 */
export function HeroBanner({
  eyebrow,
  title,
  chip,
  avatar,
  color,
  image,
  className,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  chip?: ReactNode;
  avatar: string;
  color: string;
  /** Banner art; the SVG backdrop is used without it. */
  image?: string;
  className?: string;
}) {
  return (
    <section
      className={cx(
        "relative isolate overflow-hidden rounded-3xl ring-1 ring-arcane-400/40 shadow-[0_10px_40px_-12px_rgb(168_85_247/0.55)]",
        className,
      )}
    >
      {image ? (
        <>
          <Image src={image} alt="" fill priority sizes="(min-width: 768px) 900px, 100vw" className="object-cover object-center" />
          {/* Keep the title readable over busy art: darken the left and the bottom edge. */}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-ink-950/90 via-ink-950/45 to-transparent" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink-950/60 to-transparent" />
        </>
      ) : (
        <Backdrop />
      )}
      <div className="relative flex min-h-44 items-center gap-3 p-5 sm:min-h-52 sm:p-7">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-arcane-200 drop-shadow">{eyebrow}</p>
          <h1 className="mt-1 -skew-x-6 font-display text-4xl leading-[0.95] text-white drop-shadow-[0_3px_0_rgb(17_11_38/0.9)] sm:text-6xl">
            {title}
          </h1>
          {chip && <div className="mt-3 flex flex-wrap gap-2">{chip}</div>}
        </div>
        <span
          aria-hidden
          className="grid size-20 shrink-0 place-items-center self-start overflow-hidden rounded-full bg-ink-950/50 text-5xl backdrop-blur-sm sm:mr-6 sm:size-32 sm:self-center sm:text-7xl motion-safe:animate-float"
          style={{ boxShadow: `0 0 0 3px ${color}, 0 0 30px ${color}88` }}
        >
          {avatar.startsWith("r:") ? (
            // eslint-disable-next-line @next/next/no-img-element -- generated per recipe
            <img src={avatarSrc(avatar, 128)} alt="" className="size-full object-cover" />
          ) : (
            avatar
          )}
        </span>
      </div>
    </section>
  );
}

/** A small glassy label on the banner. */
export function BannerChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-950/60 px-2.5 py-1 text-xs font-extrabold sm:px-3 sm:text-sm text-ink-50 ring-1 ring-white/15 backdrop-blur-sm">
      {children}
    </span>
  );
}
