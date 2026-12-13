import { LoadingSkeleton } from "@/components/common/feedback/LoadingSkeleton";

export default function Loading() {
  return <LoadingSkeleton variant="table" count={8} label="Loading users" />;
}
