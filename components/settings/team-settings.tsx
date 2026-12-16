"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Copy, MailPlus, MoreHorizontal, Plus, UserMinus, X } from "lucide-react";
import { inviteMember, removeMember, revokeInvitation, updateMemberRole } from "@/app/(app)/settings/actions";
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
import { Badge } from "@/components/ui/badge";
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
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "./roles";
import type { SettingsInvitation, SettingsMember, SettingsWorkspace } from "./types";

type InviteRole = "admin" | "member";

function initialLetter(member: Pick<SettingsMember, "displayName" | "email">) {
  const source = member.displayName?.trim() || member.email;
  return (source[0] || "U").toUpperCase();
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Invite link copied.");
  } catch {
    toast.error("Could not copy. Select the link and copy it manually.", { description: text });
  }
}

export function TeamSettings({
  workspace,
  currentUserId,
  members,
  invitations
}: {
  workspace: SettingsWorkspace;
  currentUserId: string;
  members: SettingsMember[];
  invitations: SettingsInvitation[];
}) {
  const isOwner = workspace.role === "owner";
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<SettingsMember | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<SettingsInvitation | null>(null);
  const [roleUpdating, setRoleUpdating] = useState<string | null>(null);
  const [, startRoleChange] = useTransition();
  const [removing, startRemove] = useTransition();
  const [revoking, startRevoke] = useTransition();

  function canRemove(member: SettingsMember) {
    if (member.userId === currentUserId || member.role === "owner") return false;
    return member.role === "member" || isOwner;
  }

  function changeRole(member: SettingsMember, role: string) {
    if (role === member.role) return;
    setRoleUpdating(member.userId);
    startRoleChange(async () => {
      const result = await updateMemberRole({ orgId: workspace.id, userId: member.userId, role });
      setRoleUpdating(null);
      if (result.ok)
        toast.success(`${member.displayName ?? member.email} is now ${role === "admin" ? "an admin" : "a member"}.`);
      else toast.error(result.error);
    });
  }

  function confirmRemove() {
    if (!removeTarget) return;
    const target = removeTarget;
    startRemove(async () => {
      const result = await removeMember({ orgId: workspace.id, userId: target.userId });
      if (result.ok) {
        toast.success(`${target.displayName ?? target.email} removed.`);
        setRemoveTarget(null);
      } else {
        toast.error(result.error);
      }
    });
  }

  function confirmRevoke() {
    if (!revokeTarget) return;
    const target = revokeTarget;
    startRevoke(async () => {
      const result = await revokeInvitation({ orgId: workspace.id, invitationId: target.id });
      if (result.ok) {
        toast.success(`Invitation for ${target.email} revoked.`);
        setRevokeTarget(null);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <Card className="gap-0 pb-0">
        <CardHeader className="pb-4">
          <CardTitle className="text-[22px]">Team</CardTitle>
          <CardDescription>
            {members.length} {members.length === 1 ? "person" : "people"} in {workspace.name}.
            {isOwner ? " Owners can change roles." : " Only the owner can change roles."}
          </CardDescription>
          <CardAction>
            <Button size="sm" onClick={() => setInviteOpen(true)}>
              <Plus aria-hidden="true" />
              Invite
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          {/* Desktop table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="w-14">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => {
                  const isSelf = member.userId === currentUserId;
                  const editableRole = isOwner && !isSelf && member.role !== "owner";
                  const name = member.displayName ?? member.email;
                  return (
                    <TableRow key={member.userId}>
                      <TableCell>
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-border bg-[var(--bb-yellow)] text-sm font-black text-[#152232]">
                            {initialLetter(member)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 truncate font-extrabold">
                              <span className="truncate">{name}</span>
                              {isSelf ? <span className="text-xs font-bold text-muted-foreground">(you)</span> : null}
                            </div>
                            {member.displayName ? (
                              <div className="truncate text-[13.5px] text-muted-foreground">{member.email}</div>
                            ) : null}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {editableRole ? (
                          <Select
                            value={member.role}
                            onValueChange={(value) => changeRole(member, value)}
                            disabled={roleUpdating === member.userId}
                          >
                            <SelectTrigger size="sm" className="w-32" aria-label={`Role for ${name}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent align="start">
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="member">Member</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge variant={member.role === "owner" ? "default" : "info"} tabIndex={0}>
                                <span className="size-[7px] rounded-full bg-[#152232]" aria-hidden="true" />
                                {ROLE_LABELS[member.role]}
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-60">{ROLE_DESCRIPTIONS[member.role]}</TooltipContent>
                          </Tooltip>
                        )}
                      </TableCell>
                      <TableCell>{member.joinedAt}</TableCell>
                      <TableCell className="text-right">
                        {canRemove(member) ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="icon-sm" aria-label={`Actions for ${name}`}>
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuItem variant="destructive" onSelect={() => setRemoveTarget(member)}>
                                <UserMinus aria-hidden="true" />
                                Remove from workspace
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y-[3px] divide-border border-t-[3px] border-border md:hidden">
            {members.map((member) => {
              const isSelf = member.userId === currentUserId;
              const editableRole = isOwner && !isSelf && member.role !== "owner";
              const name = member.displayName ?? member.email;
              return (
                <div key={member.userId} className="flex flex-col gap-2.5 px-4 py-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-border bg-[var(--bb-yellow)] text-sm font-black text-[#152232]">
                        {initialLetter(member)}
                      </span>
                      <div className="min-w-0">
                        <b className="block truncate font-extrabold">
                          {name} {isSelf ? "(you)" : ""}
                        </b>
                        {member.displayName ? (
                          <small className="block truncate text-xs text-muted-foreground">{member.email}</small>
                        ) : null}
                      </div>
                    </div>
                    {canRemove(member) ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="icon-sm" aria-label={`Actions for ${name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem variant="destructive" onSelect={() => setRemoveTarget(member)}>
                            <UserMinus aria-hidden="true" />
                            Remove from workspace
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    {editableRole ? (
                      <Select
                        value={member.role}
                        onValueChange={(value) => changeRole(member, value)}
                        disabled={roleUpdating === member.userId}
                      >
                        <SelectTrigger size="sm" className="w-32" aria-label={`Role for ${name}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="start">
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="member">Member</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant={member.role === "owner" ? "default" : "info"}>
                        <span className="size-[7px] rounded-full bg-[#152232]" aria-hidden="true" />
                        {ROLE_LABELS[member.role]}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">Joined {member.joinedAt}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[22px]">Pending invitations</CardTitle>
          <CardDescription>Invitations expire after 14 days. Resend by inviting the same email again.</CardDescription>
        </CardHeader>
        <CardContent>
          {invitations.length ? (
            <ul className="flex flex-col gap-2.5">
              {invitations.map((invitation) => (
                <li
                  key={invitation.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-[3px] border-border bg-background px-3.5 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <b className="block truncate font-extrabold">{invitation.email}</b>
                    <small className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                      <span>{ROLE_LABELS[invitation.role]}</span>
                      <span>&middot;</span>
                      {invitation.expired ? (
                        <Badge variant="destructive">Expired {invitation.expiresAt}</Badge>
                      ) : (
                        <span>Expires {invitation.expiresAt}</span>
                      )}
                    </small>
                  </div>
                  <div className="flex items-center gap-2">
                    {!invitation.expired ? (
                      <Button variant="outline" size="sm" onClick={() => copyToClipboard(invitation.inviteUrl)}>
                        <Copy aria-hidden="true" />
                        <span>Copy invite link</span>
                      </Button>
                    ) : null}
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label={`Revoke invitation for ${invitation.email}`}
                      onClick={() => setRevokeTarget(invitation)}
                    >
                      <X />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center rounded-lg border-[3px] border-dashed border-border px-6 py-8 text-center">
              <p className="text-base font-extrabold">No pending invitations</p>
              <p className="mt-1 text-sm text-muted-foreground">Invite board members, managers or staff by email.</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => setInviteOpen(true)}>
                <MailPlus aria-hidden="true" />
                Invite teammate
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <InviteDialog
        key={inviteOpen ? "open" : "closed"}
        open={inviteOpen}
        orgId={workspace.id}
        workspaceName={workspace.name}
        onClose={() => setInviteOpen(false)}
      />

      <AlertDialog open={removeTarget !== null} onOpenChange={(open) => !open && !removing && setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removeTarget?.displayName ?? removeTarget?.email}?</AlertDialogTitle>
            <AlertDialogDescription>
              They lose access to {workspace.name} right away, including its communities, documents and chats. You can
              invite them again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={removing}
              onClick={(event) => {
                event.preventDefault();
                confirmRemove();
              }}
            >
              {removing ? "Removing…" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={revokeTarget !== null} onOpenChange={(open) => !open && !revoking && setRevokeTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke invitation?</AlertDialogTitle>
            <AlertDialogDescription>
              The invite link for {revokeTarget?.email} stops working. You can send a new invitation any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revoking}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={revoking}
              onClick={(event) => {
                event.preventDefault();
                confirmRevoke();
              }}
            >
              {revoking ? "Revoking…" : "Revoke"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InviteDialog({
  open,
  orgId,
  workspaceName,
  onClose
}: {
  open: boolean;
  orgId: string;
  workspaceName: string;
  onClose: () => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InviteRole>("member");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await inviteMember({ orgId, email, role });
      if (!result.ok) return void toast.error(result.error);
      onClose();
      if (result.emailSent) {
        toast.success("Invitation emailed", { description: result.message });
      } else {
        toast.success("Invitation created — email isn't set up yet, copy the link", {
          description: result.inviteUrl,
          action: { label: "Copy link", onClick: () => void copyToClipboard(result.inviteUrl) },
          duration: 15000
        });
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Invite to {workspaceName}</DialogTitle>
            <DialogDescription>They join after signing in with this email address.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="invite-email">Email</Label>
            <Input
              id="invite-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@company.com"
              autoComplete="off"
              required
              autoFocus
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="invite-role">Role</Label>
            <Select value={role} onValueChange={(value) => setRole(value as InviteRole)}>
              <SelectTrigger id="invite-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Member</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">{ROLE_DESCRIPTIONS[role]}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !email.trim()}>
              {pending ? "Sending…" : "Send invitation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
