# Hi, I'm iuer0

I'm an IT student (CFGM in Microcomputer Systems and Networks). Networking is what I enjoy most, and cybersecurity in particular. I learn by building small things, so this is where I keep them.

You can check my portfolio on  **[iuer0.com](https://iuer0.com)** 

If you'd like to, you can support me here:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/K8L129VI21)

---

## About this repository

My personal page, basically a digital introduction: it gathers my social networks in one place and links to the personal projects I publish. Live at **[iuer0.com](https://iuer0.com)**, with the projects at **[iuer0.com/lab](https://iuer0.com/lab)**.

`html` · `css` · `javascript` · `canvas` · `lanyard` · `github-pages`

| Night | Day |
|---|---|
| ![Night scheme](lab/img/site-night-v2.jpg) | ![Day scheme](lab/img/site-day-v2.jpg) |

## How it works

The whole page is a single self-contained HTML file (`index.html`): no frameworks, no dependencies and no build step. Styles, scripts, icons and the avatar are all inside it, so it can be opened locally or served from any static host.

- **Live status.** It reads my Discord presence through [Lanyard](https://github.com/Phineas/lanyard), using its WebSocket for real-time updates and falling back to polling if the socket drops. The status decides the colour scheme (online → day, busy → dusk, away/offline → night) and shows what I'm listening to or playing.
- **Background scene.** A `<canvas>` draws the wireframe scene. The colours are blended between schemes, so changing status fades smoothly instead of jumping.
- **Music.** A playlist of YouTube songs (`CONFIG.playlist`) that plays in random order through a hidden player, with a volume control, a "now playing" label with title and artist, and a next button. The sound bars above the horizon follow a spectrum analysed beforehand for each song (`eq/<video id>.bin`), because YouTube does not let the page read the audio; a song without one gets a simulated animation. A local `mp3` can be used instead.
- **Accessibility.** Animations stop when the system asks for reduced motion.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page itself, with the settings at the top of its script |
| `lab/` | The portfolio page (`lab/index.html`) and its screenshots in `lab/img/` |
| `avatar*.jpg`, `favicon*`, `og.png` | Avatar, icons and the link-preview image |
| `CNAME` | Custom domain for GitHub Pages |

## Making it yours

Everything personal is in the `CONFIG` object at the top of the script in `index.html`: name, avatar, language line, the rotating bio lines, tags, social links, music and your Discord ID.

For the live status, set `discordId` to your own Discord user ID and join the [Lanyard server](https://discord.gg/lanyard), which is what lets it see your presence.

To preview a scheme without changing your real status, add `?status=` to the URL: `online`, `dnd`, `idle` or `offline` (for example `index.html?status=dnd`).

## Hosting

It is deployed with GitHub Pages straight from `main`, on a custom domain set in `CNAME`. Any push to `main` updates the site after a minute or two.

## Related

- [vectorheart-spotify-theme](https://github.com/iuer0/vectorheart-spotify-theme): a Spicetify theme for Spotify with the same look as this page.
