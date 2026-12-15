"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Archive, MoreHorizontal, Pencil, Plus, RotateCcw, Upload } from "lucide-react";
import {
  archiveProperty,
  createProperty,
  openCommunityDocuments,
  restoreProperty,
  updateProperty
} from "@/app/(app)/settings/actions";
import { Bud } from "@/components/bud";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SettingsCommunity } from "./types";

type DialogState = { mode: "create" } | { mode: "edit"; community: SettingsCommunity } | null;

function documentLabel(count: number) {
  return `${count} ${count === 1 ? "document" : "documents"}`;
}

export function CommunitiesSettings({ orgId, communities }: { orgId: string; communities: SettingsCommunity[] }) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const [archiveTarget, setArchiveTarget] = useState<SettingsCommunity | null>(null);
  const [firstCommunity, setFirstCommunity] = useState<{ id: string; name: string } | null>(null);
  const [archiving, startArchive] = useTransition();
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [, startRestore] = useTransition();
  const [opening, startOpen] = useTransition();

  const active = communities.filter((community) => !community.archived);
  const archived = communities.filter((community) => community.archived);

  function openDocuments(propertyId: string) {
    startOpen(async () => {
      const result = await openCommunityDocuments(propertyId);
      if (result && !result.ok) toast.error(result.error);
    });
  }

  function confirmArchive() {
    if (!archiveTarget) return;
    const target = archiveTarget;
    startArchive(async () => {
      const result = await archiveProperty(target.id);
      if (result.ok) {
        toast.success(result.message ?? "Community archived.");
        setArchiveTarget(null);
        if (firstCommunity?.id === target.id) setFirstCommunity(null);
      } else {
        toast.error(result.error);
      }
    });
  }

  function restore(community: SettingsCommunity) {
    setRestoringId(community.id);
    startRestore(async () => {
      const result = await restoreProperty(community.id);
      setRestoringId(null);
      if (result.ok) toast.success(result.message ?? "Community restored.");
      else toast.error(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {firstCommunity ? (
        <Card className="bg-[var(--bb-green)] text-[#152232]">
          <CardHeader>
            <CardTitle className="text-[22px]">{firstCommunity.name} is ready</CardTitle>
            <CardDescription className="text-[#152232]/90">
              Upload its CC&amp;Rs, bylaws and rules so your team can start asking questions.
            </CardDescription>
            <CardAction className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setFirstCommunity(null)}>
                Later
              </Button>
              <Button size="sm" onClick={() => openDocuments(firstCommunity.id)} disabled={opening}>
                <Upload aria-hidden="true" />
                {opening ? "Opening…" : "Upload documents"}
              </Button>
            </CardAction>
          </CardHeader>
        </Card>
      ) : null}

      <Card className={active.length ? "gap-0 pb-0" : undefined}>
        <CardHeader className={active.length ? "pb-4" : undefined}>
          <CardTitle className="text-[22px]">Communities</CardTitle>
          <CardDescription>Each community (HOA) keeps its own documents and chats.</CardDescription>
          {active.length ? (
            <CardAction>
              <Button size="sm" onClick={() => setDialog({ mode: "create" })}>
                <Plus aria-hidden="true" />
                Add community
              </Button>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardContent className={active.length ? "px-0" : undefined}>
          {active.length ? (
            <>
              {/* Desktop table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Documents</TableHead>
                      <TableHead>Added</TableHead>
                      <TableHead className="w-14">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {active.map((community) => (
                      <TableRow key={community.id}>
                        <TableCell className="max-w-72">
                          <div className="truncate font-extrabold">{community.name}</div>
                          {community.location ? (
                            <div className="truncate text-[13.5px] text-muted-foreground">{community.location}</div>
                          ) : null}
                        </TableCell>
                        <TableCell className="max-w-60 truncate">{community.contactEmail ?? "—"}</TableCell>
                        <TableCell className="font-bold tabular-nums">{community.documentCount}</TableCell>
                        <TableCell>{community.createdAt}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="icon-sm" aria-label={`Actions for ${community.name}`}>
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onSelect={() => setDialog({ mode: "edit", community })}>
                                <Pencil aria-hidden="true" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => openDocuments(community.id)} disabled={opening}>
                                <Upload aria-hidden="true" />
                                Upload documents
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" onSelect={() => setArchiveTarget(community)}>
                                <Archive aria-hidden="true" />
                                Archive
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile cards */}
              <div className="divide-y-[3px] divide-border border-t-[3px] border-border md:hidden">
                {active.map((community) => (
                  <div key={community.id} className="flex flex-col gap-2 px-4 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <b className="block truncate text-base font-extrabold">{community.name}</b>
                        {community.location ? (
                          <small className="block truncate text-sm text-muted-foreground">{community.location}</small>
                        ) : null}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="icon-sm" aria-label={`Actions for ${community.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onSelect={() => setDialog({ mode: "edit", community })}>
                            <Pencil aria-hidden="true" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => openDocuments(community.id)} disabled={opening}>
                            <Upload aria-hidden="true" />
                            Upload documents
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setArchiveTarget(community)}>
                            <Archive aria-hidden="true" />
                            Archive
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <dl className="grid grid-cols-[90px_minmax(0,1fr)] gap-y-1 text-sm">
                      <dt className="text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">
                        Contact
                      </dt>
                      <dd className="truncate">{community.contactEmail ?? "—"}</dd>
                      <dt className="text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">
                        Documents
                      </dt>
                      <dd className="tabular-nums">{community.documentCount}</dd>
                      <dt className="text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">
                        Added
                      </dt>
                      <dd>{community.createdAt}</dd>
                    </dl>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center rounded-lg border-[3px] border-dashed border-border px-6 py-10 text-center">
              <div className="mb-3 w-24">
                <Bud mood="wave" className="w-full" />
              </div>
              <h3 className="text-lg font-black">No communities yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Add the HOA you manage, then upload its governing documents.
              </p>
              <Button className="mt-4" size="sm" onClick={() => setDialog({ mode: "create" })}>
                <Plus aria-hidden="true" />
                Add community
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {archived.length ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-[22px]">Archived</CardTitle>
            <CardDescription>
              Hidden from the sidebar. Documents are kept; restore a community to use it again.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {archived.map((community) => (
              <div
                key={community.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-[3px] border-border bg-background px-3.5 py-3"
              >
                <div className="min-w-0">
                  <b className="block truncate font-extrabold">{community.name}</b>
                  <small className="block text-sm text-muted-foreground">{documentLabel(community.documentCount)}</small>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => restore(community)}
                  disabled={restoringId === community.id}
                >
                  <RotateCcw aria-hidden="true" />
                  {restoringId === community.id ? "Restoring…" : "Restore"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <CommunityDialog
        key={dialog?.mode === "edit" ? dialog.community.id : (dialog?.mode ?? "closed")}
        state={dialog}
        orgId={orgId}
        onClose={() => setDialog(null)}
        onCreated={(created) => {
          if (!active.length) setFirstCommunity(created);
          else
            toast.success(`${created.name} added.`, {
              action: { label: "Upload documents", onClick: () => openDocuments(created.id) }
            });
        }}
      />

      <AlertDialog open={archiveTarget !== null} onOpenChange={(open) => !open && !archiving && setArchiveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {archiveTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It disappears from the community switcher and nobody can ask questions about it.{" "}
              {archiveTarget?.documentCount === 1
                ? "Its document is kept"
                : `Its ${archiveTarget?.documentCount ?? 0} documents are kept`}
              , and you can restore it any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={archiving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={archiving}
              onClick={(event) => {
                event.preventDefault();
                confirmArchive();
              }}
            >
              {archiving ? "Archiving…" : "Archive"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CommunityDialog({
  state,
  orgId,
  onClose,
  onCreated
}: {
  state: DialogState;
  orgId: string;
  onClose: () => void;
  onCreated: (community: { id: string; name: string }) => void;
}) {
  const editing = state?.mode === "edit" ? state.community : null;
  const [name, setName] = useState(editing?.name ?? "");
  const [location, setLocation] = useState(editing?.location ?? "");
  const [contactEmail, setContactEmail] = useState(editing?.contactEmail ?? "");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      if (editing) {
        const result = await updateProperty({ propertyId: editing.id, name, location, contactEmail });
        if (!result.ok) return void toast.error(result.error);
        toast.success(result.message ?? "Community saved.");
        onClose();
        return;
      }
      const result = await createProperty({ orgId, name, location, contactEmail });
      if (!result.ok) return void toast.error(result.error);
      onClose();
      onCreated({ id: result.propertyId, name: name.trim() });
    });
  }

  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit community" : "Add community"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update how this community appears to your team."
                : "Add an HOA you manage. You can upload its documents next."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="community-name">Name</Label>
            <Input
              id="community-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Magnolia Creek HOA"
              required
              minLength={2}
              maxLength={160}
              autoFocus
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="community-location">
              Location <span className="font-medium text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="community-location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Austin, TX"
              maxLength={200}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="community-email">
              Contact email <span className="font-medium text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="community-email"
              type="email"
              value={contactEmail}
              onChange={(event) => setContactEmail(event.target.value)}
              placeholder="board@magnoliacreek.org"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || name.trim().length < 2}>
              {pending ? "Saving…" : editing ? "Save changes" : "Add community"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
