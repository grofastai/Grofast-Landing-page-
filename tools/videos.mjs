// Client videos for the home page.
//
// Each entry maps one edit master in `VIDEOS/Edited videos/` to the files the
// page actually serves. `npm run videos` transcodes them; `npm run build`
// writes the section. The masters are not in the repo — see
// tools/build-video-assets.mjs for why the small files are committed instead.
//
//   source    the filename in VIDEOS/Edited videos/, exactly as it is on disk
//   slug      names the output: assets/video/<slug>.mp4 + assets/img/video/<slug>.jpg
//   client    the real business name, spelled the way the business spells it
//   posterAt  seconds into the master to grab the still from
//   published the date it first went on this page, for the VideoObject markup
//
// The order of this list is the order the videos appear on the page, and it is
// set by the client rather than by date. Adding one puts it wherever you place
// it here.
//
// posterAt is per-video because these open on an animated title card and
// several close on a fade to black, so any fixed fraction picks a dead frame
// for someone. Check the poster after a run and nudge the number if it caught
// a blink or a caption mid-wipe.
export const videos = [
  { source: 'Nisha & Bala.mp4', slug: 'nisha-and-bala',
    client: 'Nisha & Bala', posterAt: 12, published: '2026-08-24' },
  { source: 'C -1  Daksha Bridal .mp4', slug: 'daksha-bridal',
    client: 'Daksha Bridal', posterAt: 23, published: '2026-08-24' },
  { source: 'MAYIL ACADEMY 2.mp4', slug: 'mayil-academy',
    client: 'Mayil Academy', posterAt: 18, published: '2026-08-24' },
  { source: '1.BGAUSS FEEDBACK ABOUT GROFAST.mov', slug: 'bgauss',
    client: 'BGauss Dealership', posterAt: 20, published: '2026-08-24' },
  { source: 'Tvs Chinnasamy 1.mp4', slug: 'tvs-chinnasammy',
    client: 'TVS Chinnasammy', posterAt: 12, published: '2026-08-24' },
];

/** How many placeholder tiles to show while the list is empty. */
export const PLACEHOLDERS = 4;

// The title and description a video is published under. Shared, because they
// go into two places that must agree — the VideoObject markup on the page and
// the <video:video> entry in the sitemap. Google treats a mismatch between
// them as a reason to trust neither.
export const videoTitle = (v) => v.client + ' on working with Grofast Digital';

// Says what the video *is*, never what the client said. These are in Tamil and
// nobody has transcribed them, and a description is quoted back by answer
// engines as though it came from the client. Set `says` on an entry above when
// there is a real transcript.
export const videoDescription = (v) => v.says
  || v.client + ' talking on camera about working with Grofast Digital, filmed at their own premises.';
