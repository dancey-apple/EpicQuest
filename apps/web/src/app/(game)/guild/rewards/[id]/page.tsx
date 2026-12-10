import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DomainError, getRewardForEdit } from "@epicquest/core";
import { ConfirmButton } from "@/components/confirm-button";
import { RewardForm } from "@/components/reward-form";
import { Card, PageHeader } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireAdminActor } from "@/server/session";
import { archiveRewardAction, updateRewardAction } from "../../actions";

export const metadata: Metadata = { title: "Edit reward" };

export default async function EditRewardPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireAdminActor();
  const { id } = await params;
  const reward = await getRewardForEdit(getDb(), actor, id).catch((e) => {
    if (e instanceof DomainError) notFound();
    throw e;
  });
  return (
    <>
      <PageHeader title="Edit reward" />
      <RewardForm action={updateRewardAction.bind(null, reward.id)} reward={reward} submitLabel="Save reward" />
      <Card className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-300">Take it out of the shop. Requests already made are unaffected.</p>
        <form action={archiveRewardAction.bind(null, reward.id)}>
          <ConfirmButton message={`Remove “${reward.title}” from the shop?`}>Remove reward</ConfirmButton>
        </form>
      </Card>
    </>
  );
}
