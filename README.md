# Time Club — Free Offline Clock and Time Practice for Kids

**[Open Time Club](https://adi-and-dev.github.io/time-practice-for-kids/)** — a free, offline-first educational app for kids to learn time, read analog and digital clocks, and practise through interactive quizzes. Time Club is a companion to [Math Club](https://adi-and-dev.github.io/math-practice-for-kids/) in the Adi & Dev learning series.

Designed for primary school children (approximately ages 6–10). No ads, login, subscription, analytics or runtime dependencies. It is an independent learning aid, not an official curriculum or assessment product.

## Learn time

Explore a working analog clock alongside an editable digital clock. Drag either hand, change the hour or minute, or use step buttons. The hour hand moves gradually as minutes pass. Six interactive lessons progress through:

1. Short hour hand and long minute hand.
2. Half past, quarter past and quarter to.
3. Counting minutes by five.
4. Exact minutes and rollover to the next hour.
5. AM, PM, noon, midnight and the 24-hour day.
6. Elapsed time, using a start time and a movable end time.

The teaching design introduces concepts visually, uses everyday language, and treats mistakes as opportunities to learn rather than failures.

## Practise at your own pace

Select an activity, difficulty, question count and answer mode **before starting the quiz**. Answer mode is fixed for the entire quiz, including replay and mistake practice.

| Activity | Learning goal |
|---|---|
| Analog Clock | Read an analog clock and give the time |
| Digital Clock | Understand the hour, minutes past/until the hour, and elapsed time |
| Mixed Clocks | Combine analog and digital questions |
| Time Basics | Units, time conversions, AM/PM and durations |

| Difficulty | Learning focus | Optional timer |
|---|---|---:|
| Easy | Full hours, half hours and simple time concepts | Untimed |
| Medium | Five-minute intervals, quarters and simple conversions | 45 seconds |
| Challenge | Exact minutes and elapsed-time reasoning | 30 seconds |

Timers are off by default, and pause when the app is in the background or a dialog is open. Mistake practice is always untimed.

- **Choose answer:** select from answer options (default).
- **Type answer:** no choices appear at all; type hours and minutes, a whole number, or AM/PM as appropriate, then Submit. Leading zeroes are accepted; invalid values are not counted as attempted answers.
- Choose 5, 10, 20 or 30 questions. Get supportive feedback, scores, accuracy, and explanations. Review or practise mistakes.
- An optional local nickname/avatar can be edited or removed.

## Install Time Club on your phone

Open the [app](https://adi-and-dev.github.io/time-practice-for-kids/) in a regular browser, not the browser embedded in a messaging app. Tap **Install** inside Time Club for a step-by-step guide. Wait for **Offline ready** before going offline.

### Android (Chrome)
1. Open the app link in Chrome.
2. Tap Install in the app, or Chrome’s three-dot menu and choose Install app, Install and create shortcut, or Add to Home screen.
3. Confirm installation and open Time Club from the home screen.

### iPhone and iPad (Safari)
1. Open the app link in Safari.
2. Tap Share (or Page Menu, then Share) and choose Add to Home Screen.
3. Enable Open as Web App if shown, then tap Add.

The wording varies by browser and OS. **Current release: 1.0.1** (visible next to the offline status).

### Offline use and updates

After setup, switch on airplane mode and reopen Time Club. Lessons, quizzes and the local profile run offline. New releases are checked after coming online or reopening. An ongoing quiz is not interrupted for an update; return to Home or close and reopen the app. If several app windows are open, close them to finish the update. Clearing browser storage may require another online visit.

Time Club uses separate path-scoped cache and profile keys from Math Club. It does not intercept Math Club's requests or delete its caches.

## Development and testing

The app is plain HTML, CSS, JavaScript, a manifest and a service worker. There is no production build step or runtime dependency.

```sh
python3 -m http.server 8000 --directory site
```

Open http://localhost:8000. Use HTTP on localhost or HTTPS for service worker and installation support, rather than opening the HTML directly.

```sh
npm ci --ignore-scripts
npx --no-install playwright install --with-deps chromium
npm test
```

Tests cover clock angles, rollover, valid times, quiz generation and difficulty, both answer modes, validation, teaching clock interaction, scoring and retry, timers, responsive layouts, security policy, installability, offline operation, cache isolation and update behaviour. To test a published release, set `TEST_URL` to the full app URL (including trailing slash).

GitHub Actions tests and publishes only the verified `site/` directory from main. Bump the app version and service worker cache version when cached files change. To roll back, revert the release and assign a new cache version.

## Privacy and security

The app does not collect learner information or score history. A nickname and avatar preference are stored only by the current browser. Use a nickname, not a full name. Quiz state stays in memory. Hosting providers may process standard network logs. App code and public assets contain no private learner data. See [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).
