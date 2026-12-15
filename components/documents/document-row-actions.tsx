"use client";

import { useState, useTransition } from "react";
import { Loader2, MoreHorizontal, RotateCw, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteDocument, retryDocument } from "@/app/(app)/documents/actions";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

export function DocumentRowActions({
  documentId,
  name,
  canRetry,
  onEditDetails
}: {
  documentId: string;
  name: string;
  canRetry: boolean;
  onEditDetails?: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isRetrying, startRetry] = useTransition();
  const [isDeleting, startDelete] = useTransition();
  const pending = isRetrying || isDeleting;

  function retry() {
    startRetry(async () => {
      const result = await retryDocument(documentId);
      if (result.ok) toast.success(result.message ?? "Document queued for indexing.");
      else toast.error(result.error);
    });
  }

  function remove() {
    startDelete(async () => {
      const result = await deleteDocument(documentId);
      if (result.ok) {
        toast.success(result.message ?? "Document deleted.");
        setConfirmOpen(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon-sm" aria-label={`Actions for ${name}`} disabled={pending}>
            {pending ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <MoreHorizontal aria-hidden="true" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {onEditDetails ? (
            <>
              <DropdownMenuItem onSelect={onEditDetails}>
                <SlidersHorizontal aria-hidden="true" />
                Edit details
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          ) : null}
          {canRetry ? (
            <>
              <DropdownMenuItem onSelect={retry}>
                <RotateCw aria-hidden="true" />
                Retry indexing
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
            <Trash2 aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={(open) => !isDeleting && setConfirmOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this document?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-extrabold text-foreground">{name}</span> and its index will be removed. Answers will
              no longer cite it. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <Button variant="destructive" onClick={remove} disabled={isDeleting}>
              {isDeleting ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : null}
              {isDeleting ? "Deleting…" : "Delete"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
