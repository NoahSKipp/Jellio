import { isBigRelease } from './changelogState.js';
export { shouldShowChangelogNotification, hasSeenLatestChangelog, markLatestChangelogSeen } from './changelogState.js';

// Add new releases at the top. For a big release (X.Y.0), also bump
// LATEST_BIG_CHANGELOG_VERSION in runtime/changelogState.js.
export const CHANGELOG_RELEASES = [
  {
    "version": "1.122.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.122.2",
    "summary": "The current episode frame in the episode row is no longer clipped at the top.",
    "highlights": [
      {
        "title": "Episode Highlight Frame Fixed",
        "description": "Added top clearance to the episode row so the current-episode frame and keyboard focus outline are no longer clipped along the top edge."
      }
    ]
  },
  {
    "version": "1.122.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.122.1",
    "summary": "Faster Home rows and TMDB virtual titles in end-screen recommendations.",
    "highlights": [
      {
        "title": "Faster Home Loading",
        "description": "Top Picks, the Holiday / Seasonal row, and What Others Are Watching now load eagerly with Home instead of waiting until you scroll to the bottom, and the TMDB seasonal lookup runs faster."
      },
      {
        "title": "TMDB Virtual Picks in More Like This",
        "description": "The end-screen More like this row now includes TMDB virtual titles even for brand-new releases with sparse TMDB recommendations, keeps library and virtual picks interleaved in TMDB order, and stops watched library titles from crowding out virtual picks."
      }
    ]
  },
  {
    "version": "1.122.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.122.0",
    "summary": "Ani-Sync now matches each season to the right AniList entry, including shows AniList splits into several entries.",
    "highlights": [
      {
        "title": "Seasons Match the Right Entry",
        "description": "Ani-Sync checks the entry it finds against the season's air date and episode count. When a season does not fit, it follows AniList's prequel and sequel entries and maps the episode onto the right one, so a season that AniList splits into stages, like JoJo's Steel Ball Run, lands on the right entries."
      },
      {
        "title": "Wrong Links Fix Themselves",
        "description": "A season that was linked to the wrong entry before is checked again on the next sync, and a fresh search finds the right one. Skipped episodes now write the matched AniList title to the log, and matches for later seasons show the AniList title and id in the Ani-Sync log. Progress already written to a wrong entry has to be corrected on AniList."
      }
    ]
  },
  {
    "version": "1.121.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.121.0",
    "summary": "Ani-Sync's Sync now no longer times out, and it stops retrying titles AniList cannot find.",
    "highlights": [
      {
        "title": "Sync Now Runs in the Background",
        "description": "Sync now in the Ani-Sync settings starts the sync on the server and shows live counts of what was checked, synced and failed, instead of waiting on one long request that timed out. Closing the page no longer loses progress."
      },
      {
        "title": "Fewer Repeated Misses",
        "description": "A title that AniList cannot find is remembered for a week, logged once and skipped on later runs. Western shows that only carry a plain Anime genre are no longer treated as anime, and the anime list refreshes in the background."
      }
    ]
  },
  {
    "version": "1.120.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.120.1",
    "summary": "Ani-Sync no longer logs a later season on the entry of an earlier one.",
    "highlights": [
      {
        "title": "Ani-Sync Seasons Fixed",
        "description": "A later season of a show, such as JoJo's Steel Ball Run after Stone Ocean, is no longer synced to the AniList or MyAnimeList entry of an earlier season. Ani-Sync now skips entries already used for another season, prefers the one that started in the season's year, and looks again when a season was linked to the wrong entry before. Entries that were already updated wrongly have to be corrected on AniList or MyAnimeList."
      }
    ]
  },
  {
    "version": "1.120.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.120.0",
    "summary": "The seasonal Home row now combines titles from your library with seasonal TMDB picks.",
    "highlights": [
      {
        "title": "Seasonal Row Filled From TMDB and Library",
        "description": "The seasonal row on Home now merges matching titles from your library with unplayed seasonal TMDB picks, deduplicated by item and TMDB ID. If either source fails, titles from the other still appear."
      }
    ]
  },
  {
    "version": "1.119.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.119.0",
    "summary": "No more phantom rewatches from idle sessions, clearer Mihon category import counts, and login settings moved to their own card.",
    "highlights": [
      {
        "title": "No More Phantom Rewatches",
        "description": "Completions now require an active, uncredited playback session, at least 40 percent of the runtime watched for a repeat, and a 24-hour cooldown. Idle timeouts from finished or paused sessions can no longer inflate watch counts or post fake Rewatched cards to the Feed."
      },
      {
        "title": "Mihon Category Counts",
        "description": "Importing a Mihon backup now reports how many categories were found in the backup and how many reached your Manga shelf, making missing category lists easy to trace."
      },
      {
        "title": "Dedicated Login Settings Card",
        "description": "Login settings now sit in their own Login card on the General tab instead of under Books & Manga Services."
      }
    ]
  },
  {
    "version": "1.118.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.118.0",
    "summary": "Forgot password can now just say that an email with instructions was sent.",
    "highlights": [
      {
        "title": "Email With Instructions",
        "description": "A new Forgot password mode in the plugin settings suits servers whose recovery email leads through an external flow such as Authentik. Jellio then shows that an email was sent, with a reminder to check the spam folder, instead of asking for a reset code. It works the same in the web app, Jellio TV and Jellio Android, and the reset code stays the default."
      }
    ]
  },
  {
    "version": "1.117.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.117.0",
    "summary": "Quick Connect on the Jellio login, and a forgot password address you can point at your own identity provider.",
    "highlights": [
      {
        "title": "Quick Connect Sign-In",
        "description": "The login screen now has a Use Quick Connect button. It shows a code to enter on a device that is already signed in, and signs you in as soon as it is approved. It only appears when Quick Connect is turned on in Jellyfin."
      },
      {
        "title": "Your Own Forgot Password Page",
        "description": "Admins can set a Forgot password URL in the plugin settings, for example an Authentik recovery flow. When it is set, Forgot password opens that address instead of Jellyfin's reset code, in the web app, Jellio TV and Jellio Android. Leave it empty to keep Jellyfin's reset code."
      },
      {
        "title": "Classic Sign-In Link Removed",
        "description": "The link to Jellyfin's own login page is gone, since Quick Connect now works on the Jellio login."
      }
    ]
  },
  {
    "version": "1.116.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.116.0",
    "summary": "Playback left paused for hours now ends on its own, so old sessions stop showing as active.",
    "highlights": [
      {
        "title": "Idle Sessions End on Their Own",
        "description": "A session paused on the same title for more than four hours is now ended by the server. Your place in the title is kept, nothing is marked as watched, and it stops appearing in Now Watching. Nobody is signed out, and pressing play again simply starts a fresh session."
      }
    ]
  },
  {
    "version": "1.115.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.115.1",
    "summary": "The More like this row now appears only when a title is really over, and it is ready when the credits roll.",
    "highlights": [
      {
        "title": "Only When a Show Is Over",
        "description": "Recommendations after a title now appear for movies and for series that have ended. A show that is still airing no longer shows them after its latest episode."
      },
      {
        "title": "Ready at the End",
        "description": "The suggestions and their posters are prepared while you watch, so the row is already there when playback ends. The selection highlight on the first and last poster is no longer cut off."
      }
    ]
  },
  {
    "version": "1.115.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.115.0",
    "summary": "After a movie or a series finale, a row of recommendations slides up with the first title selected.",
    "highlights": [
      {
        "title": "More Like This",
        "description": "When a movie or a series ends with nothing to play next, a row of recommendations rises from the bottom. Arrow keys move along it, Enter opens a title, and resting on one for a few seconds shows its artwork behind the row. Suggestions come from TMDB first, including titles you do not have yet, with similar titles from your library as a fallback."
      }
    ]
  },
  {
    "version": "1.114.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.114.2",
    "summary": "Continue Watching sorts correctly even when a session was never closed cleanly.",
    "highlights": [
      {
        "title": "Continue Watching Order",
        "description": "A title you started but never finished now gets its last played date as soon as playback starts or stops part way, so it sorts by when you really watched it instead of last. Closing the web player mid-playback now also ends the session properly."
      }
    ]
  },
  {
    "version": "1.114.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.114.1",
    "summary": "Manga details such as author, artist, description and genres are now loaded from the source when they are missing.",
    "highlights": [
      {
        "title": "Fuller Manga Details",
        "description": "A manga whose details were never loaded now has them fetched from its source once, so the Jellio apps can show its author, artist, status, description and genres."
      }
    ]
  },
  {
    "version": "1.114.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.114.0",
    "summary": "Removed books stay out of Continue Reading, reader cards get Remove actions, and Continue Watching is tidier.",
    "highlights": [
      {
        "title": "Removed Books Stay Removed",
        "description": "A book you remove from your library no longer returns to Continue Reading or Continue Listening, on any device. Manga you remove from Continue Reading stay removed everywhere until you read them again."
      },
      {
        "title": "Remove Actions on Reader Cards",
        "description": "Books, audiobooks and manga cards now offer Remove from continue reading, Remove from library and Mark as read or unread in their menu."
      },
      {
        "title": "Continue Watching Fixes",
        "description": "Remove from continue watching now only clears your place instead of marking the title watched, and the row is sorted by what you played most recently. A series shows richer details in the Jellio apps."
      }
    ]
  },
  {
    "version": "1.113.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.113.2",
    "summary": "Rewatching a show now keeps it in Continue Watching and Play resumes it.",
    "highlights": [
      {
        "title": "Rewatching Works",
        "description": "A show you are rewatching stays in Continue Watching even though its episodes are marked as watched, and a show watched all the way through continues after the last episode played instead of going back to episode 1."
      }
    ]
  },
  {
    "version": "1.113.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.113.1",
    "summary": "Removing a book nobody else reads now says so when its files could not be deleted.",
    "highlights": [
      {
        "title": "Honest Book Removal",
        "description": "When a book's files cannot be deleted from the server, the book is now taken out of the library and hidden, and the app says the files were kept. A removal that fails completely reports an error instead of success."
      }
    ]
  },
  {
    "version": "1.113.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.113.0",
    "summary": "A reading list for books, audiobooks and manga that you can share with friends.",
    "highlights": [
      {
        "title": "Reading List",
        "description": "Add books, audiobooks and manga to your own reading list from their pages, card menus and Discover. The Watchlist screen shows them in Reading and Listening rows below your movies and shows."
      },
      {
        "title": "Share Books With Friends",
        "description": "Add a book, audiobook or manga to a friend's reading list the same way you add a movie to their watchlist. They get a notification and see who added it."
      }
    ]
  },
  {
    "version": "1.112.9",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.9",
    "summary": "New episode notifications now wait until the episode actually has working streams.",
    "highlights": [
      {
        "title": "Notified When It Is Playable",
        "description": "A new episode or release is announced after its air date once the server can find working streams for it, instead of on the air date. Admins can switch back to air-date notifications in the plugin settings."
      }
    ]
  },
  {
    "version": "1.112.8",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.8",
    "summary": "The episode row opens on the episode you are up to, and removing a manga series from Continue reading now follows you across devices.",
    "highlights": [
      {
        "title": "Current Episode in the Episode Row",
        "description": "Opening an episode or a series scrolls the episode row to the current or next episode to watch and marks it with a Current episode label."
      },
      {
        "title": "Continue Reading Removals Sync",
        "description": "A manga series removed from Continue reading is remembered on the server, so the removal applies on every device until you read it again."
      }
    ]
  },
  {
    "version": "1.112.7",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.7",
    "summary": "Fixed Cast device discovery and added a persistent 12-hour rewatch cooldown to prevent duplicate feed entries.",
    "highlights": [
      {
        "title": "Accurate Cast Device Discovery",
        "description": "Filtered /Sessions queries to active devices within 5 minutes, excluded inactive or non-controllable sessions, and updated Smart TV detection so Jellio for macOS and web clients are no longer labeled as Smart TV."
      },
      {
        "title": "Rewatch Feed Cooldown",
        "description": "Added a persistent 12-hour cooldown in AchievementService between finishing a title and posting a rewatch, and between individual rewatches, preventing duplicate 'rewatched' feed spam."
      }
    ]
  },
  {
    "version": "1.112.6",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.6",
    "summary": "Fixed episode duration inflation and false placeholder failover at the end of playback.",
    "highlights": [
      {
        "title": "Accurate Duration & End-of-Playback Tracking",
        "description": "Stopped double-counting stream start offsets in video duration reconciliation and end-of-playback reporting, added server-side plausibility bounds in RealDurationController, and automatically pruned previously inflated real-duration entries."
      }
    ]
  },
  {
    "version": "1.112.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.5",
    "summary": "Improved logo image sharpness across Jellio Web by requesting full-quality 1200px logos.",
    "highlights": [
      {
        "title": "Crisp High-Quality Logos",
        "description": "Updated Jellio Web to request full-quality (quality=100) 1200px logos in the player loading overlay, hero carousel, stream picker, and library coverflow."
      }
    ]
  },
  {
    "version": "1.112.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.4",
    "summary": "Reorganized Jellyfin plugin settings into segmented tabs and added toggles for individual libraries and Books, Audiobooks, and Manga shelves.",
    "highlights": [
      {
        "title": "Segmented Plugin Settings & Library Toggles",
        "description": "Organized the Jellyfin Dashboard plugin configuration into focused segments (General & Libraries, Ani-Sync, Books & Manga, Playback & Live TV, Seasonal Themes, Admin Tools) and added server-wide toggles to hide specific libraries or Books, Audiobooks, and Manga shelves."
      }
    ]
  },
  {
    "version": "1.112.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.3",
    "summary": "Improved AniList batch sync reliability with rate-limit retries, pacing delays, and Season 2+ title fallbacks.",
    "highlights": [
      {
        "title": "AniList Rate-Limit Handling & Batch Pacing",
        "description": "Added automatic HTTP 429 retry-after backoff, detailed HTTP error reporting, pacing delays between batch sync items, and fallback title searches for Season 2+ anime with subtitled AniList names."
      }
    ]
  },
  {
    "version": "1.112.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.2",
    "summary": "Styled the Ani-Sync timeframe selector to match Jellio's pill controls.",
    "highlights": [
      {
        "title": "Ani-Sync Timeframe Selector Styling",
        "description": "Updated the Ani-Sync timeframe dropdown next to Sync Now to match Jellio's pill button and dark select styling."
      }
    ]
  },
  {
    "version": "1.112.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.1",
    "summary": "Ani-Sync timeframe sync selector (Recent, Last Week, Last Month, Last Year, All Time), adaptive Setup Guide modal, hidden server-configured Client ID/Secret fields, and centered empty activity text.",
    "highlights": [
      {
        "title": "Ani-Sync Timeframe Sync & Adaptive Setup Guide",
        "description": "Added a timeframe selector next to Sync Now (Recent, Last Week, Last Month, Last Year, All Time), a Setup Guide modal that adapts when server-wide Client IDs/Secrets are configured, hid redundant Client ID/Secret inputs when configured on the server, and centered the empty Recent Sync Activity text."
      }
    ]
  },
  {
    "version": "1.112.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.112.0",
    "summary": "Per-user Ani-Sync tracking for anime and manga, proactive stream warmup with Ready badges, smarter Top Picks, and typo-tolerant fuzzy search with Similar results.",
    "highlights": [
      {
        "title": "Per-User Ani-Sync (Anime & Manga)",
        "description": "Connect AniList, MyAnimeList, Shikimori, or Simkl per user in Settings with encrypted server-side credential storage, shared preferences across Jellio Web and Jellio TV, automatic anime playback and manga chapter reading sync, and manual Test and Sync Now controls."
      },
      {
        "title": "Expanded Stream Warmup & Ready Badge",
        "description": "Streams warm up proactively across Continue Watching, Next Up, detail pages, and backup sources, with a Ready badge shown in the stream picker for pre-warmed streams."
      },
      {
        "title": "Smarter Personal Top Picks",
        "description": "Top Picks uses weighted taste signals, recency decay, crew and cast affinity, and diversity caps while deduplicating against Because You Watched rows."
      },
      {
        "title": "Fuzzy Search & Similar Results",
        "description": "Search now handles typos, aliases, and alternate spellings with spelling suggestions, and includes an always-on Similar results row powered by your library."
      }
    ]
  },
  {
    "version": "1.111.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.111.0",
    "summary": "Richer actor pages with TMDB filmography, redesigned profile badges and friends section, and player episode transport controls.",
    "highlights": [
      {
        "title": "Rich Actor & Crew Pages",
        "description": "Actor and director pages now show full TMDB biographies, age and birthplace, IMDb and TMDB links, a weighted Known For row, and department filter tabs across their entire filmography."
      },
      {
        "title": "Redesigned Profile Badges & Friends Card",
        "description": "Your profile now includes a Friends card with avatars and pending requests, a live badge inspector bar, visible badge descriptions and rarity pills, and a Profile Privacy toggle in Settings and first-run setup."
      },
      {
        "title": "Player Transport & Skip Countdown",
        "description": "Jump to the previous or next episode right from the player control bar, and Skip Intro / Skip Credits buttons now show a 5-second countdown before hiding."
      },
      {
        "title": "Live Watchlist Updates",
        "description": "Your Watchlist screen stays in sync automatically when friends add new titles while you browse."
      }
    ]
  },
  {
    "version": "1.110.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.110.0",
    "summary": "Friends: add titles to each other's watchlists.",
    "highlights": [
      {
        "title": "Friends",
        "description": "Send a friend request from anyone's profile or from the new People screen. Once they accept, you can add titles to each other's watchlists."
      },
      {
        "title": "Add to a Friend's Watchlist",
        "description": "A new button on movie and series pages, and an entry in the card menu, lets you pick one or more friends. You see right away whether it was added, already on their list, or not visible to them."
      },
      {
        "title": "Who Added It",
        "description": "Titles a friend added to your watchlist show their avatar on the card, and you get a notification and a short summary when you open Jellio."
      },
      {
        "title": "Your Privacy",
        "description": "Choose whether friends may add to your watchlist and who may send you requests, and mute a friend at any time. Private profiles cannot be found or added."
      }
    ]
  },
  {
    "version": "1.109.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.109.1",
    "summary": "Watch Party works on current Jellyfin servers again, and offline mode opens your downloads.",
    "highlights": [
      {
        "title": "Watch Party Connection",
        "description": "Jellio now opens the live connection Watch Party needs in the way current Jellyfin servers accept, so joining a group starts the stream in sync instead of failing."
      },
      {
        "title": "Offline Library",
        "description": "When this device loses its connection, Jellio opens your downloads again, also after reloading the page without a connection."
      }
    ]
  },
  {
    "version": "1.109.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.109.0",
    "summary": "Faster start and playback, a fixed Watch Party join, and many reliability fixes.",
    "highlights": [
      {
        "title": "Faster Start",
        "description": "Jellio loads your rows while it checks the server, downloads less code at startup, serves its files from cache, and loads card images at the size they are shown."
      },
      {
        "title": "Quicker Playback",
        "description": "Playback is negotiated alongside the title's details, resting on Play prepares the stream ahead, ready and local streams start after two seconds of buffer, and the next episode reuses what was prepared for it."
      },
      {
        "title": "Watch Party Join Fixed",
        "description": "Joining a group no longer fails with an error when Jellyfin's own client starts after Jellio, Pause in a group stays in place, and skip segments come from one merged server source."
      },
      {
        "title": "Stays Signed In",
        "description": "A single rejected request no longer signs you out; Jellio checks with the server first and only signs out when the session really ended."
      },
      {
        "title": "Better Language Matching",
        "description": "Audio and subtitle languages now match across every ISO language code and name, and release dates, seasonal rows and player messages are translated."
      }
    ]
  },
  {
    "version": "1.108.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.108.0",
    "summary": "Now Playing user identification, remote stream handoff protection, and video player scrubber hover timestamps.",
    "highlights": [
      {
        "title": "Resilient Connection & Auto-Recovery",
        "description": "Multi-stage ping checks with backoff avoid false offline screens during transient network hiccups, and restore previous routes automatically on reconnection."
      },
      {
        "title": "Player Scrubber Hover Preview",
        "description": "Hovering over or dragging along the video scrubber displays a floating Netflix-style timestamp badge with dynamic chapter names."
      },
      {
        "title": "Account-Aware Now Playing Sessions",
        "description": "Now Playing active streams, reading sessions, and live TV broadcasts now return the owner's UserId to protect and restrict cross-device handoff."
      }
    ]
  },
  {
    "version": "1.107.7",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.107.7",
    "summary": "A maintenance release with no visible changes.",
    "highlights": [
      {
        "title": "Behind the Scenes",
        "description": "This version only updated the What's New notes for the multi-edition support added in 1.107.6."
      }
    ]
  },
  {
    "version": "1.107.6",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.107.6",
    "summary": "Multi-edition and cut recognition, version selector toggle, and stream picker filters.",
    "highlights": [
      {
        "title": "Multi-Edition & Alternate Cut Recognition",
        "description": "Automatically recognizes alternate versions including Noir / Black & White, Extended Edition, Director's Cut, Final Cut, and IMAX."
      },
      {
        "title": "Interactive Version Selector",
        "description": "Detail screens show a segmented version selector when multiple editions exist, automatically directing Play to the best stream of your selected cut."
      },
      {
        "title": "Stream Picker Edition Badges & Filters",
        "description": "Stream picker modal highlights detected editions and provides quick filter chips to browse sources by edition."
      }
    ]
  },
  {
    "version": "1.107.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.107.5",
    "summary": "Cross-device recommendation sync, one-click library genre enablement, and desktop settings alignment.",
    "highlights": [
      {
        "title": "Profile Recommendations Sync",
        "description": "Selected genre recommendations and custom genre rows now automatically synchronize with your Jellio user profile across Web, macOS, and TV."
      },
      {
        "title": "One-Click Library Genre Enablement",
        "description": "Searching for an existing library genre like Telenovela or Soap distinguishes enabled from available genres and offers a direct one-click button to activate it for Home."
      },
      {
        "title": "Desktop Settings Alignment",
        "description": "Cleaned up update card button alignment and section spacing in macOS desktop settings."
      }
    ]
  },
  {
    "version": "1.107.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.107.4",
    "summary": "Custom genre search and Home row management, moved configure button to Recommendations settings, and TMDB virtualization fallbacks.",
    "highlights": [
      {
        "title": "Custom Genre Search & Home Rows",
        "description": "Search and add custom categories like C-Drama, K-Drama, or Cyberpunk directly from Recommendations settings, cross-referenced with TMDB and populated as Home rows."
      },
      {
        "title": "Clean Home Screen Customization",
        "description": "The home screen customize button has moved into Settings > Recommendations, navigating to Home in edit mode with a streamlined layout."
      },
      {
        "title": "Robust Virtual Title Resolution",
        "description": "Titles without IMDb IDs now cleanly fall back to TMDB metadata in Gelato instead of stalling or 404ing."
      }
    ]
  },
  {
    "version": "1.107.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.107.3",
    "summary": "Instant action button responses, fast episode selector loading, and Coming Soon calendar optimizations.",
    "highlights": [
      {
        "title": "Instant Action Button Feedback",
        "description": "Watchlist, Mark as Seen, Like, and Dislike buttons now update their color and play their pop animation immediately on click while syncing in the background."
      },
      {
        "title": "Fast In-Page Episode Selector",
        "description": "Episode selectors on series and episode detail pages now load immediately without waiting on background stream checks."
      },
      {
        "title": "Reliable Coming Soon Row",
        "description": "Batched played-episode queries and lazy season schedule lookups make the Coming Soon row load much faster without timing out or caching transient TMDB errors."
      }
    ]
  },
  {
    "version": "1.107.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.107.2",
    "summary": "Instant Studio Hub progressive loading, longer BoxSets caching, and smoother card focus prefetching.",
    "highlights": [
      {
        "title": "Progressive Studio Hub Rendering",
        "description": "Studio Hubs now render their hero backdrop and genre filter chips progressively as soon as the first collection row loads instead of waiting for every row to finish."
      },
      {
        "title": "Instant Studio Hub Switching",
        "description": "Collection listings are now cached in memory and session storage for 10 minutes, making switching between Studio Hubs instantaneous."
      },
      {
        "title": "Smarter Focus Prefetch Throttling",
        "description": "Increased card focus prefetch debounce to 900ms to prevent rapid focus sweeps from queuing unnecessary background stream requests."
      }
    ]
  },
  {
    "version": "1.107.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.107.1",
    "summary": "Coming Soon season progression, virtual catalog import & pagination fixes, and offline download improvements.",
    "highlights": [
      {
        "title": "Coming Soon Airing Progression",
        "description": "Currently airing shows stay in Coming Soon after you finish the latest episode, automatically advancing to the next upcoming episode in the season with per-user schedule filtering."
      },
      {
        "title": "Virtual Catalog Imports & Modal Pagination",
        "description": "Fixed virtual catalog item registration with Gelato when opening titles from full row views, localized media type labels in modals, and resolved duplicate page offsets during infinite scrolling."
      },
      {
        "title": "Offline Downloads & Player Polish",
        "description": "Persisted live byte progress for the macOS Dock indicator, prevented double-seeking on arrow keys in the offline player, and refined local calendar day badges."
      }
    ]
  },
  {
    "version": "1.107.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.107.0",
    "summary": "Skipped episode auto-completion with anthology exemptions and active resume target priority.",
    "highlights": [
      {
        "title": "Skipped Episode Progression",
        "description": "Jumping forward to a later episode in a series automatically marks earlier unfinished episodes as watched, protecting your watch progress."
      },
      {
        "title": "Episodic Anthology Exemption",
        "description": "Anthology shows like Black Mirror, Love, Death & Robots, and The Twilight Zone are exempt from auto-completion so you can watch in any order."
      },
      {
        "title": "Active Resume Target Priority",
        "description": "Starting playback from a series detail page prioritizes your active in-progress episode from Continue Watching over Next Up."
      }
    ]
  },
  {
    "version": "1.106.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.106.2",
    "summary": "Skipped episode auto-completion with anthology exemptions and active resume target priority.",
    "highlights": [
      {
        "title": "Skipped Episode Progression",
        "description": "Jumping forward to a later episode in a series automatically marks earlier unfinished episodes as watched, protecting your watch progress."
      },
      {
        "title": "Episodic Anthology Exemption",
        "description": "Anthology shows like Black Mirror, Love, Death & Robots, and The Twilight Zone are exempt from auto-completion so you can watch in any order."
      },
      {
        "title": "Active Resume Target Priority",
        "description": "Starting playback from a series detail page prioritizes your active in-progress episode from Continue Watching over Next Up."
      }
    ]
  },
  {
    "version": "1.106.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.106.1",
    "summary": "Infinite full row modals, TMDB poster and metadata resolution, and multi-page catalog discovery.",
    "highlights": [
      {
        "title": "Infinite Full Row Modal",
        "description": "Opening any row menu now continuously paginates without premature cutoffs, loading new titles smoothly as you scroll."
      },
      {
        "title": "TMDB Posters & Metadata",
        "description": "Resolved an issue where row modal items appeared as empty grey placeholders. Virtual titles now render TMDB posters, ratings, and genre tags properly."
      },
      {
        "title": "Multi-Page TMDB Discovery",
        "description": "Genre rows with small local collections now discover multiple pages of popular titles from TMDB, preventing rows from staying stranded with 1-4 items."
      }
    ]
  },
  {
    "version": "1.106.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.106.0",
    "summary": "Infinite virtual rows, smart home row deduplication, enhanced remote cast to Smart TVs, and refined TMDB ratings badge.",
    "highlights": [
      {
        "title": "Infinite Virtual Rows",
        "description": "Genre rows on the home screen now load continuously as you scroll horizontally, dynamically discovering more titles via TMDB and on-demand catalog virtualization."
      },
      {
        "title": "Smart Row Deduplication",
        "description": "Sliding window deduplication prevents repetitive titles across adjacent genre collections while keeping personal rows (Continue Watching, Next Up, Watchlist, Favorites) completely untouched."
      },
      {
        "title": "Enhanced Smart TV Cast & Session Control",
        "description": "Seamless remote device discovery and session casting between Jellio Web and Jellio TV across your local network, with full support for remote play, pause, seek, and volume control."
      },
      {
        "title": "Modern TMDB Rating Badge",
        "description": "Upgraded TMDB rating indicators with the official compact two-line badge and vibrant linear gradient styling."
      },
      {
        "title": "Responsive Navigation & Data Safety",
        "description": "Navigation requests now immediately cancel in-flight loading so screens switch instantly without getting stuck, paired with atomic configuration writes and corruption recovery."
      }
    ]
  },
  {
    "version": "1.105.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.105.5",
    "summary": "Watched titles leave your Watchlist on their own, with a few Home and community fixes.",
    "highlights": [
      {
        "title": "Watchlist Cleans Itself",
        "description": "A title you finish watching is now removed from your Watchlist automatically, and the Watchlist view refreshes to match."
      },
      {
        "title": "Cleaner Today and Community Rows",
        "description": "Episodes with no stream available no longer show under Today, digital release dates that have already passed are ignored, and the Community row no longer fails when a title is hidden from someone."
      }
    ]
  },
  {
    "version": "1.105.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.105.4",
    "summary": "What others are watching on Jellyfin 12, and airing shows stay out of Next Up until their next episode is out.",
    "highlights": [
      {
        "title": "Responsive Navigation While Loading",
        "description": "Clicking navigation links while a screen is loading or retrying now immediately cancels the in-flight load and opens the requested page without getting stuck."
      },
      {
        "title": "Automatic Watchlist Cleanup",
        "description": "Watched movies and completely watched ended series are now automatically removed from your Watchlist (enabled by default, configurable in Settings > Playback)."
      },
      {
        "title": "Next Up and Unreleased Episodes",
        "description": "Next Up now skips episodes that have not aired yet, so a show you are caught up on waits until the new episode is out. Episodes airing today are held back from Next Up and badged as Today on the show page until their air time passes and at least one valid stream is available. Other unreleased episodes carry release badges such as Tomorrow, In 5 days, or Coming soon so you can see when they air before trying to play them."
      },
      {
        "title": "What Others Are Watching on Jellyfin 12",
        "description": "Fixed an incompatibility with Jellyfin 12.0 that kept the What others are watching row from loading."
      },
      {
        "title": "Upcoming Digital Releases",
        "description": "Already-released movies no longer show a false upcoming Digital release date from later streaming windows on the Upcoming calendar."
      }
    ]
  },
  {
    "version": "1.105.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.105.3",
    "summary": "Title pages open quickly while others are watching.",
    "highlights": [
      {
        "title": "Watching Now Without the Wait",
        "description": "What everyone else is watching is now worked out in the background every few minutes and right after someone starts or stops playing, instead of each time a home screen asks for it. Opening a new title no longer waits behind it."
      }
    ]
  },
  {
    "version": "1.105.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.105.2",
    "summary": "Films whose stream links expired play again.",
    "highlights": [
      {
        "title": "Expired Stream Links",
        "description": "When the server reports that a stream is not ready because its link expired, Jellio now asks for the title's streams again and goes on with that list, instead of trying every old stream and ending with no stream left."
      }
    ]
  },
  {
    "version": "1.105.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.105.1",
    "summary": "Switching to another stream holds up on a busy server.",
    "highlights": [
      {
        "title": "Finding the Next Stream",
        "description": "When a stream fails and the server is slow to send the list of other streams, Jellio now waits longer and otherwise uses the list it already had, instead of saying there is no other stream. If the list really can't be loaded you see that, with Try again."
      }
    ]
  },
  {
    "version": "1.105.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.105.0",
    "summary": "Fewer stand-in clips, faster starts, Ready sources and clearer Add Stream.",
    "highlights": [
      {
        "title": "No More Two Minute Placeholder",
        "description": "When a stream turns out to be the short, silent stand-in clip served for a release that couldn't be found, Jellio now notices while it plays and moves on to the next stream, also when the server is converting the stream on the way."
      },
      {
        "title": "Faster Starts",
        "description": "Titles in Continue Watching and Next Up, and the one in the banner, are prepared in the background while you browse, so they start sooner. This pauses while the tab is in the background or you are on data saver or mobile data."
      },
      {
        "title": "Adding Your Own Streams",
        "description": "Adding a stream now shows a spinner and a running timer and says some pages need a couple of minutes to open, and your own streams say they are opening instead of starting."
      },
      {
        "title": "Ready Sources",
        "description": "The stream picker marks sources that are already prepared on the server with a Ready badge; they start in about a second. With Prefer sources that are ready on, Jellio starts with one of them when it has the same quality, and never trades a better quality for a faster start."
      },
      {
        "title": "Faster Starts From Search",
        "description": "The top search results, and a result you rest on, are prepared in the background, and an open title page also gets its next stream ready, so pressing Play is quicker."
      }
    ]
  },
  {
    "version": "1.104.6",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.104.6",
    "summary": "Add Stream works on more sites.",
    "highlights": [
      {
        "title": "Streams From Pages With Bot Checks",
        "description": "A page that refuses a plain request, or hides its player behind a browser check, is now opened in a real browser on the server, with a check solver for the sites that need one. Adding such a link can take up to a couple of minutes."
      }
    ]
  },
  {
    "version": "1.104.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.104.5",
    "summary": "The video always comes back after picture in picture.",
    "highlights": [
      {
        "title": "Back From Picture in Picture",
        "description": "When the browser keeps the video in picture in picture after you return to the tab, Jellio now resets it, and if the browser still won't let go it picks the stream up again in the player at the same spot."
      }
    ]
  },
  {
    "version": "1.104.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.104.4",
    "summary": "Bring it back here works every time.",
    "highlights": [
      {
        "title": "Back From Picture in Picture",
        "description": "Bring it back here, or a click on the empty player, now always returns the video, and the picture in picture panel no longer gets stuck after the window has already closed."
      }
    ]
  },
  {
    "version": "1.104.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.104.3",
    "summary": "A small greeting fix.",
    "highlights": [
      {
        "title": "Late Night Greeting",
        "description": "The home screen now says Still up, name? instead of Still up?, name, in every language."
      }
    ]
  },
  {
    "version": "1.104.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.104.2",
    "summary": "Picture in picture comes back reliably.",
    "highlights": [
      {
        "title": "Back From Picture in Picture",
        "description": "Picture in picture that opened on its own now closes every time you return to the tab, and Bring it back here, or a click anywhere on the empty player, returns the video when it stays in its own window."
      }
    ]
  },
  {
    "version": "1.104.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.104.1",
    "summary": "Player fixes for watch party controls and picture in picture.",
    "highlights": [
      {
        "title": "Cleaner Player",
        "description": "The reaction bar and an empty bubble no longer show in the player outside Group Watch, and in a group the reactions sit above the seek bar instead of over it."
      },
      {
        "title": "Picture in Picture",
        "description": "Automatic picture in picture keeps working after moving to the next title, closes when you come back to the tab, and the player shows a button to bring the video back if it stays in its own window."
      }
    ]
  },
  {
    "version": "1.104.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.104.0",
    "summary": "Clearer, quicker stream switching.",
    "highlights": [
      {
        "title": "See the Switch Happen",
        "description": "Changing streams mid-playback now shows a card saying whether Jellio is connecting to or loading the new stream, and confirms by name once it plays."
      },
      {
        "title": "Quicker Switching",
        "description": "Your audio language is matched in a single request to the server, and switching away from a buffering stream swaps it in place instead of reopening the player."
      }
    ]
  },
  {
    "version": "1.103.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.103.0",
    "summary": "Smarter stream switching when a stream fails or keeps buffering.",
    "highlights": [
      {
        "title": "Switch Streams When Buffering",
        "description": "When a stream keeps stopping to buffer, Jellio offers to switch to another one and picks up right where you were. In Settings, under Playback, you can have it ask, switch on its own, or keep playing."
      },
      {
        "title": "Failover in Your Language",
        "description": "When a stream doesn't play, Jellio now tries streams in your preferred audio language first, or your menu language if you haven't set one, then multi-audio streams, and only then streams in other languages."
      }
    ]
  },
  {
    "version": "1.102.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.102.5",
    "summary": "Live TV badges show their names.",
    "highlights": [
      {
        "title": "Live TV Badge Names",
        "description": "Tuned In, Live Regular, Front Row Seat and Always On Air now show their names and descriptions, in every language, instead of an internal key."
      }
    ]
  },
  {
    "version": "1.102.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.102.4",
    "summary": "Jellio starts faster and fixes a few rough edges.",
    "highlights": [
      {
        "title": "Faster Start",
        "description": "Jellio now downloads only your display language instead of all seven, loads the release notes and Group Watch only when needed, and sends a lighter stylesheet, so the first page appears sooner, most of all on slower connections."
      },
      {
        "title": "Badge Names",
        "description": "Badges without a translation show their real name again instead of an internal key."
      },
      {
        "title": "Smoother Reading",
        "description": "Opening many comics in a row no longer slows the reader down over a long session."
      },
      {
        "title": "Simpler Seek Bar",
        "description": "The thumbnail preview when hovering the player's seek bar has been removed."
      }
    ]
  },
  {
    "version": "1.102.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.102.3",
    "summary": "Icons and the home banner show up sooner.",
    "highlights": [
      {
        "title": "Faster First Paint",
        "description": "Icons in the sidebar and on buttons no longer pop in after the rest of the page, and the home banner's picture starts loading the moment the page opens instead of after the app has started."
      }
    ]
  },
  {
    "version": "1.102.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.102.2",
    "summary": "A tidier Group Watch panel.",
    "highlights": [
      {
        "title": "Cleaner Group Watch",
        "description": "Start a group and Schedule now sit side by side with matching buttons, Private and host-only are clear on/off chips, and joining with a code has its own section. The panel no longer shows the page behind it through."
      }
    ]
  },
  {
    "version": "1.102.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.102.1",
    "summary": "Private parties now keep out anyone without the code or an invite.",
    "highlights": [
      {
        "title": "Private Means Private",
        "description": "Joining a private watch party now needs its code or an invite from someone in it, on every app. An invite lets you straight in without the code, and people already in the party can rejoin."
      }
    ]
  },
  {
    "version": "1.102.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.102.0",
    "summary": "Group Watch becomes watch parties, and groups stay in sync.",
    "highlights": [
      {
        "title": "Watch Parties",
        "description": "Group Watch now shows what each party is watching, how far in it is, who is there and who hosts it. Make a party private and share its code, or let only the host control playback; everyone else can ask the host to pause, play or jump."
      },
      {
        "title": "Plan a Party",
        "description": "Schedule a party for later with a title and the people you want. Invitees get a notification, can say they're in, and hear again when it starts."
      },
      {
        "title": "Start Together",
        "description": "A new title waits until everyone is ready, then counts down 3, 2, 1 for the whole group. Joining late? Pick between catching up with the group or starting from the beginning on your own."
      },
      {
        "title": "Chat on the Screen",
        "description": "Chat messages and reactions appear over the video, and a time like 41:40 in a message jumps the group there. After a party, the Feed shows who came and what you watched."
      },
      {
        "title": "Steadier Sync",
        "description": "Groups no longer stall in a pause loop or pull in your other devices, and the web player and Jellio TV can share a group under the same account."
      }
    ]
  },
  {
    "version": "1.101.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.101.1",
    "summary": "Better Live TV filters and quicker channel changes.",
    "highlights": [
      {
        "title": "Sports and Language Filters",
        "description": "Sports channels such as ESPN2 or TSN now sit under Sports instead of TV, and German stations like RTL or ProSieben are found under German."
      },
      {
        "title": "Quicker Channel Changes",
        "description": "Leaving a channel now stops it on the server straight away, so the next channel starts without waiting for the old one to time out."
      }
    ]
  },
  {
    "version": "1.101.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.101.0",
    "summary": "Add Stream can find streams on pages whose player is built by scripts.",
    "highlights": [
      {
        "title": "Streams From Any Page With a Player",
        "description": "When a linked page holds no stream in its HTML, Add Stream can now open it in a browser on the server and pick up what the player asks for, so channel and embed pages work as pasted. The server admin sets the stream finder address in Jellio's settings."
      }
    ]
  },
  {
    "version": "1.100.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.100.0",
    "summary": "Take shows out of Coming Soon.",
    "highlights": [
      {
        "title": "Remove from Coming Soon",
        "description": "Right click or press and hold a Coming Soon card to remove it. Handy for shows you tried once that would otherwise keep appearing while they air. It stays gone on all your devices and stops its release notifications; adding the title to your Watchlist brings it back."
      }
    ]
  },
  {
    "version": "1.99.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.99.2",
    "summary": "A slow or unreachable player no longer stops Add Stream.",
    "highlights": [
      {
        "title": "Add Stream Keeps Looking",
        "description": "When one of a channel page's players can't be reached, Jellio moves on to the next one instead of giving up with a timeout."
      }
    ]
  },
  {
    "version": "1.99.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.99.1",
    "summary": "Adding a stream from a channel page is quicker.",
    "highlights": [
      {
        "title": "Faster Stream Links",
        "description": "Pasting a channel page that offers several players no longer retries the same dead end, and gets more time to find a working stream."
      }
    ]
  },
  {
    "version": "1.99.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.99.0",
    "summary": "Adding a stream works on more sites.",
    "highlights": [
      {
        "title": "Better Stream Links",
        "description": "Adding a link to a page that offers several players, or whose player sits inside a second embedded player, now finds a working stream, so channel pages can be pasted as they are."
      }
    ]
  },
  {
    "version": "1.98.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.98.0",
    "summary": "Live TV in Now Playing, and badges for it.",
    "highlights": [
      {
        "title": "Live TV in Now Playing",
        "description": "Now Playing shows who is watching which channel or stream, with what is on. Picking a channel there tunes in to it."
      },
      {
        "title": "Live TV Badges",
        "description": "Four new badges for hours of Live TV: Tuned In, Live Regular, Front Row Seat and Always On Air. Your profile shows your Live TV time too."
      }
    ]
  },
  {
    "version": "1.97.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.97.0",
    "summary": "Broken channels and streams sort themselves out.",
    "highlights": [
      {
        "title": "Not Working Channels",
        "description": "A Live TV channel that fails to start for anyone on the server is marked Not working and folded away at the bottom, and changing channel skips it. One good start brings it back; busy tuners never count against a channel."
      },
      {
        "title": "Faster Dead-Link Marks",
        "description": "A stream in My streams that fails when you play it is marked straight away instead of waiting for the next check. Links that have not worked for two weeks are removed, with a notification; your server admin can change or turn that off."
      }
    ]
  },
  {
    "version": "1.96.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.96.0",
    "summary": "My streams know when a link stops working.",
    "highlights": [
      {
        "title": "Dead Link Check",
        "description": "Jellio checks your saved stream links every few hours. One that stops working is marked Not working in My streams and you get a notification, so you know to swap it."
      },
      {
        "title": "Stream Details",
        "description": "Adding a link picks up the page's description, picture and site name, and the best quality the stream offers."
      },
      {
        "title": "Tidy Channel Lists",
        "description": "Remove single channels from a channel list you added. They stay gone when the list is refreshed."
      }
    ]
  },
  {
    "version": "1.95.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.95.0",
    "summary": "Add your own streams to Live TV.",
    "highlights": [
      {
        "title": "My Streams",
        "description": "Add stream in Live TV takes a link to a stream, an M3U channel list or a web page with a live player. Jellio finds the stream and keeps it under My streams, with the same search and filters as your channels."
      },
      {
        "title": "Send Links from Your Phone",
        "description": "Jellio TV shows a code to scan: paste a link on your phone and it appears on the TV straight away."
      },
      {
        "title": "The Right Channel",
        "description": "Picking a channel in Live TV opens that channel again, not the first one in the list."
      }
    ]
  },
  {
    "version": "1.94.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.94.0",
    "summary": "Live TV filters and a complete Coming Soon.",
    "highlights": [
      {
        "title": "Filter Live TV",
        "description": "Narrow the channel list to Sports or regular TV, and to a language, worked out from each channel's name. Changing channel in the player follows the same filters."
      },
      {
        "title": "Coming Soon Shows Everything",
        "description": "New episodes of shows on your Watchlist appear in Coming Soon again, anime included, just as the Calendar listed them."
      }
    ]
  },
  {
    "version": "1.93.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.93.0",
    "summary": "Live TV comes to Jellio.",
    "highlights": [
      {
        "title": "Live TV",
        "description": "A Live TV page lists every channel with what is on now and how far along it is, your favourites first, with search and a 24 hour guide for each channel."
      },
      {
        "title": "Live Player",
        "description": "Change channel with the arrow keys, press I for now and next or G for the guide. Short drops in the signal are ridden out, and the channel is released as soon as you leave."
      }
    ]
  },
  {
    "version": "1.92.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.92.0",
    "summary": "Everything coming up, right on Home.",
    "highlights": [
      {
        "title": "Coming Soon Replaces the Calendar",
        "description": "New episodes and digital releases from your Watchlist now all live in the Coming Soon row on Home, labelled New episode or Digital release, and the Calendar tab is gone from the sidebar."
      }
    ]
  },
  {
    "version": "1.91.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.91.4",
    "summary": "A quicker first open in the browser.",
    "highlights": [
      {
        "title": "Faster First Paint",
        "description": "The page no longer waits for Google's Cast script and web font before showing anything, and cards stop asking for artwork a title doesn't have, so the art that exists shows sooner."
      }
    ]
  },
  {
    "version": "1.91.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.91.3",
    "summary": "Rows stay where you scrolled them.",
    "highlights": [
      {
        "title": "No More Jumping Rows",
        "description": "Scrolling a row while Home is still loading no longer snaps it back to the start each time another row arrives."
      }
    ]
  },
  {
    "version": "1.91.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.91.2",
    "summary": "Your own name and picture in the account switcher.",
    "highlights": [
      {
        "title": "Your Profile in the Switcher",
        "description": "After signing in through Jellyfin's own login page, the account switcher showed the server's name and a blank avatar. It now shows your name and profile picture."
      }
    ]
  },
  {
    "version": "1.91.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.91.1",
    "summary": "A lighter load on the server.",
    "highlights": [
      {
        "title": "Less Disk Work",
        "description": "Reading progress, intro and credits times and manga imports are kept in memory and saved in batches instead of rewriting large files on every change."
      }
    ]
  },
  {
    "version": "1.91.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.91.0",
    "summary": "Endless lists and smarter empty searches.",
    "highlights": [
      {
        "title": "Endless View All",
        "description": "Opening the full list of a genre, catalog or Studio Hub row is instant and keeps loading more titles as you scroll."
      },
      {
        "title": "Search Suggestions",
        "description": "When a search finds nothing, Jellio shows titles you have that are like it, with the same people, or from its genre."
      }
    ]
  },
  {
    "version": "1.90.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.90.2",
    "summary": "Recommendations that don't repeat themselves.",
    "highlights": [
      {
        "title": "No Namesakes",
        "description": "A \"Because you watched\" row no longer suggests the very title it is named after, or another version of it."
      }
    ]
  },
  {
    "version": "1.90.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.90.1",
    "summary": "Continue Watching without leftovers.",
    "highlights": [
      {
        "title": "Tidier Continue Watching",
        "description": "Episodes you've already watched, or that a show's Next Up has moved past, no longer linger in Continue Watching."
      }
    ]
  },
  {
    "version": "1.90.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.90.0",
    "summary": "Rewatches say so.",
    "highlights": [
      {
        "title": "Rewatched",
        "description": "Watching something again now shows as \"Rewatched\" in the feed instead of a second \"Watched\"."
      }
    ]
  },
  {
    "version": "1.89.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.89.5",
    "summary": "A shorter name for stream choices.",
    "highlights": [
      {
        "title": "Sources",
        "description": "\"Streams & Sources\" is now simply \"Sources\"."
      }
    ]
  },
  {
    "version": "1.89.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.89.4",
    "summary": "Headers that always load.",
    "highlights": [
      {
        "title": "Header Art Keeps Trying",
        "description": "A title's header now tries each of its backdrops, then its wide thumbnail, then a blurred poster, moving on whenever an image fails to load."
      }
    ]
  },
  {
    "version": "1.89.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.89.3",
    "summary": "Every title gets header art.",
    "highlights": [
      {
        "title": "Header Art Fallback",
        "description": "Titles without a backdrop now use their wide thumbnail for the header, or a blurred version of the poster, instead of an empty header."
      }
    ]
  },
  {
    "version": "1.89.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.89.2",
    "summary": "No more ghost \"Playing\" sessions.",
    "highlights": [
      {
        "title": "Paused Means Paused",
        "description": "A player left paused for 10 minutes now ends its session, so it stops showing as Playing for everyone. Press play to pick up where you left off."
      },
      {
        "title": "No Leftover Players",
        "description": "Switching titles quickly could leave an old player running in the background, reporting playback for days. Every player now shuts down properly."
      }
    ]
  },
  {
    "version": "1.89.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.89.1",
    "summary": "Faster start and casting that finds your TV.",
    "highlights": [
      {
        "title": "Quicker Start",
        "description": "Jellio no longer waits for your saved preferences before showing the first page."
      },
      {
        "title": "AirPlay for Long Movies",
        "description": "AirPlay now sends the TV a stream it can play straight away, so long movies start instead of sitting on the AirPlay screen."
      },
      {
        "title": "Casting on Android",
        "description": "On Android the cast menu now opens the phone's own device picker, so every Chromecast and Google TV on your network shows up."
      }
    ]
  },
  {
    "version": "1.89.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.89.0",
    "summary": "Each season gets its own look.",
    "highlights": [
      {
        "title": "Season by Season",
        "description": "Picking a season on a show's page now shows that season's own description, cast and backdrop where it has them, so a new season with a new cast looks the part."
      },
      {
        "title": "Sharper Player Backgrounds",
        "description": "The pause and loading screens use the show's or season's backdrop instead of stretching a small poster across the screen."
      },
      {
        "title": "Better German Feed",
        "description": "Feed entries read naturally in German (\"Folge 3 von … gesehen\"), and the doubled \"von\" is gone."
      }
    ]
  },
  {
    "version": "1.88.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.88.1",
    "summary": "Group Watch fixes.",
    "highlights": [
      {
        "title": "One Group at a Time",
        "description": "Starting or joining a Group Watch now takes you out of any group you're in on your other devices, so you can't end up in several groups at once."
      },
      {
        "title": "Invites Stay Dismissed",
        "description": "A Group Watch invite you've seen or clicked away no longer pops up again every time you reload, and old invites expire after 10 minutes."
      }
    ]
  },
  {
    "version": "1.88.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.88.0",
    "summary": "Behind-the-scenes fixes for Skip Intro and stream loading.",
    "highlights": [
      {
        "title": "Skip Intro Data",
        "description": "Jellio now identifies itself to TheIntroDB, the community database behind Skip Intro, so they can reach us before changing anything on their side."
      },
      {
        "title": "Streams Ready Sooner",
        "description": "With the latest Gelato, streams are fetched in the background again while you browse, so titles start faster."
      }
    ]
  },
  {
    "version": "1.87.13",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.13",
    "summary": "Title pages and libraries open again.",
    "highlights": [
      {
        "title": "Title Pages Work Again",
        "description": "Opening most titles, from Home or from search, showed \"Could not load that page\". Fixed."
      },
      {
        "title": "Libraries and Manga Fixed",
        "description": "Library pages, the bookshelf and the manga scanlator settings failed to load after the last update. They open normally again."
      },
      {
        "title": "Smaller Fixes",
        "description": "The keyboard's next-track key in the player, cover icons in Downloads and syncing your display language from the server work again."
      }
    ]
  },
  {
    "version": "1.87.12",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.12",
    "summary": "Steadier when your server is busy, and friendlier German.",
    "highlights": [
      {
        "title": "Rides Out Busy Moments",
        "description": "When your server is briefly busy or the connection drops for a moment, Jellio now quietly tries again instead of showing an error straight away."
      },
      {
        "title": "Saved Logins Stay Saved",
        "description": "A short server hiccup no longer forgets a saved profile. It is only removed if the server really says the login is no longer valid."
      },
      {
        "title": "German Says Du",
        "description": "The German translation now uses the informal Du everywhere."
      }
    ]
  },
  {
    "version": "1.87.11",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.11",
    "summary": "Fixes onboarding question mark tooltip cutoff at screen top and restores existing saved preferences when rerunning the setup wizard.",
    "highlights": [
      {
        "title": "Onboarding Wizard Improvements",
        "description": "Adjusted the question mark help tooltip position and margins to avoid top clipping, and properly restored existing user configurations when rerunning the setup wizard rather than resetting to hardcoded defaults."
      }
    ]
  },
  {
    "version": "1.87.10",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.10",
    "summary": "Fixes search result item navigation, resolves remote unimported metadata fallbacks, and enhances hero carousel candidate selection and slide transitions.",
    "highlights": [
      {
        "title": "Search Result Navigation Fix",
        "description": "Resolved an issue where opening search results triggered an error toast. Unimported remote titles now cleanly fall back to on-demand metadata import with robust type handling."
      },
      {
        "title": "Hero Carousel Reliability",
        "description": "Enhanced hero candidate filtering to require valid backdrop images and complete metadata, added image preloading, and fixed metadata sync across slide transitions."
      },
      {
        "title": "UI Localization Additions",
        "description": "Added missing home_action_details and core interface translation keys across all supported display languages."
      }
    ]
  },
  {
    "version": "1.87.9",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.9",
    "summary": "Adds default subtitle disable option to the onboarding setup wizard and playback preferences.",
    "highlights": [
      {
        "title": "Default Subtitle Disable Option",
        "description": "Added an explicit Off option for default subtitles in the onboarding wizard and playback settings, defaulting to off so users who do not want subtitles are not forced into automatic track selection."
      },
      {
        "title": "Streamlined Playback Preferences",
        "description": "Preferences sync smoothly to user configuration on the server, ensuring subtitle and audio choices persist across sessions and devices."
      }
    ]
  },
  {
    "version": "1.87.8",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.8",
    "summary": "Full achievement badge and stat localization, Netflix-style server preferences sync, dynamic catalog genre translations, and unified informal phrasing.",
    "highlights": [
      {
        "title": "Full Achievement and Badge Localization",
        "description": "All 46 achievement badges across reading, watching, binge streaks, and watch parties now feature translated names, descriptions, and unlock toasts across all 7 display languages."
      },
      {
        "title": "Netflix-Style Server Preferences Sync",
        "description": "User playback, display, and recommendation settings now sync seamlessly to the server profile across all devices."
      },
      {
        "title": "Dynamic Genre Catalog Translation",
        "description": "Home screen genre rows, settings genre selectors, and detail screen chips now translate catalog genres into the user display language."
      },
      {
        "title": "Profile Stats and Feed Grammar Refinements",
        "description": "Lifetime and monthly stats, relative timestamps, and activity feed descriptions now feature natural grammar and consistent informal phrasing."
      }
    ]
  },
  {
    "version": "1.87.7",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.7",
    "summary": "100% full localization coverage across all Jellio UI components, screens, toasts, and dialogs.",
    "highlights": [
      {
        "title": "Universal Interface Localization",
        "description": "Translates all toasts, confirmations, status indicators, audio mini-player controls, coverflow accessibility labels, and Group Watch messages across all 7 display languages."
      },
      {
        "title": "Vocabulary and Reading Study",
        "description": "Brings complete translation coverage to vocabulary decks, review sessions, flashcard intervals, dictionary lookups, and reading study tools."
      },
      {
        "title": "Manga and Bookshelf Polish",
        "description": "Localizes chapter search filters, source checking, download management, and category assignment dialogues with zero untranslated UI strings."
      }
    ]
  },
  {
    "version": "1.87.6",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.6",
    "summary": "Deep dive UI localization across all remaining screens and components.",
    "highlights": [
      {
        "title": "Full Screen Localization",
        "description": "Translates Library sort options, Calendar entries, Downloads offline banner and actions, Feed activity items, Profile tabs and statistics, Video Player controls, and Hero Carousel across all seven languages."
      },
      {
        "title": "Modal and Picker Translations",
        "description": "Localizes Avatar Picker options and upload feedback, Account Switcher dialogs, Book and Vocabulary actions, and Bookshelf search filters."
      },
      {
        "title": "Motion and Cache Preferences",
        "description": "Translates seasonal motion presets, home row cache descriptions, and save confirmations into user-selected languages."
      }
    ]
  },
  {
    "version": "1.87.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.5",
    "summary": "Comprehensive Settings translations and cross-device onboarding sync.",
    "highlights": [
      {
        "title": "Complete Settings Localization",
        "description": "Translates all remaining Settings cards, form fields, action buttons, status messages, recommendation controls, and category headers across all supported languages."
      },
      {
        "title": "Cross-Device Onboarding Synchronization",
        "description": "Persists onboarding status to server display preferences so accounts that completed or configured preferences never see the setup wizard repeatedly on other devices."
      },
      {
        "title": "Localized Greetings & Recommendations",
        "description": "Translates home greetings (Good morning, Still up?) and dynamic recommendation headers (Top Picks for You, Because you watched)."
      }
    ]
  },
  {
    "version": "1.87.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.4",
    "summary": "Full multi-language UI translation and localized Jellyfin metadata fetching.",
    "highlights": [
      {
        "title": "Comprehensive UI Localization",
        "description": "Translates all Jellio interface elements across the sidebar, navigation, home row titles, detail action buttons, card context menus, search, login, and settings into all supported display languages (English, German, Spanish, Polish, French, Italian, and Portuguese)."
      },
      {
        "title": "Localized Metadata & Culture Querying",
        "description": "Requests item titles, series descriptions, and overviews in the active display language from the Jellyfin server with automatic fallback to English when translations are unavailable."
      },
      {
        "title": "Language-Segmented Row Caching",
        "description": "Partitions offline row and item caches by active display language and automatically refreshes cached rows when switching languages so stale translations are never shown."
      }
    ]
  },
  {
    "version": "1.87.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.3",
    "summary": "Fix dropdown option contrast in audio and subtitle selection.",
    "highlights": [
      {
        "title": "Dropdown Dark Mode",
        "description": "Fixes an issue where audio and subtitle language dropdown options rendered white text on a white background by enforcing dark mode popups and high-contrast option styling."
      }
    ]
  },
  {
    "version": "1.87.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.2",
    "summary": "Do not prompt onboarding for established users with existing settings.",
    "highlights": [
      {
        "title": "Onboarding Polishing",
        "description": "Ensures the first-run onboarding setup wizard is strictly reserved for clean installs and does not prompt established users who already configured their preferences."
      }
    ]
  },
  {
    "version": "1.87.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.1",
    "summary": "Fix overlay mounting and session recovery on Jellyfin Web.",
    "highlights": [
      {
        "title": "Overlay Restoration",
        "description": "Fixes a module export resolution error that prevented Jellio from mounting its overlay over Jellyfin Web on startup."
      },
      {
        "title": "Reliable Session Recovery",
        "description": "Seamlessly restores active Jellyfin Web credentials from storage on startup without relying solely on console log interception."
      }
    ]
  },
  {
    "version": "1.87.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.87.0",
    "summary": "Guided setup wizard, new display languages, and cross-platform preference sync.",
    "highlights": [
      {
        "title": "Setup Wizard",
        "description": "A guided onboarding flow helps you configure your display language, audio and subtitle defaults, and reader preferences right from the start. You can also re-run the wizard at any time from Settings > About."
      },
      {
        "title": "Display Languages",
        "description": "Full interface localization is now available in English, German (Deutsch), Spanish (Español), French (Français), Italian (Italiano), Polish (Polski), and Portuguese (Português). Choosing a language also updates media descriptions to match your preference."
      },
      {
        "title": "Cross-Platform Preference Sync",
        "description": "Playback preferences configured on Jellio TV are automatically detected so you never have to re-enter them on Web."
      }
    ]
  },
  {
    "version": "1.86.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.86.3",
    "summary": "The Studio Hub glow sits behind the logo.",
    "highlights": [
      {
        "title": "Centred Hub Glow",
        "description": "The coloured glow in a Studio Hub's header is now centred behind the service's logo instead of off to its side, and radiates out further."
      }
    ]
  },
  {
    "version": "1.86.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.86.2",
    "summary": "Jellyfin's device list shows the right Jellio version.",
    "highlights": [
      {
        "title": "Correct Version in Jellyfin",
        "description": "Jellyfin's Devices and Dashboard now show the Jellio version you're running instead of 0.1.0. The Mac app shows up as Jellio for macOS with its own version."
      }
    ]
  },
  {
    "version": "1.86.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.86.1",
    "summary": "No more Skip Credits and Next Episode right as an episode starts.",
    "highlights": [
      {
        "title": "Skip Prompts at the Right Time",
        "description": "Episodes with an \"Opening Credits\" chapter, or bad credits timestamps, showed Skip Intro, Skip Credits and Next Episode all at once as they began. Credits now only count in the second half of an episode."
      }
    ]
  },
  {
    "version": "1.86.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.86.0",
    "summary": "A calmer sidebar and quicker, more colourful Studio Hubs.",
    "highlights": [
      {
        "title": "One-Tone Sidebar",
        "description": "The sidebar now uses the same colour as the page, like Jellio TV, and only lifts off with a shadow while it's open."
      },
      {
        "title": "Studio Hubs in Their Colours",
        "description": "Each Studio Hub's header is tinted in the service's own colour, from Netflix red to Crunchyroll orange."
      },
      {
        "title": "Faster Studio Hubs",
        "description": "Hub rows show up one by one as soon as each catalog answers, instead of the whole page waiting for the slowest one."
      },
      {
        "title": "Smoother Transitions",
        "description": "Backdrops on title pages and Studio Hubs fade in instead of popping in, and the Home hero's title and description fade between slides. Set Motion to Still or Off in Settings > Display to turn them off."
      }
    ]
  },
  {
    "version": "1.85.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.85.0",
    "summary": "Anime stays out of your other rows, and every Studio Hub has its logo.",
    "highlights": [
      {
        "title": "Anime Stays in Anime",
        "description": "Anime is now recognised much more reliably: anything from an anime catalog, with an anime database id, an Anime genre or made as animation in Japan. It no longer turns up in Home, Movies and Series. Update Gelato too, and run its Tag anime task once (it also runs on its own at startup)."
      },
      {
        "title": "More Studio Hub Logos",
        "description": "AMC+, Shudder, Discovery+ and Sky Go now show their logos instead of their name, on the web and on Jellio TV."
      }
    ]
  },
  {
    "version": "1.84.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.84.3",
    "summary": "A maintenance release with no visible changes.",
    "highlights": [
      {
        "title": "Behind the Scenes",
        "description": "This version only synced the What's New notes for the macOS app."
      }
    ]
  },
  {
    "version": "1.84.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.84.2",
    "summary": "A leftover Up Next setting is gone.",
    "highlights": [
      {
        "title": "Simpler Up Next Settings",
        "description": "The Up Next display timing setting is removed. Up Next appears when the credits start, and only for episodes with credits timestamps, so the setting no longer did anything."
      }
    ]
  },
  {
    "version": "1.84.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.84.1",
    "summary": "A maintenance release with no visible changes.",
    "highlights": [
      {
        "title": "Behind the Scenes",
        "description": "This version only added the What's New notes for 1.83.14 and 1.84.0."
      }
    ]
  },
  {
    "version": "1.84.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.84.0",
    "summary": "Skip Intro and Skip Credits now find timestamps for more shows.",
    "highlights": [
      {
        "title": "More Skip Intro Coverage",
        "description": "Jellio now uses the newest version of TheIntroDB, the community database behind Skip Intro and Skip Credits. More shows and movies have timestamps, and titles that only had a TVDB or IMDb id are now covered too."
      },
      {
        "title": "Right Episode, Any Order",
        "description": "Shows set to DVD, absolute or another episode order in Jellyfin now get the skip times for the episode you are actually watching."
      }
    ]
  },
  {
    "version": "1.83.14",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.14",
    "summary": "Genre rows show each title once and include descriptions.",
    "highlights": [
      {
        "title": "No More Duplicate Titles",
        "description": "Genre rows no longer show the same movie or show more than once, so every row is filled with different titles."
      },
      {
        "title": "Descriptions in Genre Rows",
        "description": "Titles in genre rows now come with their description, so it shows up right away when you browse them."
      }
    ]
  },
  {
    "version": "1.83.13",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.13",
    "summary": "Playback works again, and streams wrongly flagged as broken during the outage are trusted again.",
    "highlights": [
      {
        "title": "Streams Play Again",
        "description": "A stalled stream cache on the server made every stream time out, so Jellio cycled through all of them and reported that none worked. The cache is fixed and now restarts itself if it ever stalls, and stream lists no longer fill up with expired links."
      },
      {
        "title": "Forgiving Stream Health",
        "description": "Streams marked as broken during the outage are cleared. A stream that only times out is now remembered for two hours instead of two days, and only that exact stream is skipped, never other copies of the same release."
      }
    ]
  },
  {
    "version": "1.83.12",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.12",
    "summary": "A maintenance release with no visible changes.",
    "highlights": [
      {
        "title": "Behind the Scenes",
        "description": "This version contained no user-facing changes."
      }
    ]
  },
  {
    "version": "1.83.11",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.11",
    "summary": "Fix stream negotiation failover, restore transcode fallback retry, and repair failover Stop button cancellation.",
    "highlights": [
      {
        "title": "Resilient Stream Playback & Failover",
        "description": "Probing and negotiation timeouts no longer falsely mark streams as bad or trigger cascading failovers. Restored automatic server remux fallback when direct play fails before the first frame, and user-selected streams are immediately unflagged so they can be replayed."
      },
      {
        "title": "Failover Stop Button Fix",
        "description": "Clicking Stop on the retry overlay now immediately tears down the player and cancels pending negotiations, preventing unwanted retries."
      }
    ]
  },
  {
    "version": "1.83.10",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.10",
    "summary": "Fix genre row items endpoint MissingMethodException on Jellyfin 12 and add resilient DTO mapping fallback.",
    "highlights": [
      {
        "title": "Jellyfin 12 DTO Compatibility",
        "description": "Resolved a binary interface mismatch in IDtoService.GetBaseItemDtos by dynamically adapting to parameter count variations and adding graceful fallback to single-item conversion."
      }
    ]
  },
  {
    "version": "1.83.9",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.9",
    "summary": "Fix syntax error in player module that blocked playback screen rendering.",
    "highlights": [
      {
        "title": "Player Module Syntax Fix",
        "description": "Resolved a duplicate variable declaration in the player screen module that prevented the playback page from loading."
      }
    ]
  },
  {
    "version": "1.83.8",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.8",
    "summary": "Fix stream duplicate accumulation, multi-line release health isolation, and pre-negotiation failover.",
    "highlights": [
      {
        "title": "Scraper Sync Stream Deduplication",
        "description": "Repeated sync clones of the same scraper release are now cleanly deduplicated, keeping the newest synced proxy URL while preserving probed video and audio details."
      },
      {
        "title": "Seamless Stream Failover & Remuxing",
        "description": "Probed Matroska streams now consistently use server-side stream-copy remuxing to avoid static direct-play stalls, the failover overlay displays continuously during negotiation, and failed streams advance immediately to the next candidate."
      }
    ]
  },
  {
    "version": "1.83.7",

    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.7",
    "summary": "Fix stream health keying to isolate bad streams by unique ID and restore Chromium Matroska direct play.",
    "highlights": [
      {
        "title": "Accurate Stream Health Isolation",
        "description": "Failed streams are now keyed strictly by their unique media source ID, preventing a single failed stream from flagging other streams for the same title, and automatically purging legacy poisoned keys."
      },
      {
        "title": "Restored Matroska Direct Play & Smooth Loading",
        "description": "Restored native Matroska container probing for Chromium browsers so compatible streams direct-play without server transcode stalls, and kept loading artwork active until video frames genuinely render."
      }
    ]
  },
  {
    "version": "1.83.6",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.6",
    "summary": "Matroska stream remuxing, loading backdrop persistence, and deferred subtitle extraction fixes.",
    "highlights": [
      {
        "title": "Matroska Remux Playback",
        "description": "Probed MKV streams now consistently use server-side fragmented MP4 remuxing rather than attempting direct Matroska playback in browsers that only support metadata parsing."
      },
      {
        "title": "Persistent Loading Artwork & Deferred Subtitles",
        "description": "The title backdrop and pulsing logo now appear immediately during stream negotiation and stay visible until video frames are ready to play, while embedded subtitle extraction waits until playback starts."
      }
    ]
  },
  {
    "version": "1.83.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.5",
    "summary": "Stream failover accuracy and replay reliability fixes for previously played streams.",
    "highlights": [
      {
        "title": "Accurate Bad Stream Tracking",
        "description": "Failed streams are now keyed by their unique source ID and release filename rather than the shared quality tier header, preventing a single failed stream from flagging all streams in that tier."
      },
      {
        "title": "Reliable Replay for Probed Streams",
        "description": "Previously played streams now fall back to server transcoding if direct play fails before the first frame, normalize comma-separated container names, and cap placeholder detection to short clips under 3 minutes."
      }
    ]
  },
  {
    "version": "1.83.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.4",
    "summary": "Placeholder stub filtering fix and removal of single-stream auto-pick.",
    "highlights": [
      {
        "title": "Accurate Placeholder Filtering",
        "description": "Unprobed stubs with default Unknown video ranges or sub-megabyte stub sizes are now cleanly recognized as empty and routed to the Digital Release Filter card."
      },
      {
        "title": "Always Show Stream Picker",
        "description": "Removed automatic playback when only a single stream is returned so you can always inspect or refresh the available source first."
      }
    ]
  },
  {
    "version": "1.83.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.3",
    "summary": "Nuvio-style Digital Release Filter card and relaxed single-stub stream detection.",
    "highlights": [
      {
        "title": "Digital Release Filter Card",
        "description": "When no playable streams are found, the stream picker now displays a Digital Release Filter card with refresh and provider controls."
      },
      {
        "title": "Relaxed Stream Detection",
        "description": "Only treats a title as having no streams when a single media source returns with no quality, codec, bitrate, or audio metadata."
      }
    ]
  },
  {
    "version": "1.83.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.2",
    "summary": "Stream resolution improvements and placeholder detection fixes.",
    "highlights": [
      {
        "title": "Stream Detection Refinement",
        "description": "Refined stream detection preserves valid .strm and debrid releases while cleanly filtering placeholder stubs."
      }
    ]
  },
  {
    "version": "1.83.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.1",
    "summary": "A maintenance release with no visible changes.",
    "highlights": [
      {
        "title": "Behind the Scenes",
        "description": "This version contained no user-facing changes."
      }
    ]
  },
  {
    "version": "1.83.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.83.0",
    "summary": "Community watching performance boost, placeholder stream handling, and customize improvements.",
    "highlights": [
      {
        "title": "Lightning-Fast Community Watching",
        "description": "Multi-tier server caching, parallelized user queries, and background pre-warming make What Others Are Watching load in milliseconds."
      },
      {
        "title": "Placeholder Stream Protection",
        "description": "Unreleased titles and library stubs now cleanly display digital release prompts inside the stream picker instead of attempting to play invalid files."
      },
      {
        "title": "Home Customize Title Cleanup",
        "description": "Row titles in home edit mode now cleanly display row names without trailing chevron symbols."
      }
    ]
  },
  {
    "version": "1.82.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.82.0",
    "summary": "Streaming optimizations and stability improvements.",
    "highlights": [
      {
        "title": "Streaming Optimization",
        "description": "Stream resolution improvements and performance enhancements."
      }
    ]
  },
  {
    "version": "1.81.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.81.0",
    "summary": "Complete version history in About and notification cleanup.",
    "highlights": [
      {
        "title": "Complete Version History",
        "description": "Settings > About now features complete version history across all releases."
      },
      {
        "title": "Notification Cleanup",
        "description": "Stale changelog notifications and dismiss states are automatically cleaned up on major updates."
      }
    ]
  },
  {
    "version": "1.80.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.80.1",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "1.80.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.80.0",
    "summary": "Screen Wake Lock, global media keys, desktop playback sync, and UI performance enhancements.",
    "highlights": [
      {
        "title": "Screen Wake Lock",
        "description": "The video player now keeps your screen awake automatically during playback, even on long scenes without mouse movement."
      },
      {
        "title": "Global Media Keys & Desktop Sync",
        "description": "Control playback using hardware media keys (Play/Pause, Next Track, Previous Track) and seamlessly sync state with the desktop app."
      },
      {
        "title": "Expandable What's New",
        "description": "Settings > About now features cleanly collapsed expandable cards for past release notes."
      },
      {
        "title": "Instant Screen Loading",
        "description": "Secondary screens and modules load dynamically on demand, cutting initial startup and bundle parse time."
      }
    ]
  },
  {
    "version": "1.79.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.79.1",
    "summary": "UI refinements and What's New display improvements.",
    "highlights": [
      {
        "title": "Expandable What's New",
        "description": "What's New in Settings is now cleanly collapsed with an interactive chevron so it never dominates the About page."
      },
      {
        "title": "Instant Screen Loading",
        "description": "Secondary screens and modules are loaded dynamically on demand, cutting initial bundle parse time."
      }
    ]
  },
  {
    "version": "1.79.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.79.0",
    "summary": "New Recommendations row, custom recommendation settings, manga chapter art fallback, and performance optimizations.",
    "highlights": [
      {
        "title": "What Others Are Watching",
        "description": "A new row on your home screen highlights what friends and family on your server are actively streaming or recently finished, complete with viewer avatars."
      },
      {
        "title": "Recommendations Settings",
        "description": "A new dedicated Settings tab lets you manage which users appear in your social watching row, or toggle the row off entirely."
      },
      {
        "title": "Genre Row Customization",
        "description": "Take control of your home feed: select and order your favorite genre rows directly from Recommendations settings."
      },
      {
        "title": "Manga Chapter Cover Fallback",
        "description": "Chapters without individual thumbnails automatically use the overall manga series cover art."
      },
      {
        "title": "Performance & Speed Improvements",
        "description": "Server-side caching for genres and watching activity reduces database load for faster, smoother browsing."
      }
    ]
  },
  {
    "version": "1.78.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.78.0",
    "summary": "Community row ahead of per-title recommendations, drop More with rows",
    "highlights": [
      {
        "title": "Home",
        "description": "Community row ahead of per-title recommendations, drop More with rows"
      }
    ]
  },
  {
    "version": "1.77.8",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.77.8",
    "summary": "Stream recommendation and library rows, restore community row",
    "highlights": [
      {
        "title": "Home",
        "description": "Stream recommendation and library rows, restore community row"
      }
    ]
  },
  {
    "version": "1.77.7",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.77.7",
    "summary": "Build fixes for the genre cache",
    "highlights": [
      {
        "title": "Genres",
        "description": "Build fixes for the genre cache"
      },
      {
        "title": "Home",
        "description": "Never wait on the community row, render every row as it arrives, cache genres on the server"
      }
    ]
  },
  {
    "version": "1.77.6",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.77.6",
    "summary": "Fall back to overall manga series cover when chapter has no image",
    "highlights": [
      {
        "title": "Card",
        "description": "Fall back to overall manga series cover when chapter has no image"
      },
      {
        "title": "Metadata",
        "description": "Fall back to manga series and folder covers when Chaptarr has no cover"
      }
    ]
  },
  {
    "version": "1.77.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.77.5",
    "summary": "No lightning while reading, listening or watching",
    "highlights": [
      {
        "title": "Seasonal",
        "description": "No lightning while reading, listening or watching"
      },
      {
        "title": "Manga",
        "description": "Read a chapter's number from its name when the source gives none"
      },
      {
        "title": "Manga",
        "description": "Keep saved chapters from other sources out of a streamed series"
      }
    ]
  },
  {
    "version": "1.77.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.77.4",
    "summary": "No placeholder streams for unreleased titles",
    "highlights": [
      {
        "title": "Streams",
        "description": "No placeholder streams for unreleased titles"
      }
    ]
  },
  {
    "version": "1.77.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.77.3",
    "summary": "Look for streams quietly",
    "highlights": [
      {
        "title": "Detail",
        "description": "Look for streams quietly"
      },
      {
        "title": "Detail",
        "description": "Reopen title pages instantly from what was last seen"
      }
    ]
  },
  {
    "version": "1.77.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.77.2",
    "summary": "Show the show's art on episode cards in landscape rows",
    "highlights": [
      {
        "title": "Home",
        "description": "Show the show's art on episode cards in landscape rows"
      },
      {
        "title": "Detail",
        "description": "Load title info without resolving streams"
      },
      {
        "title": "Revert",
        "description": "Keep episode stills on Jellio's own episode cards"
      }
    ]
  },
  {
    "version": "1.77.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.77.1",
    "summary": "Find watched shows from episode history and wait longer for new seasons",
    "highlights": [
      {
        "title": "Calendar",
        "description": "Find watched shows from episode history and wait longer for new seasons"
      }
    ]
  },
  {
    "version": "1.77.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.77.0",
    "summary": "Add a Display category with a seasonal motion level",
    "highlights": [
      {
        "title": "Settings",
        "description": "Add a Display category with a seasonal motion level"
      }
    ]
  },
  {
    "version": "1.76.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.76.0",
    "summary": "Show manga search results source by source",
    "highlights": [
      {
        "title": "Manga",
        "description": "Show manga search results source by source"
      },
      {
        "title": "Manga",
        "description": "Fall back to AniList covers for chapters read from a source"
      },
      {
        "title": "Maintenance",
        "description": "Accept either dotnet test summary format"
      }
    ]
  },
  {
    "version": "1.75.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.75.0",
    "summary": "Persistent row cache shared across tabs",
    "highlights": [
      {
        "title": "Home",
        "description": "Persistent row cache shared across tabs"
      },
      {
        "title": "Home",
        "description": "Refresh rows when coming back, drop rows that are too old"
      },
      {
        "title": "Search",
        "description": "Show library titles first and fill in as results arrive"
      }
    ]
  },
  {
    "version": "1.74.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.74.3",
    "summary": "Ensure google cast compatibility with dedicated mp4 stream and metadata",
    "highlights": [
      {
        "title": "Cast",
        "description": "Ensure google cast compatibility with dedicated mp4 stream and metadata"
      }
    ]
  },
  {
    "version": "1.74.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.74.2",
    "summary": "Isolate sidepanels to prevent mutual reveal and scrolling lockups",
    "highlights": [
      {
        "title": "Player",
        "description": "Isolate sidepanels to prevent mutual reveal and scrolling lockups"
      }
    ]
  },
  {
    "version": "1.74.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.74.1",
    "summary": "Clearer stream badges, HD detection and failover overlay",
    "highlights": [
      {
        "title": "Player",
        "description": "Clearer stream badges, HD detection and failover overlay"
      }
    ]
  },
  {
    "version": "1.74.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.74.0",
    "summary": "Video transcode policy to avoid server-side video re-encodes",
    "highlights": [
      {
        "title": "Player",
        "description": "Video transcode policy to avoid server-side video re-encodes"
      },
      {
        "title": "Player",
        "description": "Judge unprobed streams by their AIOStreams name"
      },
      {
        "title": "Player",
        "description": "Log Jellyfin's transcode reasons and the client"
      },
      {
        "title": "Player",
        "description": "Mark streams that need a video re-encode in the Sources panel"
      }
    ]
  },
  {
    "version": "1.73.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.73.1",
    "summary": "Episode panel shows only the chosen season and opens on the current episode",
    "highlights": [
      {
        "title": "Player",
        "description": "Episode panel shows only the chosen season and opens on the current episode"
      }
    ]
  },
  {
    "version": "1.73.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.73.0",
    "summary": "Try the next stream when one doesn't play",
    "highlights": [
      {
        "title": "Player",
        "description": "Try the next stream when one doesn't play"
      }
    ]
  },
  {
    "version": "1.72.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.72.0",
    "summary": "Adjustable pre-buffer for smoother 4K playback",
    "highlights": [
      {
        "title": "Player",
        "description": "Adjustable pre-buffer for smoother 4K playback"
      }
    ]
  },
  {
    "version": "1.71.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.71.0",
    "summary": "Make the top tier of each badge group harder to reach",
    "highlights": [
      {
        "title": "Achievements",
        "description": "Make the top tier of each badge group harder to reach"
      }
    ]
  },
  {
    "version": "1.70.6",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.70.6",
    "summary": "Recognise Gelato's placeholder by the title's own name",
    "highlights": [
      {
        "title": "Streams",
        "description": "Recognise Gelato's placeholder by the title's own name"
      }
    ]
  },
  {
    "version": "1.70.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.70.5",
    "summary": "Keep GIF pictures animated",
    "highlights": [
      {
        "title": "Announcements",
        "description": "Keep GIF pictures animated"
      }
    ]
  },
  {
    "version": "1.70.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.70.4",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "1.70.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.70.3",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "1.70.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.70.2",
    "summary": "Say no streams are available instead of offering Gelato's placeholder",
    "highlights": [
      {
        "title": "Streams",
        "description": "Say no streams are available instead of offering Gelato's placeholder"
      }
    ]
  },
  {
    "version": "1.70.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.70.1",
    "summary": "A visible Choose image button, plus paste and drop",
    "highlights": [
      {
        "title": "Announcements",
        "description": "A visible Choose image button, plus paste and drop"
      },
      {
        "title": "Listen",
        "description": "Count listening time toward lifetime stats"
      }
    ]
  },
  {
    "version": "1.70.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.70.0",
    "summary": "Attach a picture to an announcement",
    "highlights": [
      {
        "title": "Announcements",
        "description": "Attach a picture to an announcement"
      }
    ]
  },
  {
    "version": "1.69.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.69.1",
    "summary": "Keep the mini player above the mobile nav and its play icon visible",
    "highlights": [
      {
        "title": "Listen",
        "description": "Keep the mini player above the mobile nav and its play icon visible"
      }
    ]
  },
  {
    "version": "1.69.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.69.0",
    "summary": "Every content type chip always shown, and finished manga series post",
    "highlights": [
      {
        "title": "Feed",
        "description": "Every content type chip always shown, and finished manga series post"
      },
      {
        "title": "Feed",
        "description": "Only post a finished manga series when the series is completed"
      }
    ]
  },
  {
    "version": "1.68.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.68.0",
    "summary": "Show the time a click jumps to when hovering the mini player bar",
    "highlights": [
      {
        "title": "Listen",
        "description": "Show the time a click jumps to when hovering the mini player bar"
      },
      {
        "title": "Listen",
        "description": "Volume controls and hover time preview on both audiobook players"
      }
    ]
  },
  {
    "version": "1.67.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.67.2",
    "summary": "Mini player progress that fills as it plays, and trailers that play",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Mini player progress that fills as it plays, and trailers that play"
      }
    ]
  },
  {
    "version": "1.67.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.67.1",
    "summary": "Visible back-skip button and a single play/pause icon",
    "highlights": [
      {
        "title": "Listen",
        "description": "Visible back-skip button and a single play/pause icon"
      }
    ]
  },
  {
    "version": "1.67.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.67.0",
    "summary": "Send an announcement to one user or to everyone",
    "highlights": [
      {
        "title": "Announcements",
        "description": "Send an announcement to one user or to everyone"
      }
    ]
  },
  {
    "version": "1.66.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.66.1",
    "summary": "Keep the device name plain ASCII so signed-in requests aren't rejected",
    "highlights": [
      {
        "title": "Auth",
        "description": "Keep the device name plain ASCII so signed-in requests aren't rejected"
      }
    ]
  },
  {
    "version": "1.66.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.66.0",
    "summary": "Filter the feed by content type",
    "highlights": [
      {
        "title": "Feed",
        "description": "Filter the feed by content type"
      }
    ]
  },
  {
    "version": "1.65.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.65.0",
    "summary": "Keep anime to the Anime library, and only post finished reading to the feed",
    "highlights": [
      {
        "title": "Feature",
        "description": "Keep anime to the Anime library, and only post finished reading to the feed"
      }
    ]
  },
  {
    "version": "1.64.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.64.0",
    "summary": "Show which kind of device each session plays on",
    "highlights": [
      {
        "title": "Now-playing",
        "description": "Show which kind of device each session plays on"
      },
      {
        "title": "Offline",
        "description": "Recover from a false offline state after leaving the tab"
      }
    ]
  },
  {
    "version": "1.63.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.63.0",
    "summary": "Add a Requests page and per-reader removal for books and audiobooks",
    "highlights": [
      {
        "title": "Books",
        "description": "Add a Requests page and per-reader removal for books and audiobooks"
      },
      {
        "title": "Books",
        "description": "Show Requested and Downloaded instead of Listen for books not in the library yet"
      },
      {
        "title": "Books",
        "description": "Format the requests entry initializer"
      }
    ]
  },
  {
    "version": "1.62.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.62.0",
    "summary": "Add quality filter chips that combine with language chips",
    "highlights": [
      {
        "title": "Streams",
        "description": "Add quality filter chips that combine with language chips"
      }
    ]
  },
  {
    "version": "1.61.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.61.3",
    "summary": "Hoist screenTornDown to top of renderPlayer to resolve TDZ ReferenceError",
    "highlights": [
      {
        "title": "Player",
        "description": "Hoist screenTornDown to top of renderPlayer to resolve TDZ ReferenceError"
      }
    ]
  },
  {
    "version": "1.61.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.61.2",
    "summary": "Encapsulate seasonal query in api.js to avoid unexported imports",
    "highlights": [
      {
        "title": "Seasonal",
        "description": "Encapsulate seasonal query in api.js to avoid unexported imports"
      }
    ]
  },
  {
    "version": "1.61.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.61.1",
    "summary": "Export dedupe function from recommend.js",
    "highlights": [
      {
        "title": "Recommend",
        "description": "Export dedupe function from recommend.js"
      },
      {
        "title": "Maintenance",
        "description": "Add actions write permission to release workflow"
      }
    ]
  },
  {
    "version": "1.61.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.61.0",
    "summary": "Add seasonal recommendations row below Top Picks for You",
    "highlights": [
      {
        "title": "Home",
        "description": "Add seasonal recommendations row below Top Picks for You"
      },
      {
        "title": "Maintenance",
        "description": "Trigger publish plugin workflow automatically on release"
      }
    ]
  },
  {
    "version": "1.60.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.60.3",
    "summary": "Properly teardown wheel, dblclick, and wake listeners on cleanup",
    "highlights": [
      {
        "title": "Player",
        "description": "Properly teardown wheel, dblclick, and wake listeners on cleanup"
      },
      {
        "title": "Player",
        "description": "Remove up next timer from player popover and remove redundant topbar keyboard button"
      }
    ]
  },
  {
    "version": "1.60.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.60.2",
    "summary": "Fix google cast sdk initialization and remote playback in chrome android pwa",
    "highlights": [
      {
        "title": "Cast",
        "description": "Fix google cast sdk initialization and remote playback in chrome android pwa"
      }
    ]
  },
  {
    "version": "1.60.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.60.1",
    "summary": "Fix manga pinch-zoom page jumping and pdf zoom left-side cutoff",
    "highlights": [
      {
        "title": "Reader",
        "description": "Fix manga pinch-zoom page jumping and pdf zoom left-side cutoff"
      }
    ]
  },
  {
    "version": "1.60.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.60.0",
    "summary": "Richer Christmas and New Year effects",
    "highlights": [
      {
        "title": "Feature",
        "description": "Richer Christmas and New Year effects"
      }
    ]
  },
  {
    "version": "1.59.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.59.0",
    "summary": "Take the witch and the drifting skulls out of the Halloween effect",
    "highlights": [
      {
        "title": "Feature",
        "description": "Take the witch and the drifting skulls out of the Halloween effect"
      },
      {
        "title": "Bug Fix",
        "description": "Bring back Continue Watching, Up Next and Continue Reading rows"
      }
    ]
  },
  {
    "version": "1.58.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.58.0",
    "summary": "A spookier Halloween effect with lightning and hand drawn creatures",
    "highlights": [
      {
        "title": "Feature",
        "description": "A spookier Halloween effect with lightning and hand drawn creatures"
      }
    ]
  },
  {
    "version": "1.57.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.57.0",
    "summary": "Monitor currently watched and continuing airing shows, remove movie notification mute toggle",
    "highlights": [
      {
        "title": "Feature",
        "description": "Monitor currently watched and continuing airing shows, remove movie notification mute toggle"
      }
    ]
  },
  {
    "version": "1.56.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.56.1",
    "summary": "Resolve syntax error in sleep option event listener",
    "highlights": [
      {
        "title": "Player",
        "description": "Resolve syntax error in sleep option event listener"
      }
    ]
  },
  {
    "version": "1.56.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.56.0",
    "summary": "Profile monthly analytics, spring pop-outs, next episode pre-buffering, and media sources caching",
    "highlights": [
      {
        "title": "Feature",
        "description": "Profile monthly analytics, spring pop-outs, next episode pre-buffering, and media sources caching"
      }
    ]
  },
  {
    "version": "1.55.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.55.0",
    "summary": "Add looking for devices loading state and empty state to cast popover",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add looking for devices loading state and empty state to cast popover"
      },
      {
        "title": "Feature",
        "description": "Add media tech badges, hero play/watchlist buttons, http2 scaling, sleep fadeout, and card image error fallbacks"
      },
      {
        "title": "Player",
        "description": "Customizable Up Next timer, dynamic credits gating, and post-play end-screen modal"
      },
      {
        "title": "Bug Fix",
        "description": "Hide sleep timer from settings on web/desktop where pill button is present"
      },
      {
        "title": "Cast",
        "description": "Clarify browser cast button and ignore user dismissal in error toast"
      }
    ]
  },
  {
    "version": "1.54.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.54.2",
    "summary": "Resolve cast button double toggle preventing popover from opening",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Resolve cast button double toggle preventing popover from opening"
      }
    ]
  },
  {
    "version": "1.54.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.54.1",
    "summary": "Keep skeleton beneath loaded rows, remove duplicate cast, declutter mobile player and media actions",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Keep skeleton beneath loaded rows, remove duplicate cast, declutter mobile player and media actions"
      }
    ]
  },
  {
    "version": "1.54.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.54.0",
    "summary": "In-library source search, skeleton loading, and formatted share text",
    "highlights": [
      {
        "title": "Feature",
        "description": "In-library source search, skeleton loading, and formatted share text"
      }
    ]
  },
  {
    "version": "1.53.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.53.0",
    "summary": "Add cast button and smart tv streaming support in player",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add cast button and smart tv streaming support in player"
      }
    ]
  },
  {
    "version": "1.52.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.52.1",
    "summary": "Center the loading spinner on a title page",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Center the loading spinner on a title page"
      }
    ]
  },
  {
    "version": "1.52.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.52.0",
    "summary": "Share button that copies a link to a title",
    "highlights": [
      {
        "title": "Feature",
        "description": "Share button that copies a link to a title"
      },
      {
        "title": "Feature",
        "description": "Share links from cards, manga series and manga chapters too"
      }
    ]
  },
  {
    "version": "1.51.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.51.0",
    "summary": "Picture in picture when leaving the tab, with a setting, and recover a frozen picture",
    "highlights": [
      {
        "title": "Feature",
        "description": "Picture in picture when leaving the tab, with a setting, and recover a frozen picture"
      }
    ]
  },
  {
    "version": "1.50.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.50.0",
    "summary": "Pinch to zoom in books and PDFs on touch screens",
    "highlights": [
      {
        "title": "Feature",
        "description": "Pinch to zoom in books and PDFs on touch screens"
      }
    ]
  },
  {
    "version": "1.49.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.49.1",
    "summary": "Support workflow_dispatch in publish workflow",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Support workflow_dispatch in publish workflow"
      },
      {
        "title": "Maintenance",
        "description": "Pass repo flag to gh commands in publish workflow"
      }
    ]
  },
  {
    "version": "1.49.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.49.0",
    "summary": "Video player media session and speed stepping, synchronous detail preview, listen drawer filter, and reader shortcuts",
    "highlights": [
      {
        "title": "Feature",
        "description": "Video player media session and speed stepping, synchronous detail preview, listen drawer filter, and reader shortcuts"
      },
      {
        "title": "Feature",
        "description": "Persistent subtitle offset, instant search, reader auto-immersive scroll, and audiobook shortcut cheat sheet"
      },
      {
        "title": "Feature",
        "description": "In-app trailer modal, episode quick-play, reader jump-to-page, paused frame stepping, and stream picker arrow navigation"
      }
    ]
  },
  {
    "version": "1.48.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.48.0",
    "summary": "Chapter drawer filter, active season auto-selection, mini-player scrubbing, and player shortcuts",
    "highlights": [
      {
        "title": "Feature",
        "description": "Chapter drawer filter, active season auto-selection, mini-player scrubbing, and player shortcuts"
      }
    ]
  },
  {
    "version": "1.47.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.47.0",
    "summary": "Player subtitle sync, double-tap seek, dialogue boost, instant detail preview, search filters, and chapter drawer",
    "highlights": [
      {
        "title": "Feature",
        "description": "Player subtitle sync, double-tap seek, dialogue boost, instant detail preview, search filters, and chapter drawer"
      },
      {
        "title": "Ci",
        "description": "Use GITHUB_TOKEN for release workflow"
      }
    ]
  },
  {
    "version": "1.46.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.46.0",
    "summary": "Search audiobooks by title, series, and author",
    "highlights": [
      {
        "title": "Audiobook",
        "description": "Search audiobooks by title, series, and author"
      }
    ]
  },
  {
    "version": "1.45.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.45.0",
    "summary": "Deduplicate chapters and pages in reading statistics and shelf counts",
    "highlights": [
      {
        "title": "Manga",
        "description": "Deduplicate chapters and pages in reading statistics and shelf counts"
      }
    ]
  },
  {
    "version": "1.44.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.44.1",
    "summary": "Group chapter search with sort controls on right side",
    "highlights": [
      {
        "title": "Manga",
        "description": "Group chapter search with sort controls on right side"
      },
      {
        "title": "Bug Fix",
        "description": "Preserve personal home rows across reader sessions and deduplicate search history"
      }
    ]
  },
  {
    "version": "1.44.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.44.0",
    "summary": "Persistent audiobook mini-player, downloads storage gauge, chapter jump, author bibliography, recent searches, and audiobook controls",
    "highlights": [
      {
        "title": "Feature",
        "description": "Persistent audiobook mini-player, downloads storage gauge, chapter jump, author bibliography, recent searches, and audiobook controls"
      }
    ]
  },
  {
    "version": "1.43.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.43.0",
    "summary": "Global offline auto-delete settings and collapsible manga series actions",
    "highlights": [
      {
        "title": "Feature",
        "description": "Global offline auto-delete settings and collapsible manga series actions"
      }
    ]
  },
  {
    "version": "1.42.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.42.0",
    "summary": "Per-manga scanlator filter like Mihon's",
    "highlights": [
      {
        "title": "Feature",
        "description": "Per-manga scanlator filter like Mihon's"
      },
      {
        "title": "Feature",
        "description": "Next and previous chapter in the manga reader"
      },
      {
        "title": "Feature",
        "description": "Mihon's chapter filters, sort and display for each series"
      },
      {
        "title": "Feature",
        "description": "Reader options like Mihon's for manga pages"
      },
      {
        "title": "Feature",
        "description": "Updates feed and automatic library refresh for manga"
      },
      {
        "title": "Feature",
        "description": "AniList tracking for manga series"
      },
      {
        "title": "Feature",
        "description": "Warn about duplicate series and switch a series to another source"
      },
      {
        "title": "Feature",
        "description": "New chapter notifications, library filters and display, download controls, more reader settings"
      },
      {
        "title": "Feature",
        "description": "Carry over download, filter, reader, and tracking controls across libraries"
      }
    ]
  },
  {
    "version": "1.41.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.41.2",
    "summary": "Line up the Library heading with the other shelf headings",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Line up the Library heading with the other shelf headings"
      }
    ]
  },
  {
    "version": "1.41.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.41.1",
    "summary": "Stop reading a growing stream's length as the episode's length",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Stop reading a growing stream's length as the episode's length"
      }
    ]
  },
  {
    "version": "1.41.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.41.0",
    "summary": "Smaller video downloads with Low, High and Higher and a time-left estimate",
    "highlights": [
      {
        "title": "Feature",
        "description": "Smaller video downloads with Low, High and Higher and a time-left estimate"
      },
      {
        "title": "Feature",
        "description": "Limit server conversions to two and use HEVC in the Mac app"
      },
      {
        "title": "Feature",
        "description": "Ask the player's engine what it can direct play"
      }
    ]
  },
  {
    "version": "1.40.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.40.2",
    "summary": "Clear the loading logo on a timer too, not only on media events",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Clear the loading logo on a timer too, not only on media events"
      },
      {
        "title": "Bug Fix",
        "description": "Also clear the loading logo when the video is drawing frames"
      }
    ]
  },
  {
    "version": "1.40.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.40.1",
    "summary": "Load every module under the plugin version so updates aren't stale",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Load every module under the plugin version so updates aren't stale"
      }
    ]
  },
  {
    "version": "1.40.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.40.0",
    "summary": "Show seek bar previews for titles without trickplay",
    "highlights": [
      {
        "title": "Feature",
        "description": "Show seek bar previews for titles without trickplay"
      },
      {
        "title": "Feature",
        "description": "Show macOS app updates in Settings About"
      },
      {
        "title": "Bug Fix",
        "description": "Remove the loading logo once playback is actually running"
      },
      {
        "title": "Bug Fix",
        "description": "Mark manga and books read, and make Remove from library stick"
      }
    ]
  },
  {
    "version": "1.39.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.39.0",
    "summary": "Read manga from Discover instead of requesting it",
    "highlights": [
      {
        "title": "Feature",
        "description": "Read manga from Discover instead of requesting it"
      },
      {
        "title": "Feature",
        "description": "Open the show, manga series or item from a Feed entry"
      },
      {
        "title": "Feature",
        "description": "Show reading books and manga, and listening, in Now Playing"
      },
      {
        "title": "Feature",
        "description": "Track time spent in the reader"
      },
      {
        "title": "Feature",
        "description": "Link titles in profile activity and show reading time"
      },
      {
        "title": "Feature",
        "description": "Split manga reading time from books on profiles"
      },
      {
        "title": "Bug Fix",
        "description": "Keep profile activity times aligned on the right"
      }
    ]
  },
  {
    "version": "1.38.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.38.0",
    "summary": "Import a series from another installed source when Mihon's source fails",
    "highlights": [
      {
        "title": "Feature",
        "description": "Import a series from another installed source when Mihon's source fails"
      },
      {
        "title": "Feature",
        "description": "Make the Manga shelf each reader's own library"
      },
      {
        "title": "Feature",
        "description": "Reading mode and crop borders in the manga reader's bottom bar"
      },
      {
        "title": "Bug Fix",
        "description": "Save a Mihon import's reading progress once per series instead of once per chapter"
      },
      {
        "title": "Bug Fix",
        "description": "Return the import result and source state together when queueing fails"
      },
      {
        "title": "Performance",
        "description": "Load streamed manga per series for each reader's own library"
      }
    ]
  },
  {
    "version": "1.37.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.37.0",
    "summary": "Full screen reading on phones, with toolbars hidden",
    "highlights": [
      {
        "title": "Feature",
        "description": "Full screen reading on phones, with toolbars hidden"
      },
      {
        "title": "Feature",
        "description": "Mihon-style comic reader with reading modes, zoom, crop borders and sliding menus"
      },
      {
        "title": "Feature",
        "description": "Map Mihon's paged vertical and long strip modes per series"
      },
      {
        "title": "Bug Fix",
        "description": "Show streamed manga when Suwayomi won't answer the full library query"
      },
      {
        "title": "Bug Fix",
        "description": "Skip a source that keeps timing out during a Mihon import"
      }
    ]
  },
  {
    "version": "1.36.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.36.0",
    "summary": "Add shelf categories, series settings and chapter bookmarks",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add shelf categories, series settings and chapter bookmarks"
      },
      {
        "title": "Feature",
        "description": "Import Mihon categories, history, bookmarks and series settings"
      },
      {
        "title": "Feature",
        "description": "Add categories to the Manga, Books and Audiobooks shelves"
      },
      {
        "title": "Feature",
        "description": "Add series notes, reading mode, chapter filters and bookmarks"
      },
      {
        "title": "Feature",
        "description": "Remove a whole series or show from downloads"
      },
      {
        "title": "Feature",
        "description": "Stream manga from Suwayomi's sources instead of downloading every chapter"
      },
      {
        "title": "Feature",
        "description": "Show streamed manga on the shelf and series page, with save to server"
      },
      {
        "title": "Feature",
        "description": "Read streamed chapters page by page"
      },
      {
        "title": "Feature",
        "description": "Download streamed chapters to the device"
      },
      {
        "title": "Bug Fix",
        "description": "Rename a shadowed variable in the Mihon backup reader"
      },
      {
        "title": "Docs",
        "description": "Describe streaming in the manga request and import screens"
      }
    ]
  },
  {
    "version": "1.35.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.35.1",
    "summary": "Treat Mihon backup series as in the library unless marked otherwise",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Treat Mihon backup series as in the library unless marked otherwise"
      }
    ]
  },
  {
    "version": "1.35.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.35.0",
    "summary": "Move Downloads to the sidebar's bottom section, above Group Watch",
    "highlights": [
      {
        "title": "Feature",
        "description": "Move Downloads to the sidebar's bottom section, above Group Watch"
      }
    ]
  },
  {
    "version": "1.34.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.34.0",
    "summary": "Download episodes and seasons from a show's episode list, and fold Download into More",
    "highlights": [
      {
        "title": "Feature",
        "description": "Download episodes and seasons from a show's episode list, and fold Download into More"
      },
      {
        "title": "Performance",
        "description": "Repackage compatible 1080p videos for download instead of re-encoding them"
      },
      {
        "title": "Performance",
        "description": "Download original video files in parallel parts when the server allows it"
      }
    ]
  },
  {
    "version": "1.33.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.33.5",
    "summary": "Show live download progress, and keep cached scripts from standing in for newer ones",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Show live download progress, and keep cached scripts from standing in for newer ones"
      }
    ]
  },
  {
    "version": "1.33.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.33.4",
    "summary": "Let video downloads get a conversion from Jellyfin, and stop waiting on a stalled one",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Let video downloads get a conversion from Jellyfin, and stop waiting on a stalled one"
      }
    ]
  },
  {
    "version": "1.33.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.33.3",
    "summary": "Download videos through playback negotiation, in the user's audio language, with retries",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Download videos through playback negotiation, in the user's audio language, with retries"
      }
    ]
  },
  {
    "version": "1.33.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.33.2",
    "summary": "Say why the reader couldn't open a book",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Say why the reader couldn't open a book"
      },
      {
        "title": "Bug Fix",
        "description": "Show the download menu, and download whole seasons from series pages"
      }
    ]
  },
  {
    "version": "1.33.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.33.1",
    "summary": "Open downloaded manga and books offline",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Open downloaded manga and books offline"
      }
    ]
  },
  {
    "version": "1.33.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.33.0",
    "summary": "Download books, manga, audiobooks and videos for offline use",
    "highlights": [
      {
        "title": "Feature",
        "description": "Download books, manga, audiobooks and videos for offline use"
      }
    ]
  },
  {
    "version": "1.32.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.32.0",
    "summary": "Give Settings a Reading section with translation and dictionary defaults",
    "highlights": [
      {
        "title": "Feature",
        "description": "Give Settings a Reading section with translation and dictionary defaults"
      }
    ]
  },
  {
    "version": "1.31.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.31.0",
    "summary": "Let readers remove their own Feed and profile entries, and admins anyone's",
    "highlights": [
      {
        "title": "Feature",
        "description": "Let readers remove their own Feed and profile entries, and admins anyone's"
      },
      {
        "title": "Feature",
        "description": "Show manga series' real covers and name the series in reading activity"
      }
    ]
  },
  {
    "version": "1.30.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.30.0",
    "summary": "Import a reader's Mihon library and reading progress through Suwayomi",
    "highlights": [
      {
        "title": "Feature",
        "description": "Import a reader's Mihon library and reading progress through Suwayomi"
      },
      {
        "title": "Feature",
        "description": "Group manga chapters into series with a chapter list, and name untagged audiobooks by folder"
      }
    ]
  },
  {
    "version": "1.29.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.29.0",
    "summary": "Add a setting to include NSFW-flagged Suwayomi sources in manga searches",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add a setting to include NSFW-flagged Suwayomi sources in manga searches"
      },
      {
        "title": "Bug Fix",
        "description": "Find Chaptarr books to request in either format, and point manga requests at Suwayomi when it isn't set up"
      },
      {
        "title": "Bug Fix",
        "description": "Tell apart a Suwayomi with no sources from one whose sources were all skipped"
      }
    ]
  },
  {
    "version": "1.28.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.28.1",
    "summary": "Explain empty Suwayomi manga searches and pick up newly installed sources",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Explain empty Suwayomi manga searches and pick up newly installed sources"
      },
      {
        "title": "Bug Fix",
        "description": "Send the format's quality profile when a book request adds a new author to Chaptarr"
      }
    ]
  },
  {
    "version": "1.28.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.28.0",
    "summary": "Add Suwayomi as a manga, manhwa and manhua request backend",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add Suwayomi as a manga, manhwa and manhua request backend"
      },
      {
        "title": "Feature",
        "description": "Request manga, manhwa and manhua chapters through Suwayomi from the Manga shelf and Discover"
      },
      {
        "title": "Bug Fix",
        "description": "Load Manga Discover covers through the server so blocked AniList images still show"
      }
    ]
  },
  {
    "version": "1.27.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.27.0",
    "summary": "Open CBR and CB7 comics in the reader",
    "highlights": [
      {
        "title": "Feature",
        "description": "Open CBR and CB7 comics in the reader"
      },
      {
        "title": "Feature",
        "description": "Give Manga a full shelf with requests and manga/manhwa/manhua Discover"
      }
    ]
  },
  {
    "version": "1.26.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.26.0",
    "summary": "Add a Manga shelf and a comic reader, and divide reading from video in the nav",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add a Manga shelf and a comic reader, and divide reading from video in the nav"
      },
      {
        "title": "Feature",
        "description": "Post reading and listening to the Feed and add reading achievements"
      },
      {
        "title": "Bug Fix",
        "description": "Only count monitored or downloaded books as already in Chaptarr"
      },
      {
        "title": "Bug Fix",
        "description": "Space Discover's rows like Home's and label trending by its source"
      },
      {
        "title": "Bug Fix",
        "description": "Keep Home's personal rows when watch state changes mid-load"
      }
    ]
  },
  {
    "version": "1.25.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.25.0",
    "summary": "Add a Discover screen for browsing books and audiobooks to request",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add a Discover screen for browsing books and audiobooks to request"
      },
      {
        "title": "Bug Fix",
        "description": "Show Continue Watching, Reading and Up Next as soon as they load"
      },
      {
        "title": "Bug Fix",
        "description": "Rename discovery request fallback local clashing with the request title"
      }
    ]
  },
  {
    "version": "1.24.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.24.0",
    "summary": "Show pages left on books in progress",
    "highlights": [
      {
        "title": "Feature",
        "description": "Show pages left on books in progress"
      },
      {
        "title": "Bug Fix",
        "description": "Show a book's real author instead of Chaptarr's lowercase sort key"
      }
    ]
  },
  {
    "version": "1.23.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.23.0",
    "summary": "Give books and audiobooks their own shelves with author and series rows",
    "highlights": [
      {
        "title": "Feature",
        "description": "Give books and audiobooks their own shelves with author and series rows"
      },
      {
        "title": "Feature",
        "description": "Upgrade the book reader with layouts, search and a PDF text layer"
      },
      {
        "title": "Feature",
        "description": "Add highlight, vocabulary, translation and dictionary endpoints for the reader"
      },
      {
        "title": "Feature",
        "description": "Highlight, annotate, look up and translate text in the reader"
      },
      {
        "title": "Feature",
        "description": "Add a vocabulary screen with flashcard review and Anki export"
      },
      {
        "title": "Bug Fix",
        "description": "Rename book search scope parameter clashing with a loop local"
      }
    ]
  },
  {
    "version": "1.22.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.22.0",
    "summary": "Fill in book covers and metadata from Chaptarr",
    "highlights": [
      {
        "title": "Feature",
        "description": "Fill in book covers and metadata from Chaptarr"
      }
    ]
  },
  {
    "version": "1.21.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.21.1",
    "summary": "Show real covers for book search results and book detail pages",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Show real covers for book search results and book detail pages"
      }
    ]
  },
  {
    "version": "1.21.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.21.0",
    "summary": "Request books straight from Chaptarr instead of Shelfarr",
    "highlights": [
      {
        "title": "Feature",
        "description": "Request books straight from Chaptarr instead of Shelfarr"
      }
    ]
  },
  {
    "version": "1.20.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.20.0",
    "summary": "Proxy book search/requests through Shelfarr, backend only",
    "highlights": [
      {
        "title": "Feature",
        "description": "Proxy book search/requests through Shelfarr, backend only"
      },
      {
        "title": "Feature",
        "description": "Show a native Jellyfin Books library as real book shelves"
      },
      {
        "title": "Feature",
        "description": "Track book reading progress and add Continue Reading/Listening rows"
      },
      {
        "title": "Feature",
        "description": "Add a native EPUB/PDF reader for Jellyfin Book items"
      },
      {
        "title": "Feature",
        "description": "Add a native audiobook player for Jellyfin AudioBook items"
      },
      {
        "title": "Feature",
        "description": "Request books from Shelfarr right on the Books shelf"
      },
      {
        "title": "Refactor",
        "description": "Remove the Audiobookshelf integration now that books are native"
      }
    ]
  },
  {
    "version": "1.19.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.19.0",
    "summary": "Re-embed Audiobookshelf in an iframe now that its CSP is fixed",
    "highlights": [
      {
        "title": "Feature",
        "description": "Re-embed Audiobookshelf in an iframe now that its CSP is fixed"
      },
      {
        "title": "Revert",
        "description": "Open Audiobookshelf in a new tab, not an iframe"
      }
    ]
  },
  {
    "version": "1.18.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.18.0",
    "summary": "Add a config-driven Books sidebar entry linking to Audiobookshelf",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add a config-driven Books sidebar entry linking to Audiobookshelf"
      },
      {
        "title": "Feature",
        "description": "Embed Audiobookshelf in an iframe instead of a new tab"
      },
      {
        "title": "Bug Fix",
        "description": "Wait for the stopped-playback report before Home re-fetches Up Next/Continue Watching"
      }
    ]
  },
  {
    "version": "1.17.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.17.0",
    "summary": "Add a Dismiss button to the Skip Intro/Credits card",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add a Dismiss button to the Skip Intro/Credits card"
      },
      {
        "title": "Performance",
        "description": "Allow codec-compatible MKV sources to genuinely Direct Play"
      }
    ]
  },
  {
    "version": "1.16.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.16.0",
    "summary": "Turn Skip Intro/Credits into a card matching Up Next's style",
    "highlights": [
      {
        "title": "Feature",
        "description": "Turn Skip Intro/Credits into a card matching Up Next's style"
      }
    ]
  },
  {
    "version": "1.15.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.15.0",
    "summary": "Change profile picture directly from your own Profile page",
    "highlights": [
      {
        "title": "Feature",
        "description": "Change profile picture directly from your own Profile page"
      },
      {
        "title": "Bug Fix",
        "description": "Carry the current audio language forward on Up Next auto-advance"
      },
      {
        "title": "Bug Fix",
        "description": "Stop the player's loading logo getting stuck on a real playback failure"
      },
      {
        "title": "Bug Fix",
        "description": "Merge Skip Intro/Credits per category instead of per tier"
      },
      {
        "title": "Performance",
        "description": "Skip the guaranteed-403 SkipMe.db tier by default and cache community-skip misses"
      }
    ]
  },
  {
    "version": "1.14.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.14.1",
    "summary": "SkipMe.db rejecting every request for a missing User-Agent",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "SkipMe.db rejecting every request for a missing User-Agent"
      },
      {
        "title": "Bug Fix",
        "description": "Make every Skip Intro/Credits community tier's outcome visible in logs"
      }
    ]
  },
  {
    "version": "1.14.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.14.0",
    "summary": "Add SkipMe.db and IntroDB as two more Skip Intro/Credits community sources",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add SkipMe.db and IntroDB as two more Skip Intro/Credits community sources"
      },
      {
        "title": "Docs",
        "description": "Correct a wrong claim about SkipDB's real data dump size"
      }
    ]
  },
  {
    "version": "1.13.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.13.1",
    "summary": "Stop caching the Skip Intro/Credits admin menu toggle forever",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Stop caching the Skip Intro/Credits admin menu toggle forever"
      }
    ]
  },
  {
    "version": "1.13.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.13.0",
    "summary": "Stop expensive Skip Intro/Credits analysis on playback, add admin-triggered scan",
    "highlights": [
      {
        "title": "Feature",
        "description": "Stop expensive Skip Intro/Credits analysis on playback, add admin-triggered scan"
      },
      {
        "title": "Feature",
        "description": "Add a server side toggle for the Skip Intro/Credits admin menu"
      },
      {
        "title": "Feature",
        "description": "Split the Skip Intro/Credits scan into Quick and Deep, add Episode/Season scope"
      }
    ]
  },
  {
    "version": "1.12.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.12.0",
    "summary": "Add TheIntroDB as the primary Skip Intro/Credits source",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add TheIntroDB as the primary Skip Intro/Credits source"
      }
    ]
  },
  {
    "version": "1.11.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.11.0",
    "summary": "Add NuvioTV-style community Skip Intro/Credits as the primary tier",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add NuvioTV-style community Skip Intro/Credits as the primary tier"
      },
      {
        "title": "Bug Fix",
        "description": "Analyze forward-looking batches inside a real request, not a background sweep"
      }
    ]
  },
  {
    "version": "1.10.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.10.4",
    "summary": "Give Gelato a synthetic HttpContext during background analysis",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Give Gelato a synthetic HttpContext during background analysis"
      }
    ]
  },
  {
    "version": "1.10.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.10.3",
    "summary": "Log server-side analysis at Information, force manual re-attempts",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Log server-side analysis at Information, force manual re-attempts"
      }
    ]
  },
  {
    "version": "1.10.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.10.2",
    "summary": "Log why the chapter fallback finds nothing, visibly",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Log why the chapter fallback finds nothing, visibly"
      }
    ]
  },
  {
    "version": "1.10.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.10.1",
    "summary": "Use console.warn for the native Media Segments diagnostic",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Use console.warn for the native Media Segments diagnostic"
      }
    ]
  },
  {
    "version": "1.10.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.10.0",
    "summary": "Sweep the whole library for intro/credits, auto-trigger on import",
    "highlights": [
      {
        "title": "Feature",
        "description": "Sweep the whole library for intro/credits, auto-trigger on import"
      },
      {
        "title": "Bug Fix",
        "description": "Harden and log the native Media Segments read"
      }
    ]
  },
  {
    "version": "1.9.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.9.0",
    "summary": "Build our own cross-episode intro/credits analyzer",
    "highlights": [
      {
        "title": "Feature",
        "description": "Build our own cross-episode intro/credits analyzer"
      },
      {
        "title": "Bug Fix",
        "description": "Fall back to embedded chapter names for Skip Intro/Credits"
      },
      {
        "title": "Bug Fix",
        "description": "Stop naming Jellyfin's own User type directly"
      }
    ]
  },
  {
    "version": "1.8.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.8.0",
    "summary": "Show the TMDB rating badge on poster cards",
    "highlights": [
      {
        "title": "Feature",
        "description": "Show the TMDB rating badge on poster cards"
      }
    ]
  },
  {
    "version": "1.7.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.7.1",
    "summary": "Make Up Next timing configurable and lower its default trigger",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Make Up Next timing configurable and lower its default trigger"
      }
    ]
  },
  {
    "version": "1.7.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.7.0",
    "summary": "Add a volume control to the player",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add a volume control to the player"
      },
      {
        "title": "Bug Fix",
        "description": "Re-check scroll arrows on resize, not just once at mount"
      }
    ]
  },
  {
    "version": "1.6.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.6.0",
    "summary": "Add scroll arrows to the Studio Hubs row",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add scroll arrows to the Studio Hubs row"
      }
    ]
  },
  {
    "version": "1.5.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.5.4",
    "summary": "Check activeElement too for list-membership-menu outside clicks",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Check activeElement too for list-membership-menu outside clicks"
      }
    ]
  },
  {
    "version": "1.5.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.5.3",
    "summary": "Stop Watchlist/Grouplist checks from collapsing Detail's actions row",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Stop Watchlist/Grouplist checks from collapsing Detail's actions row"
      }
    ]
  },
  {
    "version": "1.5.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.5.2",
    "summary": "Stop rebuilding catalog/genre rows on every playback session end",
    "highlights": [
      {
        "title": "Performance",
        "description": "Stop rebuilding catalog/genre rows on every playback session end"
      }
    ]
  },
  {
    "version": "1.5.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.5.1",
    "summary": "Stop forcing blur before opening the profile switcher",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Stop forcing blur before opening the profile switcher"
      }
    ]
  },
  {
    "version": "1.5.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.5.0",
    "summary": "Auto-select a saved subtitle language preference on playback start",
    "highlights": [
      {
        "title": "Feature",
        "description": "Auto-select a saved subtitle language preference on playback start"
      },
      {
        "title": "Feature",
        "description": "Detect MULTi/Dual Audio releases with no other language signal"
      },
      {
        "title": "Bug Fix",
        "description": "Show the language filter row even with a single language"
      }
    ]
  },
  {
    "version": "1.4.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.4.2",
    "summary": "Give Season its own episode-resolving Play, not a raw stream picker",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Give Season its own episode-resolving Play, not a raw stream picker"
      }
    ]
  },
  {
    "version": "1.4.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.4.1",
    "summary": "Replace SortBy=Random with CommunityRating + client shuffle",
    "highlights": [
      {
        "title": "Performance",
        "description": "Replace SortBy=Random with CommunityRating + client shuffle"
      }
    ]
  },
  {
    "version": "1.4.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.4.0",
    "summary": "Add Mark season as unwatched to the episode options menu",
    "highlights": [
      {
        "title": "Feature",
        "description": "Add Mark season as unwatched to the episode options menu"
      }
    ]
  },
  {
    "version": "1.3.6",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.3.6",
    "summary": "Shorten the prebuffer wait for a confirmed-cached source",
    "highlights": [
      {
        "title": "Performance",
        "description": "Shorten the prebuffer wait for a confirmed-cached source"
      }
    ]
  },
  {
    "version": "1.3.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.3.5",
    "summary": "Keep player episode thumbnails at their real 16:9 height",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Keep player episode thumbnails at their real 16:9 height"
      }
    ]
  },
  {
    "version": "1.3.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.3.4",
    "summary": "Use ApiKey instead of api_key for URLs a browser element builds directly",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Use ApiKey instead of api_key for URLs a browser element builds directly"
      }
    ]
  },
  {
    "version": "1.3.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.3.3",
    "summary": "Log the real MediaError on a failed video playback attempt",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Log the real MediaError on a failed video playback attempt"
      },
      {
        "title": "Performance",
        "description": "Prefetch Series cards too, not just Movie/Episode"
      },
      {
        "title": "Performance",
        "description": "Debounce Gelato prefetch instead of firing on every focus"
      },
      {
        "title": "Performance",
        "description": "Prefetch next episode's streams as soon as it's known"
      }
    ]
  },
  {
    "version": "1.3.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.3.2",
    "summary": "Prefetch Gelato streams on card hover/focus",
    "highlights": [
      {
        "title": "Performance",
        "description": "Prefetch Gelato streams on card hover/focus"
      },
      {
        "title": "Performance",
        "description": "Split search into independent Movies/Series requests"
      },
      {
        "title": "Other",
        "description": "Gelato prefetch wiring and split search"
      }
    ]
  },
  {
    "version": "1.3.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.3.1",
    "summary": "Don't merge episodes across a season boundary into one binge group",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Don't merge episodes across a season boundary into one binge group"
      }
    ]
  },
  {
    "version": "1.3.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.3.0",
    "summary": "Let an admin delete a feed entry, relock a badge, and reset a user's progress",
    "highlights": [
      {
        "title": "Feature",
        "description": "Let an admin delete a feed entry, relock a badge, and reset a user's progress"
      },
      {
        "title": "Bug Fix",
        "description": "Don't credit a real watch from 'ended' before playback ever started"
      }
    ]
  },
  {
    "version": "1.2.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.2.1",
    "summary": "Retry a failed subtitle load instead of giving up after one attempt",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Retry a failed subtitle load instead of giving up after one attempt"
      }
    ]
  },
  {
    "version": "1.2.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.2.0",
    "summary": "Split search results into Movies and Series sections",
    "highlights": [
      {
        "title": "Feature",
        "description": "Split search results into Movies and Series sections"
      },
      {
        "title": "Bug Fix",
        "description": "Let the language filter treat original-audio-only as its own choice"
      }
    ]
  },
  {
    "version": "1.1.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.1.0",
    "summary": "Tag original-audio-only sources, add a language filter to Change Stream",
    "highlights": [
      {
        "title": "Feature",
        "description": "Tag original-audio-only sources, add a language filter to Change Stream"
      }
    ]
  },
  {
    "version": "1.0.5",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.0.5",
    "summary": "Pin subtitle cues to a fixed real percentage, not auto line stacking",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Pin subtitle cues to a fixed real percentage, not auto line stacking"
      },
      {
        "title": "Docs",
        "description": "Add a README"
      }
    ]
  },
  {
    "version": "1.0.4",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.0.4",
    "summary": "Stop the final playback-stopped report from undoing a real watch",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Stop the final playback-stopped report from undoing a real watch"
      }
    ]
  },
  {
    "version": "1.0.3",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.0.3",
    "summary": "Credit a real watch as soon as Up Next appears, not only on ended",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Credit a real watch as soon as Up Next appears, not only on ended"
      },
      {
        "title": "Bug Fix",
        "description": "Use the real observed duration for Continue Watching too, not just achievements"
      },
      {
        "title": "Bug Fix",
        "description": "Mark a real watch played in native Jellyfin too, not just this plugin's own state"
      }
    ]
  },
  {
    "version": "1.0.2",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.0.2",
    "summary": "Stop git-cliff from splitting commit bodies into duplicate changelog entries",
    "highlights": [
      {
        "title": "Release",
        "description": "Stop git-cliff from splitting commit bodies into duplicate changelog entries"
      },
      {
        "title": "Bug Fix",
        "description": "Credit a real watch on natural playback end, not just the 90% ratio"
      }
    ]
  },
  {
    "version": "1.0.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.0.1",
    "summary": "Credit achievements off the real stream duration, not metadata",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Credit achievements off the real stream duration, not metadata"
      }
    ]
  },
  {
    "version": "1.0.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 1.0.0",
    "summary": "Restarts Jellio's version counter past Jellio-Plugin's last release (0.89.5.0), fixing the version-comparison mismatch that kept the plugin catalog from offering updates.",
    "highlights": [
      {
        "title": "Release Notes",
        "description": "Restarts Jellio's version counter past Jellio-Plugin's last release (0.89.5.0), fixing the version-comparison mismatch that kept the plugin catalog from offering updates."
      }
    ]
  },
  {
    "version": "0.9.1",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.9.1",
    "summary": "Guard against a stale subtitle track load race",
    "highlights": [
      {
        "title": "Bug Fix",
        "description": "Guard against a stale subtitle track load race"
      }
    ]
  },
  {
    "version": "0.9.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.9.0",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "0.8.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.8.0",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "0.7.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.7.0",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "0.6.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.6.0",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "0.5.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.5.0",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "0.4.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.4.0",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "0.3.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.3.0",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "0.2.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.2.0",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  },
  {
    "version": "0.1.0",
    "title": "What's New in Jellio",
    "subtitle": "Version 0.1.0",
    "summary": "Internal improvements and bug fixes.",
    "highlights": [
      {
        "title": "Maintenance",
        "description": "Internal improvements and bug fixes."
      }
    ]
  }
];

export const LATEST_CHANGELOG = CHANGELOG_RELEASES[0];
export const LATEST_BIG_CHANGELOG = CHANGELOG_RELEASES.find((r) => isBigRelease(r.version)) || LATEST_CHANGELOG;

export const MACOS_CHANGELOG_RELEASES = [
  {
    "version": "0.7.1",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.7.1",
    "summary": "Non-intrusive playback shortcuts, active media key scoping, deep link protocol packaging, and tray menu refinements.",
    "highlights": [
      {
        "title": "Offline Screen Reconnection & Auto-Recovery",
        "description": "Added active connection probing with real-time feedback to the offline screen, periodic auto-retry in the background, and automatic reconnection on network recovery."
      },
      {
        "title": "Refined Playback Menu Shortcuts",
        "description": "Updated Playback menu accelerators so standard macOS text editing shortcuts in search and login fields are never intercepted."
      },
      {
        "title": "Scoped Hardware Media Keys",
        "description": "Hardware media keys now register only while media is actively playing in Jellio, releasing control to other macOS media apps when idle."
      },
      {
        "title": "Packaged Deep Link Protocols & Config Recovery",
        "description": "Registered jellio:// and jellyfin:// schemes in the macOS app bundle Info.plist and improved atomic configuration recovery."
      }
    ]
  },
  {
    "version": "0.7.0",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.7.0",
    "summary": "Native macOS playback menu, menu bar status item, deep linking, Dock progress bar, and atomic configuration.",
    "highlights": [
      {
        "title": "Native Playback Menu",
        "description": "Standard macOS Playback menu with shortcuts for play/pause, next/previous tracks, 10-second seek, volume adjustments, and Picture-in-Picture."
      },
      {
        "title": "Menu Bar Status Item",
        "description": "System tray icon with live playback controls, current media title, active downloads count, and quick window toggle."
      },
      {
        "title": "Deep Linking Support",
        "description": "Launch and navigate directly via jellio:// and jellyfin:// protocol links."
      },
      {
        "title": "Dock & Window Progress Bar",
        "description": "Live progress indication on the macOS Dock tile and window during downloads and in-app updates."
      },
      {
        "title": "Atomic Settings & Safe Updates",
        "description": "Crash-resilient configuration writes with corrupted file backup recovery, and automatic temporary directory cleanup during updates."
      },
      {
        "title": "Correct Version in Jellyfin",
        "description": "Jellyfin's Devices and Dashboard now list this Mac as Jellio for macOS with the app's real version, instead of Jellio 0.1.0."
      }
    ]
  },
  {
    "version": "0.6.1",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.6.1",
    "summary": "Jellio opens faster.",
    "highlights": [
      {
        "title": "Faster Start",
        "description": "The Jellio window now appears as soon as you open the app instead of waiting for your server, and the connection to your server is set up while the window opens."
      },
      {
        "title": "Lighter First Load",
        "description": "The Dock download count no longer checks your downloads while Jellio is still loading."
      }
    ]
  },
  {
    "version": "0.6.0",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.6.0",
    "summary": "Native What's New window with complete version history and menu integration.",
    "highlights": [
      {
        "title": "Native Expandable Version History",
        "description": "Inspect the complete release history across all past versions in an interactive, cleanly collapsible modal."
      },
      {
        "title": "Menu Bar What's New Shortcut",
        "description": "Easily review the latest feature additions and changes anytime from the Jellio application menu and Help menu."
      },
      {
        "title": "Notification & State Cleanup",
        "description": "Stale update notifications and changelog dismiss flags are automatically cleared when major releases arrive."
      }
    ]
  },
  {
    "version": "0.5.0",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.5.0",
    "summary": "Global media keys, display sleep prevention, and Apple Silicon hardware decoding.",
    "highlights": [
      {
        "title": "Global Media Keys",
        "description": "Control playback from anywhere using keyboard media keys (Play/Pause, Next Track, Previous Track)."
      },
      {
        "title": "Display Sleep Prevention",
        "description": "Prevents display sleep automatically while a video is playing, without keeping your Mac awake when idle."
      },
      {
        "title": "Hardware Video Acceleration",
        "description": "Enhanced Apple Silicon hardware decoding flags for zero-copy 4K and HEVC playback with minimal battery draw."
      }
    ]
  },
  {
    "version": "0.4.1",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.4.1",
    "summary": "Direct network routing fix.",
    "highlights": [
      {
        "title": "Direct Network Routing",
        "description": "Streams and API calls connect directly to your server without proxying through the main Electron process."
      }
    ]
  },
  {
    "version": "0.4.0",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.4.0",
    "summary": "Native dock menu, download badges, and quit protection.",
    "highlights": [
      {
        "title": "Native Dock Menu & Alerts",
        "description": "Quick navigation dock menu, running download badge counts, and graceful exit confirmations."
      },
      {
        "title": "Apple Silicon Zero-Copy Decoding",
        "description": "Optimized GPU rasterization and zero-copy video buffer transfers for M-series chips."
      }
    ]
  },
  {
    "version": "0.3.0",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.3.0",
    "summary": "HEVC offline downloads support.",
    "highlights": [
      {
        "title": "HEVC Offline Downloads",
        "description": "Download movies and episodes in HEVC format when supported by the server, saving disk space and bandwidth."
      }
    ]
  },
  {
    "version": "0.2.0",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.2.0",
    "summary": "In-app updater.",
    "highlights": [
      {
        "title": "In-App Automatic Updates",
        "description": "Seamless background update checks and one-click installation directly from Settings > About."
      }
    ]
  },
  {
    "version": "0.1.0",
    "title": "What's New in Jellio for macOS",
    "subtitle": "Version 0.1.0",
    "summary": "Initial macOS desktop release.",
    "highlights": [
      {
        "title": "Native macOS App",
        "description": "Runs Jellio in a dedicated native window with seamless server setup, offline support, and Dock download integration."
      }
    ]
  }
];

export function getChangelogNotification() {
  const rel = LATEST_BIG_CHANGELOG;
  return {
    Id: 'changelog:' + rel.version,
    Name: rel.title,
    Kind: 'whatsnew',
    Detail: rel.subtitle + ': ' + rel.summary,
    Date: new Date().toISOString(),
    Read: false,
    Highlights: rel.highlights,
  };
}
