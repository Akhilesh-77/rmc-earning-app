/**
 * Enforces the RMC withdrawal request window in Asia/Kolkata (IST):
 * Monday–Friday, 9:00 AM – 6:00 PM IST.
 *
 * Uses explicit Intl timezone conversion so server UTC clocks and user browser
 * timezones always evaluate consistently.
 */
export interface WithdrawalWindowStatus {
  isOpen: boolean;
  istDayLabel: string;
  istTimeLabel: string;
  message: string;
}

export function getWithdrawalWindowStatus(
  now: Date = new Date()
): WithdrawalWindowStatus {
  const formatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const weekday = parts.find((p) => p.type === "weekday")?.value || "";
  const hour = Number(parts.find((p) => p.type === "hour")?.value || "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value || "0");

  const istTimeLabel = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} IST`;
  const isWeekday = ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(weekday);
  const minutesSinceMidnight = hour * 60 + minute;
  const openMinutes = 9 * 60; // 09:00 IST
  const closeMinutes = 18 * 60; // 18:00 IST
  const isOpen =
    isWeekday &&
    minutesSinceMidnight >= openMinutes &&
    minutesSinceMidnight < closeMinutes;

  return {
    isOpen,
    istDayLabel: weekday,
    istTimeLabel,
    message: isOpen
      ? `Withdrawal window is open (${weekday} ${istTimeLabel}). Requests are reviewed before payout.`
      : `New withdrawal requests are accepted Monday–Friday, 9:00 AM–6:00 PM IST. Current time: ${weekday} ${istTimeLabel}.`,
  };
}
