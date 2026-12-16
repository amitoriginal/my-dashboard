# My Dashboard

A web app for one person's iPhone. Apple's Shortcuts app saves files to a `Dashboard` folder in iCloud Drive.
The person opens this page, taps **Load** and picks that folder. The page turns the files into a day replay, a
map and trends. There is no server and no account.

## Where the context is

| Before you | Read |
|---|---|
| plan new work | [docs/status.md](docs/status.md): what works, what was never tried on the iPhone, what comes next |
| suggest another approach, library or service | [docs/decisions.md](docs/decisions.md): the reasons, and what was turned down |
| rely on something iOS does | [docs/iphone.md](docs/iphone.md): facts with sources, and which ones were tested |
| change a file format or a shortcut | [docs/files.md](docs/files.md): what the shortcuts write and the app reads |

Details about one part of the code are in `.claude/rules/` and load when its files are opened. When a change
makes any of these files untrue, correct it in the same commit.

## Commands

| Command | Use |
|---|---|
| `npm run dev` | Work on the app. The security rule and offline use don't exist here |
| `npm run phone` | Build it and serve it to an iPhone on the same Wi-Fi |
| `npm run lint`, `npm test`, `npm run build` | Run all three before a commit. `build` also checks types |

A push to `main` publishes the app to https://amitoriginal.github.io/my-dashboard/ (`.github/workflows/publish.yml`).

## Rules

- **Data stays on the device.** The only outside address is `https://tiles.openfreemap.org`, and only while the
  street map is switched on. It starts switched off. Ask the owner before adding any other address. That includes
  analytics, web fonts and looking up place names. Such a change also touches `POLICY` in `vite.config.ts`,
  `STREETS_NOTE` in `src/map/MapFrame.tsx` and the privacy text in `src/screens/DataScreen.tsx`.
- **Nothing personal in this repository.** It is public. Tests, sample data, screenshots and docs use made-up
  people and places. Never commit real files from a Dashboard folder.
- **Never guess.** A missing day is missing, not zero. Between two saves there is a straight line and no invented
  route. A value based on few days says so. A pattern is never called a cause.
- **Plain words on screen.** Short sentences, no jargon. A *save* is one entry from a shortcut, a *place* is a
  single spot, and an *area* is about the size of a city.
- **Light and dark.** Check both at 402 × 874, the size of an iPhone 17. Colors are defined once, in
  `src/styles.css`. Charts and maps get them through `src/charts/theme.ts`.

## Style

- No semicolons, single quotes, two spaces.
- Comments explain why, in plain English.
- A few more lines are better than another dependency.
- Every rule about data or statistics has a test, and so does every bug that was fixed there.

## Checking a change

- `npm test` covers reading, combining, storing and statistics. It draws nothing, so look at screens yourself.
- Offline use, updates and the security rule exist only in the built app. Test them with `npm run phone`, or with
  any server that serves `dist`.
- Check maps in a normal or headless browser such as Edge or Chrome. The Browser pane in the Claude app draws no
  map while it is hidden, and it can't store files for offline use.
- `test-data/Dashboard` holds made-up files for the **Load** button.

## Traps

- A day is text such as `2026-12-16`, in the phone's local time. Calculate with `src/data/dates.ts` and not with
  `new Date(day)`, or clock changes add and drop days.
- The newest day is usually unfinished. Averages end at `lastDay`, and places run on to `lastPlaceDay`.
- After publishing, an open app keeps running the old version, even after a reload. The new one starts once the
  app was closed completely.
- A page opened over plain Wi-Fi (`http://192.168…`) has no offline use, because that needs HTTPS.
