import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DomainError, getTemplateForEdit, guildToday, listMembers } from "@epicquest/core";
import { ConfirmButton } from "@/components/confirm-button";
import { QuestForm } from "@/components/quest-form";
import { Card, PageHeader } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireAdminActor } from "@/server/session";
import { archiveQuestAction, updateQuestAction } from "../../actions";

export const metadata: Metadata = { title: "Edit quest" };

export default async function EditQuestPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireAdminActor();
  const { id } = await params;
  const db = getDb();
  const template = await getTemplateForEdit(db, actor, id).catch((e) => {
    if (e instanceof DomainError) notFound();
    throw e;
  });
  const members = await listMembers(db, actor.guild.id);

  return (
    <>
      <PageHeader title="Edit quest" subtitle="Changes apply from today. Finished quests keep their history." />
      <QuestForm
        action={updateQuestAction.bind(null, template.id)}
        members={members}
        today={guildToday(actor.guild)}
        template={template}
        guildRequiresApproval={actor.guild.requireApproval}
        submitLabel="Save quest"
      />
      <Card className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-300">Retire this quest. It stops appearing, but past completions stay in everyone&rsquo;s history.</p>
        <form action={archiveQuestAction.bind(null, template.id)}>
          <ConfirmButton message={`Remove “${template.title}”?`}>Remove quest</ConfirmButton>
        </form>
      </Card>
    </>
  );
}
