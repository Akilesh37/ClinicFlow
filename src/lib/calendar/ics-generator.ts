export interface IcsEventOptions {
  title: string;
  description: string;
  location: string;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endDate: string;   // YYYY-MM-DD
  endTime: string;   // HH:mm
  doctorName: string;
  patientName: string;
}

/**
 * Generate standard RFC 5545 iCalendar (.ics) string
 */
export function generateIcsFile(options: IcsEventOptions): string {
  const formatDateTime = (dateStr: string, timeStr: string) => {
    const cleanDate = dateStr.replace(/-/g, '');
    const cleanTime = timeStr.replace(/:/g, '') + '00';
    return `${cleanDate}T${cleanTime}Z`;
  };

  const startUtc = formatDateTime(options.startDate, options.startTime);
  const endUtc = formatDateTime(options.endDate, options.endTime);
  const nowUtc = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ClinicFlow Healthcare//Appointment Manager//EN
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
UID:apt-${Date.now()}@clinicflow.com
DTSTAMP:${nowUtc}
DTSTART:${startUtc}
DTEND:${endUtc}
SUMMARY:${options.title}
DESCRIPTION:${options.description.replace(/\n/g, '\\n')}
LOCATION:${options.location}
STATUS:CONFIRMED
BEGIN:VALARM
TRIGGER:-PT30M
ACTION:DISPLAY
DESCRIPTION:Reminder: ${options.title}
END:VALARM
END:VEVENT
END:VCALENDAR`;
}

/**
 * Generate direct 1-click "Add to Google Calendar" web link
 */
export function generateGoogleCalendarUrl(options: IcsEventOptions): string {
  const formatDateTime = (dateStr: string, timeStr: string) => {
    const cleanDate = dateStr.replace(/-/g, '');
    const cleanTime = timeStr.replace(/:/g, '') + '00';
    return `${cleanDate}T${cleanTime}Z`;
  };

  const dates = `${formatDateTime(options.startDate, options.startTime)}/${formatDateTime(options.endDate, options.endTime)}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: options.title,
    dates: dates,
    details: options.description,
    location: options.location,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
