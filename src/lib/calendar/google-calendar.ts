import { google } from 'googleapis';

const clientId = process.env.GOOGLE_CLIENT_ID || '';
const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/calendar/callback';

export interface CalendarEventDetails {
  summary: string;
  description: string;
  location?: string;
  startTime: string; // ISO 8601 string or Date
  endTime: string;   // ISO 8601 string or Date
  attendeeEmails: string[];
}

function getOAuth2Client() {
  if (!clientId || !clientSecret) return null;
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Create a new Google Calendar event
 */
export async function createCalendarEvent(
  details: CalendarEventDetails,
  accessToken?: string
): Promise<{ success: boolean; eventId?: string; meetLink?: string }> {
  try {
    const oauth2Client = getOAuth2Client();
    if (!oauth2Client || !accessToken) {
      console.log('[Google Calendar] OAuth credentials not configured. Event creation simulated.');
      return { success: true, eventId: `mock-gcal-${Date.now()}` };
    }

    oauth2Client.setCredentials({ access_token: accessToken });
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: {
        summary: details.summary,
        description: details.description,
        location: details.location || 'ClinicFlow Medical Center & Telehealth',
        start: {
          dateTime: new Date(details.startTime).toISOString(),
          timeZone: 'UTC',
        },
        end: {
          dateTime: new Date(details.endTime).toISOString(),
          timeZone: 'UTC',
        },
        attendees: details.attendeeEmails.map((email) => ({ email })),
        conferenceData: {
          createRequest: {
            requestId: `meet-${Date.now()}`,
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 24 * 60 },
            { method: 'popup', minutes: 60 },
          ],
        },
      },
      conferenceDataVersion: 1,
    });

    return {
      success: true,
      eventId: response.data.id || undefined,
      meetLink: response.data.hangoutLink || undefined,
    };
  } catch (error) {
    console.error('[Google Calendar createEvent Error]:', error);
    return { success: false };
  }
}

/**
 * Update an existing Google Calendar event on appointment reschedule
 */
export async function updateCalendarEvent(
  eventId: string,
  newStartTime: string,
  newEndTime: string,
  summaryUpdate?: string,
  accessToken?: string
): Promise<{ success: boolean }> {
  try {
    if (eventId.startsWith('mock-gcal-')) {
      console.log(`[Google Calendar Mock] Rescheduled event ${eventId} to ${newStartTime} - ${newEndTime}`);
      return { success: true };
    }

    const oauth2Client = getOAuth2Client();
    if (!oauth2Client || !accessToken) {
      return { success: true };
    }

    oauth2Client.setCredentials({ access_token: accessToken });
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    await calendar.events.patch({
      calendarId: 'primary',
      eventId: eventId,
      requestBody: {
        start: {
          dateTime: new Date(newStartTime).toISOString(),
          timeZone: 'UTC',
        },
        end: {
          dateTime: new Date(newEndTime).toISOString(),
          timeZone: 'UTC',
        },
        ...(summaryUpdate ? { summary: summaryUpdate } : {}),
      },
    });

    return { success: true };
  } catch (error) {
    console.error(`[Google Calendar updateEvent Error for ${eventId}]:`, error);
    return { success: false };
  }
}

/**
 * Delete a Google Calendar event on appointment cancellation or doctor leave
 */
export async function deleteCalendarEvent(eventId: string, accessToken?: string): Promise<{ success: boolean }> {
  try {
    if (eventId.startsWith('mock-gcal-')) {
      console.log(`[Google Calendar Mock] Deleted event ${eventId}`);
      return { success: true };
    }

    const oauth2Client = getOAuth2Client();
    if (!oauth2Client || !accessToken) {
      return { success: true };
    }

    oauth2Client.setCredentials({ access_token: accessToken });
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    await calendar.events.delete({
      calendarId: 'primary',
      eventId: eventId,
    });

    return { success: true };
  } catch (error) {
    console.error(`[Google Calendar deleteEvent Error for ${eventId}]:`, error);
    return { success: false };
  }
}
