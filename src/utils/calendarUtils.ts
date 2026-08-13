/**
 * 📅 Calendar Utility Helper
 * 
 * Generates Google Calendar Template Links and iCalendar (.ics) content
 * for email invitations.
 */

interface CalendarEventInput {
  title: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationMinutes: number;
  location: string;
  attendeeEmails?: string[];
}

interface IcsEventInput {
  title: string;
  description: string;
  startDate: string;
  startTime: string;
  durationMinutes: number;
  location: string;
  attendees?: Array<{ name?: string; email: string }>;
}

/**
 * Format Date object to YYYYMMDDTHHmmssZ (UTC Basic Format)
 */
export function formatUtcBasic(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

/**
 * Generate a public URL to add an event to Google Calendar
 */
export function generateGoogleCalendarUrl(event: CalendarEventInput): string {
  try {
    // Treat date as GMT+7 (Asia/Ho_Chi_Minh)
    const startIso = `${event.startDate}T${event.startTime}:00+07:00`;
    const startDateObj = new Date(startIso);
    const endDateObj = new Date(startDateObj.getTime() + event.durationMinutes * 60 * 1000);

    const dates = `${formatUtcBasic(startDateObj)}/${formatUtcBasic(endDateObj)}`;

    const url = new URL("https://calendar.google.com/calendar/render");
    url.searchParams.append("action", "TEMPLATE");
    url.searchParams.append("text", event.title);
    url.searchParams.append("dates", dates);
    url.searchParams.append("details", event.description);
    url.searchParams.append("location", event.location);
    url.searchParams.append("trp", "true");

    if (event.attendeeEmails && event.attendeeEmails.length > 0) {
      url.searchParams.append("add", event.attendeeEmails.join(","));
    }

    return url.toString();
  } catch (error) {
    console.error("Failed to generate Google Calendar URL:", error);
    return "";
  }
}

/**
 * Generate standard iCalendar (.ics) string content
 */
export function generateIcsContent(event: IcsEventInput): string {
  try {
    const startIso = `${event.startDate}T${event.startTime}:00+07:00`;
    const startDateObj = new Date(startIso);
    const endDateObj = new Date(startDateObj.getTime() + event.durationMinutes * 60 * 1000);

    const startStr = formatUtcBasic(startDateObj);
    const endStr = formatUtcBasic(endDateObj);
    const stampStr = formatUtcBasic(new Date());

    const escapeString = (str: string) => {
      if (!str) return "";
      return str
        .replace(/\\/g, "\\\\")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;")
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "");
    };

    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Kien Thanh Tin//HR Portal//VI",
      "CALSCALE:GREGORIAN",
      "METHOD:REQUEST", // Triggers inline calendar invite actions in Gmail/Outlook
      "BEGIN:VEVENT",
      `UID:interview-${Date.now()}@kienthanhtin.com`,
      `DTSTAMP:${stampStr}`,
      `DTSTART:${startStr}`,
      `DTEND:${endStr}`,
      `SUMMARY:${escapeString(event.title)}`,
      `DESCRIPTION:${escapeString(event.description)}`,
      `LOCATION:${escapeString(event.location)}`,
      "STATUS:CONFIRMED",
      "SEQUENCE:0",
    ];

    if (event.attendees && event.attendees.length > 0) {
      event.attendees.forEach((att) => {
        const cn = att.name ? `;CN=${escapeString(att.name)}` : "";
        icsLines.push(`ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE${cn}:mailto:${att.email}`);
      });
    }

    icsLines.push("END:VEVENT");
    icsLines.push("END:VCALENDAR");

    return icsLines.join("\r\n");
  } catch (error) {
    console.error("Failed to generate ICS content:", error);
    return "";
  }
}
