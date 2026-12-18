# Hi, I'm iuer0

I'm an IT student (CFGM in Microcomputer Systems and Networks). Networking is what I enjoy most, and cybersecurity in particular. I learn by building small things, so this is where I keep them.

You can check my portfolio on  **[iuer0.com](https://iuer0.com)** 

If you'd like to, you can support me here:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/K8L129VI21)

---

## About this repository

My personal page, basically a digital introduction: a few ways to get in touch and the personal projects I publish, in one place. Live at **[iuer0.com](https://iuer0.com)**, with the projects at **[iuer0.com/#lab](https://iuer0.com/#lab)**.

`html` · `css` · `javascript` · `canvas` · `lanyard` · `github-pages`

![Home page](lab/img/site-v12.jpg)

The lab, which sits below the home page in the same document (scroll down, or open `iuer0.com/#lab`), with its own animated ASCII background:

![The lab](lab/img/lab-v5.jpg)

## How it works

The page is a single HTML file (`index.html`): no frameworks, no packages and no build step. Styles, scripts, icons and the avatar are all inside it, so it can be served from any static host. Besides its own files it only loads the Google Fonts (Inter and JetBrains Mono) and, from the browser, the Lanyard and GitHub APIs.

- **Background.** A `<canvas>` draws an animated ASCII landscape of Montserrat at night: a starry sky with a moon, drifting clouds, the rock massif in the foreground and the valley with its lights. It is drawn from a coarse map of the scene plus procedural detail, and it pauses when the lab covers it.
- **Lab.** The portfolio is a section of the same document, rendered in a Shadow DOM. Scrolling down from the home page glides to it in one move, while the scene rises and zooms as if the camera tilted down to the lily field. The lily field is `lab/flora-bg.js`.
- **The card.** My Discord presence is read through [Lanyard](https://github.com/Phineas/lanyard) (WebSocket, with polling as a fallback) and shows as the status and the current activity. The time is live and the last public commit comes from the GitHub API; if either is unavailable, that line is simply hidden.
- **Accessibility.** Animations stop when the system asks for reduced motion.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page itself, with the settings at the top of its script |
| `lab/` | The portfolio screenshots in `lab/img/` and `lab/flora-bg.js`, the animated ASCII lily-field background (no dependencies, options as `data-*` attributes on the script tag) |
| `avatar*.jpg`, `favicon*`, `og.png` | Avatars, icons and the link-preview image (2400×1260, used by Discord and other apps) |
| `CNAME` | Custom domain for GitHub Pages |

## Making it yours

Everything personal is in the `CONFIG` object at the top of the script in `index.html`: name, avatar, language line, the animated terminal line (`terminal`), the rows of the card (`info`), time zone (`tz`), social links and your Discord ID.

For the live status, set `discordId` to your own Discord user ID and join the [Lanyard server](https://discord.gg/lanyard), which is what lets it see your presence.

## Hosting

It is deployed with GitHub Pages straight from `main`, on a custom domain set in `CNAME`. Any push to `main` updates the site after a minute or two.

## Related

- [vectorheart-spotify-theme](https://github.com/iuer0/vectorheart-spotify-theme): a Spicetify theme for Spotify with a Y2K / HUD sci-fi look: chrome ribbons over a warped blue mesh, in a night and a day scheme.
- [raulette](https://github.com/iuer0/raulette): the game of our intermodular project, built by a team of six. More info at [raulette.es](https://raulette.es).
