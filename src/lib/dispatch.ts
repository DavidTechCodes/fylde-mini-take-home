/**
 * PART 2 - implement this.
 *
 * Return the UK calendar date ("YYYY-MM-DD") on which an order that our
 * prescriber approved at `approvedAt` will be dispatched by the pharmacy.
 *
 * Rules:
 *  - The pharmacy dispatches Monday to Friday only.
 *  - Orders approved BEFORE 12:00 (midday) UK time on a dispatch day go out
 *    the same day. At 12:00 or later, they go out on the next dispatch day.
 *  - `closures` lists extra closed dates ("YYYY-MM-DD", UK dates), e.g. bank
 *    holidays and Christmas. A closed date is never a dispatch day.
 *  - "UK time" means Europe/London, so remember GMT in winter and BST
 *    (GMT+1) in summer. The server itself runs in UTC.
 *
 * You may not add new npm dependencies for this part.
 */
export function nextDispatchDate(
  approvedAt: Date,
  closures: string[] = [],
): string {
  if (Number.isNaN(approvedAt.getTime())) {
    throw new RangeError("approvedAt must be a valid date");
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(approvedAt);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value;
  const year = Number(part("year"));
  const month = Number(part("month"));
  const day = Number(part("day"));
  const hour = Number(part("hour"));

  let date = new Date(Date.UTC(year, month - 1, day));
  if (hour >= 12) {
    date.setUTCDate(date.getUTCDate() + 1);
  }

  const closed = new Set(closures);
  while (true) {
    const weekday = date.getUTCDay();
    const dateString = [
      date.getUTCFullYear().toString().padStart(4, "0"),
      (date.getUTCMonth() + 1).toString().padStart(2, "0"),
      date.getUTCDate().toString().padStart(2, "0"),
    ].join("-");

    if (weekday >= 1 && weekday <= 5 && !closed.has(dateString)) {
      return dateString;
    }
    date.setUTCDate(date.getUTCDate() + 1);
  }
}
