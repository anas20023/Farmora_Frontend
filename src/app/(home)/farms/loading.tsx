import { LoadingSkeleton } from "@/components/common/feedback/LoadingSkeleton";

export default function Loading() {
  return <LoadingSkeleton variant="farms" count={6} label="Loading farms" />;
}
