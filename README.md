# Freedom Partner

The AFP staff hub: headlines with a Quick POV, points of view, policy papers, the Event Idea Generator, event checklists, security checks for events, venues and offices, quizzes and games, learning videos and a calendar. The design follows the Nova News template.

**Keep this repository private.** It holds internal material. Leave GitHub Pages off: outside GitHub Enterprise Cloud, a Pages site is public even when the repository is private.

## Run it

It's a plain website with no build step. From this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Add content

| To add | Do this |
|---|---|
| Headlines | `data/news.json`: headline, blurb, pov, issue, source, url, date |
| Positions | Run `node scripts/from-guide.mjs path/to/afp-pov-guide.json` |
| A paper or booklet | Put the PDF in `papers/`, then add a line to `data/papers.json` with `"url": "papers/name.pdf"` |
| A learning video | In `data/videos.json`, set the lesson's `url` to its YouTube link and its `image` to a picture in `images/videos/`. A lesson with no link shows "Coming soon" |
| Game questions | `data/quiz.json`: deck, q, options, answer (counting from 0), why |
| Events everyone sees | `data/events.json`: id, title, type, date, end, start, finish, location, notes |
| Policy POCs | `data/contacts.json`: `{"housing": {"name": "...", "email": "..."}}` |

Every issue id is in `data/positions.json`.

## What's saved where

There is no sign-in or shared database yet. Calendar entries, events, checklists, security checks, scores and notes stay in the browser on one device. `js/store.js` is the one place that saves; give it a shared backend with the same three functions and everything becomes shared.

## Check a change

`npm install`, then `npm run check`. It opens every page and tries every tool.

## Needs a person's approval

- Positions and Quick POVs are drafts built from AFP's website.
- The event security risk levels are a draft until AFP's security team approves them. The rule: no level until all 16 questions are answered, and a known plan to disrupt an event is at least High.
