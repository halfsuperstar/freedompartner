# Freedom Partner

The AFP staff hub: headlines with a Quick POV, points of view, policy papers, the Event Idea Generator, event checklists, security checks for events, venues and offices, quizzes and games, learning videos and a calendar. The design follows the Nova News template.

There is no login. Anyone with the link can open the hub and use it, so put only public material in this repository.

## Put it online

1. Settings, General, Danger Zone: Change visibility to public. A free GitHub account needs this for Pages.
2. Settings, Pages: under Source pick "Deploy from a branch", then branch `main` and folder `/ (root)`, and Save.
3. The link shows on that page after a few minutes. Add `#install` to the end of it to open the steps for adding the hub to a phone.

Every push to `main` updates the site. After changing anything outside `data/`, run `npm run build` first, so phones pick up the new version.

## Run it

From this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Add content

| To add | Do this |
|---|---|
| Headlines | `data/news.json`: headline, blurb, pov, issue, source, url, date. For a photo add `image` (the article's own picture link) and `credit`. With no photo, or if one won't load, a drawing shows. Photos for guide headlines are kept in `scripts/photos.json` |
| Positions | Run `node scripts/from-guide.mjs path/to/afp-pov-guide.json` |
| A paper or booklet | Put the PDF in `papers/`, then add a line to `data/papers.json` with `"url": "papers/name.pdf"` |
| A learning video | In `data/videos.json`, set the video's `url` to its YouTube link, its `image` to a picture in `images/videos/` and its `about` to a short description. Each series has `about` (top of its page) and `end` (bottom). A lesson with no link shows "Coming soon" |
| Game questions | `data/quiz.json`: deck, q, options, answer (counting from 0), why |
| Events everyone sees | `data/events.json`: id, title, type, date, end, start, finish, location, notes |
| Policy POCs | `data/contacts.json`: `{"housing": {"name": "...", "email": "..."}}` |

Every issue id is in `data/positions.json`.

## What's saved where

There is no shared database. Calendar entries, events, checklists, security checks, scores and notes stay in the browser on one device. `js/store.js` is the one place that saves; give it a shared backend with the same three functions and everything becomes shared.

## Check a change

`npm install`, then `npm run check`. It opens every page and tries every tool.

## Needs a person's approval

- Positions and Quick POVs are drafts built from AFP's website.
- The event security risk levels are a draft until AFP's security team approves them. The rule: no level until all 16 questions are answered, and a known plan to disrupt an event is at least High.
