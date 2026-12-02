import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { INITIATIVE_EXPLAINED } from "@/components/tools/ToolBar";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useProjects, useProjectMutations } from "@/hooks/useProjects";
import { useProjectArtifactMutations } from "@/hooks/useProjectArtifacts";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Plus, FolderOpen } from "lucide-react";
import { toast } from "sonner";

interface SaveToProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  artifactType: string;
  artifactName: string;
  artifactDescription?: string;
  artifactData: any;
  preselectedProjectId?: string;
  onSaveComplete?: (projectId: string, artifactId: string) => void;
}

export const SaveToProjectDialog = ({
  open,
  onOpenChange,
  artifactType,
  artifactName,
  artifactDescription,
  artifactData,
  preselectedProjectId,
  onSaveComplete,
}: SaveToProjectDialogProps) => {
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(preselectedProjectId || "");
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDescription, setNewProjectDescription] = useState("");
  const [newProjectColor, setNewProjectColor] = useState("#3B82F6");
  // Opened from inside an initiative, the dialog saves there unless asked to choose
  const [choosing, setChoosing] = useState(!preselectedProjectId);

  const { data: projects, isLoading: projectsLoading } = useProjects();
  const { createProject } = useProjectMutations();
  const { createArtifact } = useProjectArtifactMutations();

  const resetForm = () => {
    setMode("existing");
    setSelectedProjectId(preselectedProjectId || "");
    setChoosing(!preselectedProjectId);
    setNewProjectName("");
    setNewProjectDescription("");
    setNewProjectColor("#3B82F6");
  };

  useEffect(() => {
    if (open) resetForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, preselectedProjectId]);

  const homeProject = preselectedProjectId
    ? projects?.find((p) => p.id === preselectedProjectId)
    : undefined;
  const savingHome = Boolean(homeProject) && !choosing;

  const handleSave = async () => {
    try {
      let projectId = selectedProjectId;

      // Create new initiative if needed
      if (mode === "new") {
        if (!newProjectName.trim()) {
          toast.error("Please enter an initiative name");
          return;
        }

        const newProject = await createProject.mutateAsync({
          name: newProjectName,
          description: newProjectDescription || undefined,
          color_theme: newProjectColor,
        });
        projectId = newProject.id;
      }

      if (!projectId) {
        toast.error("Please select an initiative");
        return;
      }

      // Product backlogs live in the relational backlog_items table (the single
      // source). Write the draft items there so they appear in the project's backlog.
      if (artifactType === 'product-backlog') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const items: any[] = (artifactData?.items as any[]) ?? [];
        if (items.length > 0) {
          const { data: { user } } = await supabase.auth.getUser();
          // Fresh ids, so the same draft saved twice makes two sets of rows, and each child keeps
          // its parent: Epics, Features and Stories arrive as the tree they were.
          const newId = new Map<string, string>(items.map((it) => [it.id, crypto.randomUUID()]));
          const rows = items.map((it, index) => ({
            id: newId.get(it.id),
            parent_item_id: it.parent_item_id ? newId.get(it.parent_item_id) ?? null : null,
            project_id: projectId,
            title: it.title,
            description: it.description ?? null,
            acceptance_criteria: it.acceptance_criteria ?? null,
            priority: it.priority ?? 'medium',
            status: it.status ?? 'idea',
            source: it.source ?? null,
            tags: it.tags ?? null,
            target_release: it.target_release ?? null,
            estimated_value: it.estimated_value ?? null,
            estimated_effort: it.estimated_effort ?? null,
            item_type: it.item_type ?? 'story',
            backlog_position: index,
            created_by: user?.id ?? null,
          }));
          const { error: rowsError } = await supabase.from('backlog_items').insert(rows);
          if (rowsError) throw rowsError;
        }
      }

      // Create artifact (pointer / metadata; backlog data lives relationally)
      const artifact = await createArtifact.mutateAsync({
        project_id: projectId,
        artifact_type: artifactType,
        name: artifactName,
        description: artifactDescription,
        data: artifactData,
      });
      // Close dialog and reset form
      onOpenChange(false);
      resetForm();

      // Notify parent after cleanup
      onSaveComplete?.(projectId, artifact.id);
      
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save to initiative");
    }
  };

  const isLoading = createProject.isPending || createArtifact.isPending;
  const canSave = mode === "new" ? newProjectName.trim() : selectedProjectId;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Save to Initiative</DialogTitle>
          <DialogDescription>
            {savingHome
              ? "This saves into the initiative you opened it from."
              : `Choose an existing initiative or create a new one to save your ${artifactType}.`}
            <span className="mt-1 block text-xs">{INITIATIVE_EXPLAINED}</span>
          </DialogDescription>
        </DialogHeader>

        {/* DialogContent is a grid: without min-w-0 its one column grows to the longest
            untruncated line, and the cards and buttons spill past the dialog's edge */}
        {savingHome && homeProject ? (
          <div className="space-y-3 py-4 min-w-0">
            <div className="flex items-center gap-2 p-3 rounded-md border border-primary bg-primary/5 min-w-0">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: homeProject.color_theme || "#3B82F6" }}
              />
              <p className="font-medium text-sm truncate">{homeProject.name}</p>
            </div>
            <Button variant="link" className="h-auto p-0" onClick={() => setChoosing(true)}>
              Choose another initiative
            </Button>
          </div>
        ) : (
        <div className="space-y-4 py-4 min-w-0">
          <RadioGroup value={mode} onValueChange={(value) => setMode(value as "existing" | "new")}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="existing" id="existing" />
              <Label htmlFor="existing" className="flex items-center gap-2 cursor-pointer">
                <FolderOpen className="h-4 w-4" />
                Save to existing initiative
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="new" id="new" />
              <Label htmlFor="new" className="flex items-center gap-2 cursor-pointer">
                <Plus className="h-4 w-4" />
                Create new initiative
              </Label>
            </div>
          </RadioGroup>

          {mode === "existing" && (
            <div className="space-y-2">
              <Label>Select Initiative</Label>
              {projectsLoading ? (
                <div className="flex items-center justify-center p-4">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : projects && projects.length > 0 ? (
                <div className="max-h-[200px] overflow-y-auto border rounded-md">
                  <div className="p-2 space-y-2">
                    {projects.map((project) => (
                      <button
                        type="button"
                        key={project.id}
                        aria-pressed={selectedProjectId === project.id}
                        className={`w-full text-left p-3 rounded-md border cursor-pointer transition-colors ${
                          selectedProjectId === project.id
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                        }`}
                        onClick={() => setSelectedProjectId(project.id)}
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: project.color_theme || "#3B82F6" }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{project.name}</p>
                            {project.description && (
                              <p className="text-xs text-muted-foreground truncate">
                                {project.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center p-4">
                  No initiatives found. Create a new one instead.
                </p>
              )}
            </div>
          )}

          {mode === "new" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="project-name">Initiative Name *</Label>
                <Input
                  id="project-name"
                  placeholder="My Initiative"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="project-description">Description</Label>
                <Textarea
                  id="project-description"
                  placeholder="Optional description..."
                  value={newProjectDescription}
                  onChange={(e) => setNewProjectDescription(e.target.value)}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="project-color">Color Theme</Label>
                <div className="flex gap-2">
                  {["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"].map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        newProjectColor === color ? "border-foreground scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setNewProjectColor(color)}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!canSave || isLoading}>
            {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save to Initiative
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
