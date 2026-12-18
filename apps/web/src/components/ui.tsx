import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Glyph } from "./glyph";

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success" | "gold";
type Size = "sm" | "md" | "lg" | "xl";

const variants: Record<Variant, string> = {
  primary:
    "bg-arcane-500 text-white shadow-lg shadow-arcane-700/40 hover:bg-arcane-400 active:bg-arcane-600",
  secondary: "bg-ink-800 text-ink-100 ring-1 ring-ink-600 hover:bg-ink-700",
  ghost: "text-ink-200 hover:bg-ink-800 hover:text-ink-50",
  danger: "bg-danger-500/15 text-danger-400 ring-1 ring-danger-500/40 hover:bg-danger-500/25",
  success: "bg-success-500 text-ink-950 shadow-lg shadow-success-500/30 hover:bg-success-400",
  gold: "bg-gold-400 text-ink-950 shadow-lg shadow-gold-500/30 hover:bg-gold-300",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm gap-1.5 rounded-lg",
  md: "h-11 px-4 text-base gap-2 rounded-xl",
  lg: "h-13 px-6 text-lg gap-2 rounded-2xl",
  xl: "h-16 px-8 text-2xl gap-3 rounded-2xl",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string): string {
  return cx(
    "inline-flex select-none items-center justify-center font-bold transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    sizes[size],
    extra,
  );
}

export function Button({
  variant,
  size,
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cx("rounded-2xl bg-ink-900/80 p-4 ring-1 ring-ink-700/70 backdrop-blur sm:p-5", className)}
      {...props}
    />
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-4xl tracking-wide text-arcane-200 sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-300">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cx("mb-3 text-lg font-extrabold text-ink-100", className)}>{children}</h2>;
}

/** The image URL for a built hero ("r:…" recipe). */
export function avatarSrc(recipe: string, px: number, crop: "head" | "bust" = "head"): string {
  // Round to a few sizes so the same picture is reused (and cached) everywhere.
  const s = px <= 40 ? 96 : px <= 72 ? 160 : px <= 140 ? 288 : 512;
  return `/api/avatar/${encodeURIComponent(recipe)}?s=${s}&c=${crop}`;
}

export function Avatar({
  avatar,
  color,
  size = "md",
  className,
}: {
  avatar: string;
  color: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const dims = { sm: "size-8 text-lg", md: "size-11 text-2xl", lg: "size-16 text-4xl", xl: "size-28 text-7xl" }[size];
  const px = { sm: 32, md: 44, lg: 64, xl: 112 }[size];
  const built = avatar.startsWith("r:");
  return (
    <span
      aria-hidden
      className={cx("inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-ink-800", dims, className)}
      style={{ boxShadow: `0 0 0 3px ${color}, 0 0 18px ${color}55` }}
    >
      {built ? (
        // eslint-disable-next-line @next/next/no-img-element -- generated per recipe, already sized
        <img src={avatarSrc(avatar, px)} alt="" className="size-full object-cover" loading="lazy" decoding="async" />
      ) : (
        avatar
      )}
    </span>
  );
}

export function XpChip({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full bg-xp-400/15 px-2 py-0.5 text-sm font-bold text-xp-300", className)}>
      <span aria-hidden><Glyph icon="⭐" /></span>
      {value} <span className="sr-only">XP</span>
      <span aria-hidden className="text-xs opacity-80">XP</span>
    </span>
  );
}

export function GoldChip({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full bg-gold-400/15 px-2 py-0.5 text-sm font-bold text-gold-300", className)}>
      <span aria-hidden><Glyph icon="🪙" /></span>
      {value} <span className="sr-only">gold</span>
    </span>
  );
}

export function Badge({ children, tone = "default", className }: { children: ReactNode; tone?: "default" | "success" | "warning" | "danger" | "arcane"; className?: string }) {
  const tones = {
    default: "bg-ink-700 text-ink-200",
    success: "bg-success-500/15 text-success-400",
    warning: "bg-gold-400/15 text-gold-300",
    danger: "bg-danger-500/15 text-danger-400",
    arcane: "bg-arcane-500/20 text-arcane-300",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold", tones[tone], className)}>{children}</span>;
}

export function ProgressBar({
  value,
  max,
  tone = "xp",
  label,
  className,
}: {
  value: number;
  max: number;
  tone?: "xp" | "success" | "gold";
  label: string;
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const fill = { xp: "from-xp-400 to-arcane-400", success: "from-success-500 to-success-400", gold: "from-gold-500 to-gold-300" }[tone];
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cx("h-3 overflow-hidden rounded-full bg-ink-800 ring-1 ring-ink-700", className)}
    >
      <div className={cx("h-full rounded-full bg-gradient-to-r transition-[width] duration-700", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-ink-700 px-6 py-10 text-center">
      <span aria-hidden className="animate-float text-5xl"><Glyph icon={icon} /></span>
      <p className="text-lg font-extrabold text-ink-100">{title}</p>
      {children && <div className="max-w-md text-ink-300">{children}</div>}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl bg-ink-950/70 px-3 py-2.5 text-ink-50 ring-1 ring-ink-600 placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-arcane-400 aria-invalid:ring-danger-400";
