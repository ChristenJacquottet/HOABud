"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { renameWorkspace } from "@/app/(app)/settings/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "./roles";
import type { SettingsWorkspace } from "./types";

export function GeneralSettings({ workspace }: { workspace: SettingsWorkspace }) {
  const [name, setName] = useState(workspace.name);
  const [savedName, setSavedName] = useState(workspace.name);
  const [pending, startTransition] = useTransition();

  // Pick up renames made elsewhere (e.g. another tab) without clobbering edits.
  if (workspace.name !== savedName) {
    setSavedName(workspace.name);
    setName(workspace.name);
  }

  const trimmed = name.trim();
  const dirty = trimmed !== savedName;
  const valid = trimmed.length >= 2 && trimmed.length <= 140;

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!dirty || !valid) return;
    startTransition(async () => {
      const result = await renameWorkspace({ orgId: workspace.id, name: trimmed });
      if (result.ok) {
        setSavedName(trimmed);
        toast.success(result.message ?? "Saved.");
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <form onSubmit={save} className="contents">
          <CardHeader>
            <CardTitle>Workspace</CardTitle>
            <CardDescription>The name your team sees in the sidebar and in invitation emails.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid max-w-md gap-2">
              <Label htmlFor="workspace-name">Workspace name</Label>
              <Input
                id="workspace-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={140}
                aria-invalid={dirty && !valid ? true : undefined}
                autoComplete="organization"
              />
              {dirty && !valid ? (
                <p className="text-xs text-destructive">Use between 2 and 140 characters.</p>
              ) : null}
            </div>
          </CardContent>
          <CardFooter className="justify-end gap-2">
            {dirty ? (
              <Button type="button" variant="ghost" disabled={pending} onClick={() => setName(savedName)}>
                Cancel
              </Button>
            ) : null}
            <Button type="submit" disabled={!dirty || !valid || pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your role</CardTitle>
          <CardDescription>What you can do in {savedName}.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-start gap-3">
          <Badge variant={workspace.role === "member" ? "outline" : "secondary"} className="mt-0.5">
            {ROLE_LABELS[workspace.role]}
          </Badge>
          <p className="text-sm text-muted-foreground">{ROLE_DESCRIPTIONS[workspace.role]}</p>
        </CardContent>
      </Card>
    </div>
  );
}
