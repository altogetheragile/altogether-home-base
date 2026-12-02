import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { sendToBacklog, sentMessage, sourceLabel } from '@/lib/backlog/send';

export interface DeliverableToSend {
  /** The impact-map deliverable node id (the provenance key is 'deliverable:<id>'). */
  nodeId: string;
  title: string;
  /** Optional full story sentence (As a..., I need..., so that...) for the item body. */
  description?: string;
}

interface SendArgs {
  projectId: string;
  /** The saved impact-map artifact id (provenance source). */
  fromArtifactId: string;
  /** The map's goal, for the source: "Impact Map: <goal>". */
  goal: string;
  deliverables: DeliverableToSend[];
  /** The product-backlog artifact to add the items to (null = the project's ungrouped backlog). */
  backlogArtifactId?: string | null;
}

/** Sends Impact Map deliverables, each as a User Story, through the one send path
 *  (src/lib/backlog/send.ts): anything already sent to the same backlog is skipped. */
export function useSendToBacklog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, fromArtifactId, goal, deliverables, backlogArtifactId }: SendArgs) =>
      sendToBacklog({
        projectId,
        artifactId: fromArtifactId,
        fromType: 'impact-map',
        source: sourceLabel('Impact Map', goal),
        backlogArtifactId,
        items: deliverables.map((d) => ({
          key: `deliverable:${d.nodeId}`,
          title: d.title.trim() || 'Untitled deliverable',
          description: d.description,
          level: 'story' as const,
        })),
      }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['backlog-items'] });
      (result.created > 0 ? toast.success : toast.info)(sentMessage(result));
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Please try again';
      toast.error(`Could not send to the backlog: ${message}`);
    },
  });
}
