import { cx } from "./ui";

/** A grid of emoji radio buttons. Works without JavaScript. */
export function EmojiPicker({
  name,
  options,
  defaultValue,
  label,
}: {
  name: string;
  options: readonly string[];
  defaultValue?: string;
  label: string;
}) {
  const selected = defaultValue && options.includes(defaultValue) ? defaultValue : options[0];
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((emoji) => (
        <label
          key={emoji}
          className="grid size-12 cursor-pointer place-items-center rounded-xl bg-ink-800 text-2xl ring-1 ring-ink-700 transition hover:bg-ink-700 has-checked:bg-arcane-500/30 has-checked:ring-2 has-checked:ring-arcane-400 has-focus-visible:outline-3 has-focus-visible:outline-arcane-400"
        >
          <input type="radio" name={name} value={emoji} defaultChecked={emoji === selected} className="sr-only" />
          {emoji}
        </label>
      ))}
    </div>
  );
}

export function ColorPicker({ name, options, defaultValue }: { name: string; options: readonly string[]; defaultValue?: string }) {
  const selected = defaultValue && options.includes(defaultValue) ? defaultValue : options[0];
  return (
    <div role="radiogroup" aria-label="Color" className="flex flex-wrap gap-2">
      {options.map((color) => (
        <label
          key={color}
          className="size-9 cursor-pointer rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-ink-900 transition has-checked:ring-white has-focus-visible:ring-arcane-300"
          style={{ backgroundColor: color }}
        >
          <input type="radio" name={name} value={color} defaultChecked={color === selected} className="sr-only" aria-label={color} />
        </label>
      ))}
    </div>
  );
}

export interface PickableMember {
  id: string;
  displayName: string;
  avatar: string;
  color: string;
}

/** Checkboxes (or radios) of members shown as avatar chips. */
export function MemberPicker({
  name,
  members,
  defaultValue = [],
  multiple = true,
}: {
  name: string;
  members: PickableMember[];
  defaultValue?: string[];
  multiple?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {members.map((m) => (
        <label
          key={m.id}
          className={cx(
            "flex cursor-pointer items-center gap-2 rounded-full bg-ink-800 py-1 pl-1 pr-3 font-bold ring-1 ring-ink-700 transition",
            "has-checked:bg-arcane-500/25 has-checked:ring-2 has-checked:ring-arcane-400 has-focus-visible:outline-3 has-focus-visible:outline-arcane-400",
          )}
        >
          <input
            type={multiple ? "checkbox" : "radio"}
            name={name}
            value={m.id}
            defaultChecked={defaultValue.includes(m.id)}
            className="sr-only"
          />
          <span className="grid size-8 place-items-center rounded-full bg-ink-900 text-lg" style={{ boxShadow: `0 0 0 2px ${m.color}` }} aria-hidden>
            {m.avatar}
          </span>
          {m.displayName}
        </label>
      ))}
    </div>
  );
}
