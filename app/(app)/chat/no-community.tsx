import Link from "next/link";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NoCommunity({ canManage }: { canManage: boolean }) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="max-w-sm text-center">
        <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted">
          <Building2 className="size-5 text-muted-foreground" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-lg font-medium">Add your first community</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {canManage
            ? "Each community (HOA) has its own documents and chats. Add one to get started."
            : "A workspace admin needs to add a community before you can ask questions."}
        </p>
        {canManage ? (
          <Button asChild className="mt-5">
            <Link href="/settings#communities">Add a community</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
