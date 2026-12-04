import { cn } from "../../lib/cn";
export function StatusBadge({ status }: { status: string }) { return <span className={cn("sj-status", `sj-status-${status}`)}>{status}</span>; }
