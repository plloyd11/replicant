// /llms.txt: a plain-text summary of the band for AI assistants and answer engines
// (https://llmstxt.org). Built from the discography collection, so it stays current.
import type { APIRoute } from 'astro';
import { bandLinks, bandSummary, formatList, getReleasesNewestFirst, listOf, viaLabel } from '../utils/band';
import { getUpcomingShows, showDate, showPlace } from '../utils/shows';

const site = 'https://replicant.band';

export const GET: APIRoute = async () => {
    const releases = await getReleasesNewestFirst();
    const latest = releases[0]?.data;
    const shows = await getUpcomingShows();

    const releaseLines = releases.map(({ data }) => {
        const year = data.datePublished.slice(0, 4);
        const kind =
            data.releaseType === 'Full Length'
                ? 'Full-length album'
                : data.releaseType === 'Split'
                  ? `Split with ${listOf(data.additionalArtists ?? [])}`
                  : data.releaseType;
        return `- [${data.title}](${site}/discography/${data.slug}/) (${year}): ${kind}. Released ${data.releaseDate}${viaLabel(data.label)} on ${formatList(data.format)}.`;
    });

    const body = [
        '# Replicant',
        '',
        `> ${bandSummary} replicant.band is the band's official site and merch store.`,
        '',
        'Genre: dissonant, technical death metal.',
        ...(latest
            ? [`Lineup on ${latest.title} (${latest.datePublished.slice(0, 4)}): ${listOf(latest.lineup.map((m) => m.name))}.`]
            : []),
        '',
        ...(shows.length
            ? [
                  '## Upcoming shows',
                  '',
                  `- [All shows](${site}/shows/)`,
                  ...shows.map(
                      (s) =>
                          `- ${s.title}: ${showDate(s.date)}, ${s.venue ? `${s.venue}, ` : ''}${showPlace(s)}.${s.tickets ? ` [Tickets](${s.tickets})` : ''}`,
                  ),
                  '',
              ]
            : []),
        '## Discography',
        '',
        `- [Full discography](${site}/discography/)`,
        ...releaseLines,
        '',
        '## Merch',
        '',
        `- [Merch store](${site}/#merch): shirts, vinyl, CDs, patches and more, shipped from New Jersey.`,
        `- [Anti-Cosmic Spiral Windbreaker](${site}/shop/anti-cosmic-spiral-windbreaker/)`,
        '',
        '## Listen and follow',
        '',
        ...bandLinks.map((l) => `- [${l.name}](${l.url})`),
        '',
    ].join('\n');

    return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
