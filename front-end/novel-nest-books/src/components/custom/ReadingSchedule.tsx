"use client";

import { cn } from "@/lib/utils";

/** This week, Saturday to Friday, with today marked. */
export default function ReadingSchedule() {
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today);
    day.setDate(today.getDate() - ((today.getDay() + 1) % 7) + i);
    return day;
  });

  return (
    <section>
      <h2 className="text-2xl mb-5">This week</h2>
      <ol className="flex justify-between">
        {days.map((day) => {
          const isToday = day.getDate() === today.getDate();
          return (
            <li key={day.getTime()} aria-current={isToday ? "date" : undefined} className="text-center text-sm">
              <span className="text-muted-foreground">{day.toLocaleDateString("en", { weekday: "short" })}</span>
              <span
                className={cn(
                  "mt-2 w-9 h-9 grid place-items-center rounded-full font-medium tabular-nums",
                  isToday && "bg-primary text-gold"
                )}
              >
                {day.getDate()}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
