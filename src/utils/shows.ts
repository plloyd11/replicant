import { getImage } from 'astro:assets';
import { getCollection, type CollectionEntry } from 'astro:content';

export type Show = CollectionEntry<'shows'>['data'];

// Shows on or after today, soonest first. The site is static, so a past show stays up
// until the next deploy.
export async function getUpcomingShows() {
    const today = new Date().toISOString().slice(0, 10);
    return (await getCollection('shows'))
        .map((entry) => entry.data)
        .filter((show) => show.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date));
}

// Every date on a tour (past ones included), soonest first.
export async function getTourShows(tourId: string) {
    return (await getCollection('shows'))
        .map((entry) => entry.data)
        .filter((show) => show.tour?.id === tourId)
        .sort((a, b) => a.date.localeCompare(b.date));
}

// Dates are calendar days ('2027-05-28'), so read them at noon UTC and format in UTC:
// no timezone can shift them to the day before.
const asDate = (iso: string) => new Date(`${iso}T12:00:00Z`);
const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
    asDate(iso).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });

// 'Friday, May 28, 2027'
export const showDate = (iso: string) =>
    fmt(iso, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

// 'Wednesday, March 25'
export const showDateShort = (iso: string) => fmt(iso, { weekday: 'long', month: 'long', day: 'numeric' });

// { weekday: 'Fri', month: 'May', day: '28', year: '2027' } (day is zero-padded: '07')
export const showDateParts = (iso: string) => ({
    weekday: fmt(iso, { weekday: 'short' }),
    month: fmt(iso, { month: 'short' }),
    day: fmt(iso, { day: '2-digit' }),
    year: fmt(iso, { year: 'numeric' }),
});

// 'May 27 – 30, 2027', or 'May 30 – June 2, 2027' across months
export const festivalDates = ({ start, end }: { start: string; end: string }) =>
    new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatRange(
        asDate(start),
        asDate(end),
    );

export const showPlace = (show: Show) => `${show.city}, ${show.region}`;

// 'Baltimore Soundstage, Baltimore, MD', or just 'Toronto, ON' without a venue
export const showLocation = (show: Show) => [show.venue, showPlace(show)].filter(Boolean).join(', ');

export const directionsUrl = (show: Show) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        [show.venue, showPlace(show)].filter(Boolean).join(', '),
    )}`;

// schema.org MusicEvent for search engines; goes on the page that lists the show.
export async function showEventSchema(show: Show, site: URL, pagePath = '/shows/') {
    const flyer = await getImage({ src: show.flyer, width: 1080, format: 'jpg', quality: 80 });
    // 'Replicant play Maryland Deathfest 2027 at Baltimore Soundstage in Baltimore, MD on
    // Friday, May 28, 2027. The festival runs May 27 – 30, 2027.'
    const description = [
        show.tour
            ? `${show.title} at ${showLocation(show)} on ${showDate(show.date)}.`
            : `Replicant play ${show.title}${show.venue ? ` at ${show.venue}` : ''} in ${showPlace(show)} on ${showDate(show.date)}.`,
        show.with?.length && `With ${show.with.join(', ')}.`,
        show.festival && `The festival runs ${festivalDates(show.festival)}.`,
    ]
        .filter(Boolean)
        .join(' ');
    return {
        '@context': 'https://schema.org',
        '@type': 'MusicEvent',
        name: show.tour ? `${show.title}: ${showPlace(show)}` : `Replicant at ${show.title}`,
        description,
        startDate: show.date,
        endDate: show.date, // one-day appearance, even inside a longer festival
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        image: new URL(flyer.src, site).href,
        url: new URL(pagePath, site).href,
        location: {
            '@type': 'Place',
            name: show.venue ?? show.city,
            address: {
                '@type': 'PostalAddress',
                addressLocality: show.city,
                addressRegion: show.region,
                addressCountry: show.country,
            },
        },
        performer: { '@type': 'MusicGroup', '@id': 'https://replicant.band/#band', name: 'Replicant' },
        ...(show.tickets && {
            offers: { '@type': 'Offer', url: show.tickets, availability: 'https://schema.org/InStock' },
        }),
        ...(show.festival && {
            superEvent: {
                '@type': 'Festival',
                name: show.title,
                startDate: show.festival.start,
                endDate: show.festival.end,
            },
        }),
    };
}
