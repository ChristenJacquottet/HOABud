"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { renameWorkspace } from "@/app/(app)/settings/actions";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "./roles";
import type { SettingsWorkspace } from "./types";

export function GeneralSettings({ workspace }: { workspace: SettingsWorkspace }) {
  const router = useRouter();
  const [name, setName] = useState(workspace.name);
  const [savedName, setSavedName] = useState(workspace.name);
  const [pending, startTransition] = useTransition();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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
    <div className="flex flex-col gap-5">
      <Card>
        <form onSubmit={save} className="contents">
          <CardHeader>
            <CardTitle className="text-[22px]">Workspace</CardTitle>
            <CardDescription>The name your team sees in the sidebar and in invitation emails.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid max-w-[460px] gap-1.5">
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
                <p className="text-sm font-bold text-foreground">Use between 2 and 140 characters.</p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button type="submit" size="sm" disabled={!dirty || !valid || pending}>
                {pending ? "Saving…" : "Save"}
              </Button>
              {dirty ? (
                <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => setName(savedName)}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </CardContent>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[22px]">Your role</CardTitle>
          <CardDescription>What you can do in {savedName}.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2.5">
          <Badge variant={workspace.role === "owner" ? "default" : "info"}>
            <span className="size-[7px] rounded-full bg-[#152232]" aria-hidden="true" />
            {ROLE_LABELS[workspace.role]}
          </Badge>
          <p className="text-[15px] font-bold">{ROLE_DESCRIPTIONS[workspace.role]}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[22px]">Delete your account</CardTitle>
          <CardDescription>
            Permanently remove your HOA Bud sign-in (including linked Facebook, Apple, Microsoft, or Google login),
            profile, personal conversations, and any workspace where you are the only member.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm font-medium text-muted-foreground">
            If you are the sole owner of a shared workspace with other team members, transfer ownership or remove
            teammates in Settings &rarr; Team first. See our{" "}
            <Link href="/data-deletion" className="font-extrabold text-foreground underline underline-offset-4">
              Data Deletion instructions
            </Link>{" "}
            for full details.
          </p>
          <div>
            <AlertDialog
              open={deleteDialogOpen}
              onOpenChange={(open) => {
                setDeleteDialogOpen(open);
                if (!open) {
                  setConfirmPhrase("");
                  setDeleteError(null);
                }
              }}
            >
              <AlertDialogTrigger asChild>
                <Button type="button" variant="destructive" size="sm">
                  <Trash2 className="size-4" aria-hidden="true" />
                  Delete account
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete your HOA Bud account?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes your account, linked social logins, personal chats, and any workspace
                    where you are the only member (including its uploaded PDFs). This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="grid gap-1.5">
                  <Label htmlFor="delete-account-confirm">
                    Type <strong className="font-mono">DELETE</strong> to confirm
                  </Label>
                  <Input
                    id="delete-account-confirm"
                    value={confirmPhrase}
                    onChange={(event) => setConfirmPhrase(event.target.value)}
                    placeholder="DELETE"
                    autoComplete="off"
                    disabled={deletingAccount}
                  />
                </div>

                {deleteError ? (
                  <p
                    role="alert"
                    className="rounded-lg border-[3px] border-border bg-destructive px-3.5 py-2.5 text-sm font-bold text-destructive-foreground"
                  >
                    {deleteError}
                  </p>
                ) : null}

                <AlertDialogFooter>
                  <AlertDialogCancel disabled={deletingAccount}>Cancel</AlertDialogCancel>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={deletingAccount || confirmPhrase.trim() !== "DELETE"}
                    onClick={async () => {
                      setDeleteError(null);
                      setDeletingAccount(true);
                      try {
                        const response = await fetch("/api/account/delete", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ confirmPhrase: confirmPhrase.trim() })
                        });
                        const payload = (await response.json().catch(() => ({}))) as {
                          deleted?: boolean;
                          error?: string;
                        };
                        if (!response.ok || !payload.deleted) {
                          setDeleteError(payload.error ?? "Could not delete your account right now.");
                          setDeletingAccount(false);
                          return;
                        }
                        toast.success("Your HOA Bud account has been permanently deleted.");
                        setDeleteDialogOpen(false);
                        router.replace("/login");
                        router.refresh();
                      } catch {
                        setDeleteError("Network error while deleting your account. Please try again.");
                        setDeletingAccount(false);
                      }
                    }}
                  >
                    {deletingAccount ? "Deleting…" : "Permanently delete account"}
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
