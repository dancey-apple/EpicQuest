"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Glyph } from "./glyph";
import { avatarSrc, cx } from "./ui";

/** A nav icon: an emoji, or a built hero shown as a small round picture. */
function Icon({ icon }: { icon: string }) {
  if (!icon.startsWith("r:")) return <Glyph icon={icon} />;
  // eslint-disable-next-line @next/next/no-img-element -- generated per recipe
  return <img src={avatarSrc(icon, 32)} alt="" className="inline-block size-[1.15em] rounded-full bg-ink-800 object-cover align-middle" />;
}

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  badge?: number;
}

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Bottom tab bar on phones. */
export function BottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-700 bg-ink-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "relative flex flex-col items-center gap-0.5 py-2 text-xs font-bold transition",
                  active ? "text-arcane-300" : "text-ink-400",
                )}
              >
                <span aria-hidden className={cx("text-2xl transition", active && "scale-110 drop-shadow-[0_0_8px_rgb(200_139_255/0.8)]")}>
                  <Icon icon={item.icon} />
                </span>
                {item.label}
                {!!item.badge && <Count n={item.badge} className="absolute right-[calc(50%-1.6rem)] top-1" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Sidebar links on larger screens. */
export function SideNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 font-bold transition",
                  active ? "bg-arcane-500/20 text-arcane-200 ring-1 ring-arcane-500/40" : "text-ink-300 hover:bg-ink-800 hover:text-ink-50",
                )}
              >
                <span aria-hidden className="text-2xl"><Icon icon={item.icon} /></span>
                <span className="flex-1">{item.label}</span>
                {!!item.badge && <Count n={item.badge} />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Count({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cx("grid min-w-5 place-items-center rounded-full bg-glow px-1.5 text-xs font-extrabold text-white", className)}>
      {n > 99 ? "99+" : n}
      <span className="sr-only"> waiting</span>
    </span>
  );
}
