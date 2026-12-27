import { Button } from "@/components/ui/button";
export function LibraryStatus({ error, retry }: { error: string; retry: () => Promise<void> }) {
  return (
    <div role="alert" className="panel my-4 p-4">
      <p>{error}</p>
      <Button className="mt-3" onClick={() => void retry()}>
        Try again
      </Button>
    </div>
  );
}
