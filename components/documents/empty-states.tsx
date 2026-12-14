import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Building2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

function EmptyState({
  icon: Icon,
  title,
  description,
  action
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted">
        <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-medium">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** Members see this when no documents have been uploaded for the community. */
export function NoDocuments({ communityName }: { communityName: string }) {
  return (
    <EmptyState
      icon={FileText}
      title="No documents yet"
      description={`A workspace admin hasn't uploaded governing documents for ${communityName} yet.`}
    />
  );
}

export function NoCommunity({ canManage }: { canManage: boolean }) {
  return (
    <EmptyState
      icon={Building2}
      title="Add your first community"
      description={
        canManage
          ? "Documents belong to a community (HOA). Add one, then upload its CC&Rs, bylaws and rules."
          : "A workspace admin needs to add a community before documents can be uploaded."
      }
      action={
        canManage ? (
          <Button asChild>
            <Link href="/settings#communities">Add a community</Link>
          </Button>
        ) : null
      }
    />
  );
}
