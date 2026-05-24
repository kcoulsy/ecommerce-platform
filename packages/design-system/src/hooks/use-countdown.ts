import * as React from "react";

export interface UseCountdownResult {
  timeLeft: string | null;
  isExpired: boolean;
}

function formatTimeLeft(ms: number): string {
  if (ms <= 0) return "";

  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);

  return parts.join(" ");
}

export function useCountdown(endsAt: string | Date | null | undefined): UseCountdownResult {
  const [timeLeft, setTimeLeft] = React.useState<string | null>(null);
  const [isExpired, setIsExpired] = React.useState(false);

  React.useEffect(() => {
    if (!endsAt) {
      setTimeLeft(null);
      setIsExpired(false);
      return;
    }

    const end = typeof endsAt === "string" ? new Date(endsAt) : endsAt;

    function tick() {
      const now = Date.now();
      const remaining = end.getTime() - now;

      if (remaining <= 0) {
        setTimeLeft("");
        setIsExpired(true);
        return false;
      }

      setTimeLeft(formatTimeLeft(remaining));
      setIsExpired(false);
      return true;
    }

    const stillRunning = tick();
    if (!stillRunning) return;

    const interval = setInterval(() => {
      const stillRunningInner = tick();
      if (!stillRunningInner) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [endsAt]);

  return { timeLeft, isExpired };
}
