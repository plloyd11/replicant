import { defineCollection, reference, z } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { existsSync, readdirSync } from 'node:fs';

// Astro's glob loader skips its cleanup when a folder has no matching files, so the last entry
// you delete (say, the final show or tour) would linger in the build cache and break the build
// once its images are gone. This clears the cached entries in that case.
function globAllowingEmpty(base: string): Loader {
    const loader = glob({ pattern: '**/[^_]*.md', base });
    const hasEntries = () =>
        existsSync(base) && readdirSync(base).some((f) => f.endsWith('.md') && !f.startsWith('_'));
    return {
        ...loader,
        load: async (context) => {
            if (!hasEntries()) {
                context.store.clear();
                return;
            }
            return loader.load(context);
        },
    };
}

const discography = defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/discography' }),
    schema: z.object({
        title: z.string(),
        slug: z.string(),
        releaseType: z.enum(['Full Length', 'EP', 'Split', 'Single']),
        releaseDate: z.string(),
        datePublished: z.string(),
        label: z.string(),
        format: z.string(),
        cover: z.string(),
        audioBase: z.string().optional(),
        tracks: z
            .array(
                z.object({
                    num: z.string(),
                    name: z.string(),
                    duration: z.string(),
                    file: z.string(),
                }),
            )
            .optional(),
        reviews: z
            .array(
                z.object({
                    quote: z.string(),
                    source: z.string(),
                    link: z.string(),
                }),
            )
            .optional(),
        musicVideos: z
            .array(
                z.object({
                    id: z.string(),
                    track: z.string(),
                }),
            )
            .optional(),
        lineup: z.array(
            z.object({
                name: z.string(),
                role: z.string(),
            }),
        ),
        credits: z.array(
            z.object({
                label: z.string(),
                text: z.string(),
            }),
        ),
        guestAppearances: z
            .array(
                z.object({
                    name: z.string(),
                    part: z.string(),
                }),
            )
            .optional(),
        numTracks: z.number(),
        albumReleaseType: z.string(),
        additionalArtists: z.array(z.string()).optional(),
        productFilterTerm: z.string().optional(),
    }),
});

// One file per show in src/content/shows/. A show drops off the site at the first deploy after its date.
const shows = defineCollection({
    loader: globAllowingEmpty('./src/content/shows'),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // the day Replicant plays, YYYY-MM-DD
            venue: z.string().optional(),
            city: z.string(),
            region: z.string(), // state or province, e.g. MD, ON
            country: z.string().length(2), // e.g. US, CA
            tickets: z.string().url().optional(),
            festival: z.object({ start: z.string(), end: z.string() }).optional(),
            tour: reference('tours').optional(), // file name in src/content/tours/, e.g. 'tombs-replicant-2026'
            with: z.array(z.string()).optional(), // other bands on the bill, shown as 'w/ ...'
            flyer: image(), // path relative to the show file, e.g. ../../assets/shows/mdf-2027.jpg
            flyerAlt: z.string(),
        }),
});

// One file per tour in src/content/tours/ → a page at /tours/<file-name>/. The tour's dates are
// shows whose `tour` field names it. See src/content/tours/_example.md (files starting with _ are skipped).
const tours = defineCollection({
    loader: globAllowingEmpty('./src/content/tours'),
    schema: ({ image }) =>
        z.object({
            title: z.string(), // 'Tombs × Replicant 2026 Tour': page title and structured data
            headliners: z.array(z.string()).min(1), // hero names, joined by ×
            tagline: z.string(), // line under the hero names, e.g. '2026 Tour'
            description: z.string(), // meta description, ~150 characters
            poster: image(), // tour flyer, used as the share image
            heroImage: image().optional(), // hero background (and video poster frame)
            heroVideo: z
                .object({ mp4: z.string().url(), hls: z.string().url().optional() })
                .optional(),
            bands: z
                .array(
                    z.object({
                        name: z.string(),
                        bio: z.string(),
                        photo: image(),
                        photoAlt: z.string().optional(),
                        links: z
                            .object({
                                bandcamp: z.string().url(),
                                spotify: z.string().url(),
                                instagram: z.string().url(),
                            })
                            .partial()
                            .default({}),
                    }),
                )
                .default([]),
            press: z
                .array(z.object({ quote: z.string(), source: z.string(), link: z.string().url() }))
                .default([]),
            videos: z.array(z.object({ youtubeId: z.string(), title: z.string() })).default([]),
        }),
});

export const collections = { discography, shows, tours };
