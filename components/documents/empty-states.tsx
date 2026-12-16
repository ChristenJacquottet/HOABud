import Link from "next/link";
import { Bud } from "@/components/bud";
import { Button } from "@/components/ui/button";

function EmptyState({
  title,
  description,
  action
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-lg border-[3px] border-dashed border-border bg-card px-6 py-14 text-center">
      <div className="mb-3 w-32">
        <Bud mood="wave" sticker className="w-full" />
      </div>
      <h2 className="text-balance text-2xl font-black tracking-[-0.03em] sm:text-3xl">{title}</h2>
      <p className="mt-2 max-w-[46ch] text-[15px] text-muted-foreground sm:text-base">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** Members see this when no documents have been uploaded for the community. */
export function NoDocuments({ communityName }: { communityName: string }) {
  return (
    <EmptyState
      title="No documents yet"
      description={`A workspace admin hasn't uploaded governing documents for ${communityName} yet.`}
    />
  );
}

export function NoCommunity({ canManage }: { canManage: boolean }) {
  return (
    <EmptyState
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
