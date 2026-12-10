import { ButtonLink, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-4 py-20">
      <EmptyState icon="🗺️" title="This path leads nowhere">
        <p>The page you were looking for isn&rsquo;t on the map.</p>
        <ButtonLink href="/" className="mt-4">
          Return to town
        </ButtonLink>
      </EmptyState>
    </main>
  );
}
