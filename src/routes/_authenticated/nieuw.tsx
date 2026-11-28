import { createFileRoute } from '@tanstack/react-router';
import { pageMeta } from '@/lib/metadata';
import { AutopilotStart } from '@/components/onboarding/AutopilotStart';
import { myAutopilotQuery } from '@/lib/autopilot-queries';
export const Route = createFileRoute('/_authenticated/nieuw')({
  loader: ({ context }) => context.queryClient.ensureQueryData(myAutopilotQuery),
  head: () => pageMeta('Nieuwe automatische winkel | WINSCHOON', 'Start een automatische Winschoon-winkel met één tot drie richtingen.'),
  component: AutopilotStart,
});
