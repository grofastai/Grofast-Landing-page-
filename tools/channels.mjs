// Grofast's own channels — the accounts behind the influencer work, as opposed
// to the client accounts everywhere else on the page.
//
// `image` is the filename in IMAGES/our brands, normalised the way
// sync-images normalises it. A channel with no image still appears, as a
// lettered circle: a missing picture should not quietly drop a channel from
// the list, because the audience claim beside it counts that channel in.
// `youtube` is the channel's YouTube @handle where it has one; its subscriber
// count is kept current by tools/update-followers.mjs.
export const channels = [
  { handle: 'grofast_digital',  image: 'grofast.png',           youtube: '@Grofastdigitalyt' },
  { handle: 'kuttykarthi_vlog', image: 'kutty-karthi-vlog.png', youtube: '@KuttyKarthiVlogs' },
  { handle: 'masala_unlimit',   image: 'masala-unlimit.png',    youtube: '@MasalaUnlimit' },
  { handle: 'a2z_automobile',   image: 'atoz.png' },
  { handle: 'grofast_ai',       image: 'grofast-ai.png' },
];
