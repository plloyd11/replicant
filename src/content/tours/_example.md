---
# HOW TO ADD A TOUR (this file starts with _ so the site skips it)
#
# 1. Copy this file to src/content/tours/<tour-name>.md, e.g. replicant-x-elitist-2027.md.
#    The file name becomes the page URL: /tours/replicant-x-elitist-2027/
# 2. Put the tour's images in src/assets/tours/<tour-name>/.
# 3. Add one show file per date in src/content/shows/ with `tour: '<tour-name>'`
#    (example at the bottom). Those dates also appear on /shows/ and the homepage.
# 4. When the tour is over and you want the page gone, delete the tour file, its show files
#    and its images, and add a redirect in public/_redirects.

title: 'Band × Replicant 2027 Tour' # page title and structured data
headliners: ['Band', 'Replicant'] # big hero names, joined by ×
tagline: '2027 Tour' # small line under the names
description: 'Band and Replicant hit the road together in 2027. Tour dates, tickets, and info.' # ~150 characters, for search results
poster: '../../assets/tours/<tour-name>/poster.jpg' # tour flyer; used as the share image

# Optional: hero background. heroImage alone gives a still background; add heroVideo for a looping
# muted video (heroImage then shows while it loads).
heroImage: '../../assets/tours/<tour-name>/hero.jpg'
heroVideo:
    mp4: 'https://example.b-cdn.net/<video-id>/play_720p.mp4'
    hls: 'https://example.b-cdn.net/<video-id>/playlist.m3u8' # optional

# Optional sections; leave any out and that section disappears.
bands:
    - name: 'Band'
      bio: 'One or two sentences about the band.'
      photo: '../../assets/tours/<tour-name>/band.jpg'
      photoAlt: 'Band, four members on a stage' # optional; defaults to the band name
      links: # any of bandcamp, spotify, instagram
          bandcamp: 'https://band.bandcamp.com'
          spotify: 'https://open.spotify.com/artist/...'
          instagram: 'https://www.instagram.com/band'
press:
    - quote: 'A real quote from a real review.'
      source: 'Publication'
      link: 'https://link-to-the-actual-article'
videos:
    - youtubeId: 'dQw4w9WgXcQ' # the part after watch?v=
      title: 'Band live at Venue, 2026'
---

Example show file for one tour date, src/content/shows/<tour-name>-philadelphia.md:

```yaml
---
title: 'Band × Replicant'
date: '2027-03-25'
venue: 'Milkboy'
city: 'Philadelphia'
region: 'PA'
country: 'US'
tickets: 'https://tickets.example.com/...' # leave out until tickets exist: shows "Tickets TBA"
tour: '<tour-name>'
with: ['Support Band'] # optional
flyer: '../../assets/tours/<tour-name>/philadelphia.png'
flyerAlt: 'Band and Replicant flyer for Philadelphia, March 25'
---
```
