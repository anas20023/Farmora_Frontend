import { LoadingSkeleton } from "@/components/common/feedback/LoadingSkeleton";

export default function Loading() {
  return <LoadingSkeleton variant="marketplace" count={8} label="Loading marketplace" />;
}
