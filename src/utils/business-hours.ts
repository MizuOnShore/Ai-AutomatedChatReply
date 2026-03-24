import { DateTime } from "luxon";
import type { BusinessHoursState } from "../types/workflow.js";

function parseTime(time: string): { hour: number; minute: number } {
  const [hourRaw, minuteRaw] = time.split(":");

  return {
    hour: Number(hourRaw),
    minute: Number(minuteRaw),
  };
}

export function getBusinessHoursState(
  timezone: string,
  businessHoursStart: string,
  businessHoursEnd: string,
): BusinessHoursState {
  const current = DateTime.now().setZone(timezone);
  const start = parseTime(businessHoursStart);
  const end = parseTime(businessHoursEnd);

  const startTime = current.set({
    hour: start.hour,
    minute: start.minute,
    second: 0,
    millisecond: 0,
  });

  let endTime = current.set({
    hour: end.hour,
    minute: end.minute,
    second: 0,
    millisecond: 0,
  });

  if (endTime <= startTime) {
    endTime = endTime.plus({ days: 1 });
  }

  const inBusinessHours = current >= startTime && current <= endTime;

  return {
    inBusinessHours,
    localTime: current.toISO() ?? current.toFormat("yyyy-MM-dd'T'HH:mm:ssZZ"),
    window: `${businessHoursStart}-${businessHoursEnd}`,
  };
}
