export type Day = {
  /** YYYY-MM-DD */
  date: string;
  count: number;
  /** GitHub's own shade for the day, 0 (none) to 4 (most). */
  level: number;
};

const REFRESH_SECONDS = 60 * 60;

/**
 * The last year of a GitHub user's public contributions, oldest first. Read from the calendar on their profile,
 * which needs no token. Empty if GitHub cannot be reached or has changed its markup.
 */
export async function getContributions(user: string): Promise<Day[]> {
  try {
    const response = await fetch(`https://github.com/users/${user}/contributions`, {
      next: { revalidate: REFRESH_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const days = parseCalendar(await response.text());
    if (!days.length) throw new Error("No days found in GitHub's calendar");
    return days;
  } catch (error) {
    console.error("Could not load GitHub contributions:", error);
    return [];
  }
}

function parseCalendar(html: string): Day[] {
  // Counts are only in the tooltips, e.g. "3 contributions on May 4th." or "No contributions on May 5th."
  const counts = new Map<string, number>();
  for (const [, id, count] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*([\d,]+) contribution/g)) {
    counts.set(id, Number(count.replaceAll(",", "")));
  }

  return [...html.matchAll(/<td[^>]*\bdata-date="[^>]*>/g)]
    .map(([cell]) => {
      const attribute = (name: string) => cell.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? "";
      return {
        date: attribute("data-date"),
        count: counts.get(attribute("id")) ?? 0,
        level: Number(attribute("data-level")),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date)); // GitHub lists them by weekday
}
