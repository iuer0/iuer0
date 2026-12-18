# Hi, I'm iuer0

I'm an IT student (CFGM in Microcomputer Systems and Networks). Networking is what I enjoy most, and cybersecurity in particular. I learn by building small things, so this is where I keep them.

You can check my portfolio on  **[iuer0.com](https://iuer0.com)** 

If you'd like to, you can support me here:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/K8L129VI21)

---

## About this repository

My personal page, basically a digital introduction: it gathers my social networks in one place and links to the personal projects I publish. Live at **[iuer0.com](https://iuer0.com)**, with the projects at **[iuer0.com/lab](https://iuer0.com/lab)**.

`html` · `css` · `javascript` · `canvas` · `lanyard` · `github-pages`

| Night | Day | Busy |
|---|---|---|
| ![Night scheme](lab/img/site-night-v10.jpg) | ![Day scheme](lab/img/site-day-v10.jpg) | ![Busy scheme](lab/img/site-dusk-v10.jpg) |

The lab, which sits below the home page in the same document (scroll down, or open `iuer0.com/#lab`), with its animated ASCII background:

![The lab](lab/img/lab-v4.jpg)

## How it works

The page is a single HTML file (`index.html`): no frameworks, no packages and no build step. Styles, scripts, icons and the avatar are all inside it, so it can be served from any static host. Besides its own files it only loads the Google Fonts (Inter and JetBrains Mono), the YouTube player and the Lanyard API.

- **Live status.** It reads my Discord presence through [Lanyard](https://github.com/Phineas/lanyard), using its WebSocket for real-time updates and falling back to polling if the socket drops. The status decides the colour scheme (online → day, busy → dusk, away/offline → night) and shows what I'm listening to or playing.
- **Background scene.** A `<canvas>` draws the wireframe scene. The colours are blended between schemes, so changing status fades smoothly instead of jumping.
- **Music.** A playlist of YouTube songs (`CONFIG.playlist`) that plays in random order through a hidden player, with a volume control and a "now playing" card with the cover (the YouTube thumbnail), title, artist, position in the list and a next button. A song that cannot be embedded is skipped. The sound bars above the horizon follow a spectrum analysed beforehand for each song (`eq/<video id>.bin`), because YouTube does not let the page read the audio; a song without one gets a simulated animation. `tools/make-eq.py` generates one from an mp3. A local `mp3` can be used instead of YouTube.
- **Accessibility.** Animations stop when the system asks for reduced motion.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page itself, with the settings at the top of its script |
| `eq/` | One spectrum file per song for the sound bars (`<video id>.bin`) |
| `tools/` | `make-eq.py`, which generates those spectrum files |
| `lab/` | The portfolio screenshots in `lab/img/`, `lab/flora-bg.js`, the animated ASCII lily-field background (no dependencies, options as `data-*` attributes on the script tag) |
| `avatar*.jpg`, `favicon*`, `og.png` | Avatars (day and night), icons and the link-preview image (1200×300, used by Discord and other apps) |
| `CNAME` | Custom domain for GitHub Pages |

## Making it yours

Everything personal is in the `CONFIG` object at the top of the script in `index.html`: name, avatar, language line, the animated terminal line (`terminal`), tags, social links, the music playlist and your Discord ID.

For the live status, set `discordId` to your own Discord user ID and join the [Lanyard server](https://discord.gg/lanyard), which is what lets it see your presence.

For the music, list the YouTube videos in `playlist` (`id`, `title`, `artist`). To make the sound bars follow a song, run `python3 tools/make-eq.py song.mp3 VIDEO_ID` and commit the resulting `eq/VIDEO_ID.bin`.

To preview a scheme without changing your real status, add `?status=` to the URL: `online`, `dnd`, `idle` or `offline` (for example `index.html?status=dnd`).

## Hosting

It is deployed with GitHub Pages straight from `main`, on a custom domain set in `CNAME`. Any push to `main` updates the site after a minute or two.

## Related

- [vectorheart-spotify-theme](https://github.com/iuer0/vectorheart-spotify-theme): a Spicetify theme for Spotify with a Y2K / HUD sci-fi look: chrome ribbons over a warped blue mesh, in a night and a day scheme.
- [raulette](https://github.com/iuer0/raulette): the game of our intermodular project, built by a team of six. More info at [raulette.es](https://raulette.es).
