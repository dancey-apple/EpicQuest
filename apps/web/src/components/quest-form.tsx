import type { QuestTemplate } from "@epicquest/db";
import {
  ASSIGNMENT_MODE_LABELS,
  ASSIGNMENT_MODES,
  maskToWeekdays,
  QUEST_ICONS,
  TIME_OF_DAY_ICONS,
  TIME_OF_DAY_LABELS,
  TIMES_OF_DAY,
  WEEKDAY_LABELS,
  type DateString,
} from "@epicquest/shared";
import type { FormState } from "@/server/actions";
import type { QuestPreset } from "@/lib/presets";
import { ActionForm, Field, FieldSet, FormError, Input, Select, SubmitButton, Textarea } from "./forms";
import { EmojiPicker, MemberPicker, type PickableMember } from "./pickers";
import { Card } from "./ui";

const SCHEDULE_OPTIONS = [
  { value: "daily", label: "Every day" },
  { value: "weekly", label: "Some days" },
  { value: "once", label: "Just once" },
] as const;

const chip =
  "cursor-pointer rounded-full bg-ink-800 px-3 py-1.5 font-bold ring-1 ring-ink-700 transition has-checked:bg-arcane-500/25 has-checked:ring-2 has-checked:ring-arcane-400 has-focus-visible:outline-3 has-focus-visible:outline-arcane-400";

/**
 * Create or edit a quest. Sections that only apply to some choices (weekdays,
 * end date, who does it) hide themselves with CSS based on the checked radio.
 */
export function QuestForm({
  action,
  members,
  today,
  template,
  preset,
  guildRequiresApproval,
  submitLabel,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  members: PickableMember[];
  today: DateString;
  template?: QuestTemplate;
  preset?: QuestPreset;
  guildRequiresApproval: boolean;
  submitLabel: string;
}) {
  const t = template;
  const scheduleType = t?.scheduleType ?? "daily";
  const weekdays = t ? maskToWeekdays(t.weekdays) : [1, 2, 3, 4, 5];
  const mode = t?.assignmentMode ?? "assigned";
  const approval = t?.requireApproval === true ? "yes" : t?.requireApproval === false ? "no" : "";
  // With one member, default to them so quick setup is one less tap.
  const assignees = t?.assigneeIds ?? (members.length === 1 ? [members[0]!.id] : []);

  return (
    <ActionForm action={action} className="group/quest flex flex-col gap-5">
      <Card className="flex flex-col gap-5">
        <Field name="title" label="Quest name">
          <Input name="title" defaultValue={t?.title ?? preset?.title} required maxLength={80} placeholder="Make your bed" />
        </Field>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-ink-200">Picture</span>
          <EmojiPicker name="icon" options={QUEST_ICONS} defaultValue={t?.icon ?? preset?.icon} label="Quest picture" />
        </div>
        <Field name="description" label="Details (optional)" hint="Kids who can't read yet will just see the picture and name.">
          <Textarea name="description" defaultValue={t?.description ?? ""} maxLength={500} rows={2} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field name="xp" label="⭐ XP" hint="Levels up the hero.">
            <Input name="xp" type="number" inputMode="numeric" min={0} max={1000} defaultValue={t?.xp ?? preset?.xp ?? 10} required />
          </Field>
          <Field name="gold" label="🪙 Gold" hint="Spent in the shop.">
            <Input name="gold" type="number" inputMode="numeric" min={0} max={1000} defaultValue={t?.gold ?? preset?.gold ?? 2} required />
          </Field>
        </div>
      </Card>

      <Card className="flex flex-col gap-5">
        <FieldSet name="scheduleType" legend="How often?">
          <div className="flex flex-wrap gap-2">
            {SCHEDULE_OPTIONS.map((o) => (
              <label key={o.value} className={chip}>
                <input type="radio" name="scheduleType" value={o.value} defaultChecked={scheduleType === o.value} className="sr-only" />
                {o.label}
              </label>
            ))}
          </div>
        </FieldSet>
        <div className="hidden group-has-[[value=weekly]:checked]/quest:block">
          <FieldSet name="weekdays" legend="On which days?">
            <div className="flex flex-wrap gap-2">
              {WEEKDAY_LABELS.map((label, day) => (
                <label key={label} className={chip}>
                  <input type="checkbox" name="weekdays" value={day} defaultChecked={weekdays.includes(day)} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
          </FieldSet>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="startDate" label={<><span className="group-has-[[value=once]:checked]/quest:hidden">Starts on</span><span className="hidden group-has-[[value=once]:checked]/quest:inline">On</span></>}>
            <Input name="startDate" type="date" defaultValue={t?.startDate ?? today} required />
          </Field>
          <Field name="endDate" label="Ends on (optional)" className="group-has-[[value=once]:checked]/quest:hidden">
            <Input name="endDate" type="date" defaultValue={t?.endDate ?? ""} />
          </Field>
        </div>
        <FieldSet name="timeOfDay" legend="When in the day?">
          <div className="flex flex-wrap gap-2">
            {TIMES_OF_DAY.map((time) => (
              <label key={time} className={chip}>
                <input type="radio" name="timeOfDay" value={time} defaultChecked={(t?.timeOfDay ?? preset?.timeOfDay ?? "anytime") === time} className="sr-only" />
                <span aria-hidden>{TIME_OF_DAY_ICONS[time]}</span> {TIME_OF_DAY_LABELS[time]}
              </label>
            ))}
          </div>
        </FieldSet>
      </Card>

      <Card className="flex flex-col gap-5">
        <FieldSet name="assignmentMode" legend="Who does it?">
          <div className="flex flex-wrap gap-2">
            {ASSIGNMENT_MODES.map((m) => (
              <label key={m} className={chip}>
                <input type="radio" name="assignmentMode" value={m} defaultChecked={mode === m} className="sr-only" />
                {ASSIGNMENT_MODE_LABELS[m]}
              </label>
            ))}
          </div>
          <p className="text-sm text-ink-400">
            <span className="group-has-[[value=assigned]:checked]/quest:inline hidden">Everyone you pick gets their own copy.</span>
            <span className="group-has-[[value=rotating]:checked]/quest:inline hidden">One person each time, taking turns in order.</span>
            <span className="group-has-[[value=open]:checked]/quest:inline hidden">One copy each time. Whoever claims it first does it.</span>
          </p>
        </FieldSet>
        <FieldSet name="assigneeIds" legend="Pick adventurers" className="group-has-[[value=open]:checked]/quest:hidden">
          <MemberPicker name="assigneeIds" members={members} defaultValue={assignees} />
        </FieldSet>
        <Field name="requireApproval" label="Needs a grown-up to approve?">
          <Select name="requireApproval" defaultValue={approval}>
            <option value="">Guild default ({guildRequiresApproval ? "yes" : "no"})</option>
            <option value="yes">Yes, check it first</option>
            <option value="no">No, pay out right away</option>
          </Select>
        </Field>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="requirePhoto" defaultChecked={t?.requirePhoto ?? false} className="mt-1 size-5 accent-arcane-500" />
          <span>
            <span className="block font-bold">📷 Ask for a photo</span>
            <span className="text-sm text-ink-300">
              When the quest is checked before paying out, the adventurer snaps a photo to show it&rsquo;s done. Photos stay in
              the guild and are deleted after 30 days.
            </span>
          </span>
        </label>
      </Card>

      <FormError />
      <SubmitButton size="lg" className="self-start" pendingText="Saving…">
        {submitLabel}
      </SubmitButton>
    </ActionForm>
  );
}
