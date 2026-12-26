// A timer's time as OpenPresenter shows it (its macros/timers/times.rs):
// "4:59", "1:02:03", "-0:12" once it is over.

/** `millis` left (negative: overtime) as text. */
export function timeText(millis: number): string {
  let sign = "";
  let seconds: number;
  if (millis > 0) {
    seconds = Math.ceil(millis / 1000);
  } else {
    if (millis <= -1000) sign = "-";
    seconds = Math.floor(-millis / 1000);
  }
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0
    ? `${sign}${hours}:${String(minutes).padStart(2, "0")}:${rest}`
    : `${sign}${minutes}:${rest}`;
}
