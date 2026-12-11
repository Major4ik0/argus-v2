import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

export interface ClockSample {
  timezone: string;
  utc: string;
}

let clock: { zone: string; epoch: number; monotonic: number } | undefined;

export function synchronizeClock(sample: ClockSample | undefined, started: number) {
  if (!sample) return;
  const epoch = Date.parse(sample.utc);
  if (!Number.isFinite(epoch)) return;
  const monotonic = performance.now();
  clock = { zone: sample.timezone, epoch: epoch + (monotonic - started) / 2, monotonic };
}

export function kafedraNow() {
  const ms = clock ? clock.epoch + performance.now() - clock.monotonic : Date.now();
  return dayjs.utc(ms).tz(clock?.zone ?? "Europe/Moscow");
}
