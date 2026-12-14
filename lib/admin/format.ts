const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
});

export const formatDate = (date: Date) => dateTime.format(date);
export const titleCase = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();
