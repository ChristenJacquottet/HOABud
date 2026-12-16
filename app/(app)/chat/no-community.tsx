import Link from "next/link";
import { Bud } from "@/components/bud";
import { Button } from "@/components/ui/button";

export function NoCommunity({ canManage }: { canManage: boolean }) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <div className="mb-2 w-32">
          <Bud mood="wave" sticker className="w-full" />
        </div>
        <h2 className="text-balance text-3xl leading-none font-black tracking-[-0.035em]">
          Add your first community
        </h2>
        <p className="max-w-[44ch] text-base text-muted-foreground">
          {canManage
            ? "Each community (HOA) has its own documents and chats. Add one to get started."
            : "A workspace admin needs to add a community before you can ask questions."}
        </p>
        {canManage ? (
          <Button asChild className="mt-2">
            <Link href="/settings#communities">Add a community</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
