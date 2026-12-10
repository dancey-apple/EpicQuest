import type { Reward } from "@epicquest/db";
import { REWARD_ICONS } from "@epicquest/shared";
import type { FormState } from "@/server/actions";
import type { RewardPreset } from "@/lib/presets";
import { ActionForm, Field, FormError, Input, SubmitButton, Textarea } from "./forms";
import { EmojiPicker } from "./pickers";
import { Card } from "./ui";

export function RewardForm({
  action,
  reward,
  preset,
  submitLabel,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  reward?: Reward;
  preset?: RewardPreset;
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} className="flex flex-col gap-5">
      <Card className="flex flex-col gap-5">
        <Field name="title" label="Reward">
          <Input name="title" defaultValue={reward?.title ?? preset?.title} required maxLength={80} placeholder="Pick dessert" />
        </Field>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-ink-200">Picture</span>
          <EmojiPicker name="icon" options={REWARD_ICONS} defaultValue={reward?.icon ?? preset?.icon} label="Reward picture" />
        </div>
        <Field name="description" label="Details (optional)">
          <Textarea name="description" defaultValue={reward?.description ?? ""} maxLength={300} rows={2} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field name="cost" label="🪙 Cost in gold">
            <Input name="cost" type="number" inputMode="numeric" min={1} defaultValue={reward?.cost ?? preset?.cost ?? 25} required />
          </Field>
          <Field name="stock" label="How many? (optional)" hint="Leave blank for unlimited.">
            <Input name="stock" type="number" inputMode="numeric" min={0} defaultValue={reward?.stock ?? ""} />
          </Field>
        </div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="requiresApproval"
            defaultChecked={reward?.requiresApproval ?? true}
            className="mt-1 size-5 accent-arcane-500"
          />
          <span>
            <span className="block font-bold">A grown-up hands it over</span>
            <span className="text-sm text-ink-300">
              Purchases wait in Approvals until you mark them handed over. Untick for rewards that need nothing from you.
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
