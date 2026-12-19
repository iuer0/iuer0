# Hi, I'm iuer0

I'm an IT student (CFGM in Microcomputer Systems and Networks). Networking is what I enjoy most, and cybersecurity in particular. I learn by building small things, so this is where I keep them.

You can check my portfolio on  **[iuer0.com](https://iuer0.com)** 

If you'd like to, you can support me here:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/K8L129VI21)

---

## About this repository

My personal page and portfolio: a short introduction, my featured work, my recent GitHub activity and a few ways to get in touch, in one place. Live at **[iuer0.com](https://iuer0.com)**, with the lab at **[iuer0.com/#lab](https://iuer0.com/#lab)**.

`html` · `css` · `javascript` · `canvas` · `lanyard` · `github-pages`

![Home page](lab/img/site-v14.jpg)

The lab, which sits below the home page in the same document (scroll down, or open `iuer0.com/#lab`), with its own animated ASCII background. It has two parts: the projects, and the rice, my Arch Linux desktop, which gets a larger section of its own.

![The lab](lab/img/lab-v7.jpg)

![The rice section of the lab](lab/img/rice-v2.jpg)

## How it works

The page is a single HTML file (`index.html`): no frameworks, no packages and no build step. Styles, scripts, icons and the avatar are all inside it, so it can be served from any static host. Besides its own files it only loads the Google Fonts (Newsreader, IBM Plex Mono and JetBrains Mono), the Ko-fi button image and, from the browser, the Lanyard and GitHub APIs plus a third-party contributions API.

- **Background.** A `<canvas>` draws an animated ASCII landscape of Montserrat at night: a starry sky with a moon, drifting clouds, the rock massif in the foreground and the valley with its lights. It is drawn from a coarse map of the scene plus procedural detail, and it pauses when the lab covers it.
- **Lab.** The portfolio is a section of the same document, rendered in a Shadow DOM and split into the projects and the rice. Scrolling down from the home page glides to it in one move, while the scene rises and zooms as if the camera tilted down to the lily field. The selected projects on the home page jump straight to their section, and the Ko-fi button sits in the lab's side column. The lily field is `lab/flora-bg.js`.
- **Home page.** An asymmetric layout: the introduction in a large serif with the links and an availability line (`CONFIG.available`) right under it, and below it a small interactive graph of the tools I use, grouped by area and linked to the projects where I use them (`CONFIG.graph`; a small version shows only the areas and the projects, and the *expand* button opens the full map with every tool; click a project to jump to it in the lab). A narrow column on the right shows the two selected projects with a large image each, my latest commits; my GitHub contributions for the last year sit below the skills map. My Discord presence is read through [Lanyard](https://github.com/Phineas/lanyard) (WebSocket, with polling as a fallback) and shows as a small status next to my name.
- **GitHub activity.** A grid of the contributions of the last year (hover a square for the day and the count) and a list of my latest public commits. The commits come from the GitHub search API, and the grid from `github-contributions-api.jogruber.de`, a third-party service that reads the public contributions page. Each one shows an empty state if it can't load, and both are hidden on short windows so they don't push the home page below the fold.
- **Accessibility.** Animations stop when the system asks for reduced motion.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page itself, with the settings at the top of its script |
| `lab/` | The portfolio screenshots and the selected-project images in `lab/img/` (including the rice captures in `lab/img/rice/`) and `lab/flora-bg.js`, the animated ASCII lily-field background (no dependencies, options as `data-*` attributes on the script tag) |
| `avatar*.jpg`, `favicon*`, `og.png` | Avatars, icons and the link-preview image (1200×300, used by Discord and other apps) |
| `CNAME` | Custom domain for GitHub Pages |

## Making it yours

Everything personal is in the `CONFIG` object at the top of the script in `index.html`: name, avatar, language line, the skills graph (`graph`), time zone (`tz`), social links and your Discord ID.

For the live status, set `discordId` to your own Discord user ID and join the [Lanyard server](https://discord.gg/lanyard), which is what lets it see your presence.

## Hosting

It is deployed with GitHub Pages straight from `main`, on a custom domain set in `CNAME`. Any push to `main` updates the site after a minute or two.

## Related

- [vectorheart-spotify-theme](https://github.com/iuer0/vectorheart-spotify-theme): a Spicetify theme for Spotify with a Y2K / HUD sci-fi look: chrome ribbons over a warped blue mesh, in a night and a day scheme.
- [dotfiles](https://github.com/iuer0/dotfiles): *Smoked Glass*, my Arch Linux desktop on Hyprland and Quickshell, the one described in the rice section of the lab.
- [raulette](https://github.com/iuer0/raulette): the game of our intermodular project, built by a team of six. More info at [raulette.es](https://raulette.es).
