"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Copy, MailPlus, MoreHorizontal, UserMinus, Users, X } from "lucide-react";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

function initials(member: Pick<SettingsMember, "displayName" | "email">) {
  const source = member.displayName?.trim() || member.email.split("@")[0];
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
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
      if (result.ok) toast.success(`${member.displayName ?? member.email} is now ${role === "admin" ? "an admin" : "a member"}.`);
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
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Team</CardTitle>
          <CardDescription>
            {members.length} {members.length === 1 ? "person" : "people"} in {workspace.name}.
            {isOwner ? " Owners can change roles." : " Only the owner can change roles."}
          </CardDescription>
          <CardAction>
            <Button onClick={() => setInviteOpen(true)}>
              <MailPlus aria-hidden="true" />
              Invite
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden sm:table-cell">Joined</TableHead>
                <TableHead className="w-12 pr-4">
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
                    <TableCell className="pl-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="text-xs">{initials(member)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 truncate font-medium">
                            <span className="truncate">{name}</span>
                            {isSelf ? <span className="text-xs font-normal text-muted-foreground">(you)</span> : null}
                          </div>
                          {member.displayName ? (
                            <div className="truncate text-xs text-muted-foreground">{member.email}</div>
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
                          <SelectTrigger size="sm" className="w-28" aria-label={`Role for ${name}`}>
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
                            <Badge variant={member.role === "member" ? "outline" : "secondary"} tabIndex={0}>
                              {ROLE_LABELS[member.role]}
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-60">{ROLE_DESCRIPTIONS[member.role]}</TooltipContent>
                        </Tooltip>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">{member.joinedAt}</TableCell>
                    <TableCell className="pr-4 text-right">
                      {canRemove(member) ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pending invitations</CardTitle>
          <CardDescription>Invitations expire after 14 days. Resend by inviting the same email again.</CardDescription>
        </CardHeader>
        <CardContent>
          {invitations.length ? (
            <ul className="divide-y rounded-lg border">
              {invitations.map((invitation) => (
                <li key={invitation.id} className="flex items-center gap-3 px-3 py-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
                    <MailPlus className="size-4 text-muted-foreground" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{invitation.email}</div>
                    <div className="text-xs text-muted-foreground">
                      {ROLE_LABELS[invitation.role]} ·{" "}
                      {invitation.expired ? (
                        <span className="text-destructive">Expired {invitation.expiresAt}</span>
                      ) : (
                        `Expires ${invitation.expiresAt}`
                      )}
                    </div>
                  </div>
                  {!invitation.expired ? (
                    <Button variant="outline" size="sm" onClick={() => copyToClipboard(invitation.inviteUrl)}>
                      <Copy aria-hidden="true" />
                      <span className="hidden sm:inline">Copy invite link</span>
                      <span className="sr-only sm:hidden">Copy invite link for {invitation.email}</span>
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Revoke invitation for ${invitation.email}`}
                    onClick={() => setRevokeTarget(invitation)}
                  >
                    <X />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center rounded-lg border border-dashed px-6 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted">
                <Users className="size-5 text-muted-foreground" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-sm font-medium">No pending invitations</h3>
              <p className="mt-1 text-sm text-muted-foreground">Invite board members, managers or staff by email.</p>
              <Button variant="outline" className="mt-5" onClick={() => setInviteOpen(true)}>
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
          <div className="grid gap-2">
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
          <div className="grid gap-2">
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
            <p className="text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[role]}</p>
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
