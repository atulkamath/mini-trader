import { Button } from '@/components/ui/button';

/** Shown by React Router when a page throws while rendering. */
export function RouteError() {
  return (
    <div role="alert" className="space-y-4">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground">This page could not be displayed.</p>
      {/* A full reload also clears any bad in-memory state that caused the crash. */}
      <Button size="lg" onClick={() => window.location.reload()}>
        Retry
      </Button>
    </div>
  );
}
