import { createClient } from "@supabase/supabase-js";

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://gfsokdunlgahmjdarwaf.supabase.co";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// Helper to add one day to a date string YYYY-MM-DD
function addOneDay(dateStr) {
  try {
    const parts = dateStr.split("-");
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    date.setDate(date.getDate() + 1);
    
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  } catch (err) {
    return dateStr;
  }
}

// Helper to format date/time into iCal format
function formatICSDate(dateStr, timeStr, allDay) {
  const yyyymmdd = dateStr.replace(/-/g, "");
  if (allDay || !timeStr) {
    return `VALUE=DATE:${yyyymmdd}`;
  }
  const hhmmss = timeStr.replace(/:/g, "").substring(0, 6).padEnd(6, "0");
  return `TZID=Asia/Ho_Chi_Minh:${yyyymmdd}T${hhmmss}`;
}

// Helper to escape text fields for iCal format
function escapeText(text) {
  if (!text) return "";
  return text
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "");
}

// Helper to get UTC timestamp for DTSTAMP
function getUTCStamp() {
  const date = new Date();
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).send("Method Not Allowed");
  }

  const { token } = req.query;

  if (!token) {
    return res.status(400).send("Bad Request: Missing token parameter");
  }

  try {
    // 1. Fetch calendar owner info
    const { data: infoData, error: infoError } = await supabase.rpc("get_public_calendar_info", {
      p_token: token,
    });

    if (infoError) {
      console.error("Database info error:", infoError.message);
      return res.status(500).send("Internal Server Error");
    }

    if (!infoData || infoData.length === 0) {
      return res.status(404).send("Not Found: Invalid or inactive sharing token");
    }

    const info = infoData[0];
    const ownerName = info.owner_name || "Đồng nghiệp";

    // 2. Fetch events in a dynamic range: 1 year past to 3 years future
    const today = new Date();
    const startDate = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate()).toISOString().split("T")[0];
    const endDate = new Date(today.getFullYear() + 3, today.getMonth(), today.getDate()).toISOString().split("T")[0];

    const { data: events, error: eventsError } = await supabase.rpc("get_public_calendar_events", {
      p_token: token,
      p_start_date: startDate,
      p_end_date: endDate,
    });

    if (eventsError) {
      console.error("Database events error:", eventsError.message);
      return res.status(500).send("Internal Server Error");
    }

    // 3. Construct iCalendar feed
    const calendarName = `Lịch làm việc của ${ownerName}`;
    const dtstamp = getUTCStamp();
    
    let icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//KTT//Calendar Share Feed//VN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      `X-WR-CALNAME:${calendarName}`,
      "X-WR-TIMEZONE:Asia/Ho_Chi_Minh",
    ];

    const list = events || [];
    for (const event of list) {
      const isAllDay = event.all_day;
      
      // iCal end-date for all-day events is exclusive (+1 day)
      const adjustedEndDate = isAllDay ? addOneDay(event.end_date) : event.end_date;

      icsLines.push("BEGIN:VEVENT");
      icsLines.push(`UID:${event.id}@kienthanhtin.com`);
      icsLines.push(`DTSTAMP:${dtstamp}`);
      icsLines.push(`DTSTART;${formatICSDate(event.start_date, event.start_time, isAllDay)}`);
      icsLines.push(`DTEND;${formatICSDate(adjustedEndDate, event.end_time, isAllDay)}`);
      icsLines.push(`SUMMARY:${escapeText(event.title)}`);
      
      let descriptionText = event.description || "";
      if (event.meeting_link) {
        if (descriptionText) {
          descriptionText += `\n\nLink meeting: ${event.meeting_link}`;
        } else {
          descriptionText = `Link meeting: ${event.meeting_link}`;
        }
      }

      if (descriptionText) {
        icsLines.push(`DESCRIPTION:${escapeText(descriptionText)}`);
      }
      if (event.location) {
        icsLines.push(`LOCATION:${escapeText(event.location)}`);
      }
      if (event.meeting_link) {
        icsLines.push(`URL:${event.meeting_link}`);
      }
      
      icsLines.push("END:VEVENT");
    }

    icsLines.push("END:VCALENDAR");

    const icsContent = icsLines.join("\r\n") + "\r\n";

    // 4. Return standard iCalendar response headers and content
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", `inline; filename="calendar-${token}.ics"`);
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    return res.status(200).send(icsContent);
  } catch (error) {
    console.error("iCal Server Error:", error.message);
    return res.status(500).send("Internal Server Error");
  }
}
