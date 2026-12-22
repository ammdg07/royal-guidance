export function formatLetterDate(date: Date = new Date(), language: "ar" | "en" = "ar"): string {
  const english = language === "en";
  const options: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Riyadh", numberingSystem: english ? "latn" : "arab", day: "numeric", month: "long", year: "numeric",
  };
  const format = (calendar: string) => {
    const parts = new Intl.DateTimeFormat(english ? "en-GB" : "ar-SA", { ...options, calendar }).formatToParts(date);
    return ["day", "month", "year"].map(type => parts.find(part => part.type === type)?.value ?? "").join(" ");
  };
  const hijri = format("islamic-umalqura");
  const gregorian = format("gregory");
  return english ? `${hijri} AH, corresponding to ${gregorian}` : `${hijri} هـ، الموافق ${gregorian} م`;
}
