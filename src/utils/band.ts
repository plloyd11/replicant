// Facts about the band shared by the structured data in BaseLayout and by /llms.txt.
import { getCollection } from 'astro:content';

export const bandSummary = 'Replicant is a dissonant death metal band from New Jersey, formed in 2014.';

export const bandLinks = [
    { name: 'Bandcamp', url: 'https://replicantband.bandcamp.com' },
    { name: 'Spotify', url: 'https://open.spotify.com/artist/0D3rZuKDs7qaBtoFaQ6tJU' },
    { name: 'Instagram', url: 'https://www.instagram.com/replicantnj' },
    { name: 'Facebook', url: 'https://www.facebook.com/replicantband' },
    { name: 'Ampwall', url: 'https://ampwall.com/a/replicant' },
    { name: 'Metal Archives', url: 'https://www.metal-archives.com/bands/Replicant/3540411923' },
];

// Releases, newest first. The newest release's lineup stands in for the current members.
export async function getReleasesNewestFirst() {
    return (await getCollection('discography')).sort((a, b) =>
        b.data.datePublished.localeCompare(a.data.datePublished),
    );
}

const list = new Intl.ListFormat('en', { type: 'conjunction' });
export const listOf = (items: string[]) => list.format(items);

// Frontmatter format 'Vinyl · CD · Digital' (or 'CD / Digital') → 'vinyl, CD, and digital'
export const formatList = (format: string) =>
    listOf(format.split(/\s*[·/]\s*/).map((f) => (f === 'CD' ? f : f.toLowerCase())));

// ' via Transcending Obscurity Records', or ' (self-released)'
export const viaLabel = (label: string) =>
    /^self[- ]released$/i.test(label) ? ' (self-released)' : ` via ${label}`;
