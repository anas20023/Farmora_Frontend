import { LoadingSkeleton } from "@/components/common/feedback/LoadingSkeleton";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <LoadingSkeleton variant="detail" label="Loading public farm profile" />
    </main>
  );
}
