import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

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
    loader: glob({ pattern: '**/*.md', base: './src/content/shows' }),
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
            flyer: image(), // path relative to the show file, e.g. ../../assets/shows/mdf-2027.jpg
            flyerAlt: z.string(),
        }),
});

export const collections = { discography, shows };
