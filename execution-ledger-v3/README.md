# Execution Ledger

I built this to keep myself honest about daily tasks, study and trading discipline. It runs in the browser, installs like an app and works offline.

## What it does

- A day runs from 02:00 to 02:00, so late nights count for the right day.
- I can only edit today and yesterday. Older days are locked, and unfinished tasks show as Missed.
- Tasks and whole days are rated: Half, Completed, Productive or Great.
- Weekly off days (Monday by default) don't count against me.
- Stats are a calendar heatmap and a line chart (all tasks or one task), from 7 days to 1 year.
- Stats begin on the day I started. Sample data only appears in the Demo tab.
- A Demo tab shows how the visuals look in different situations.
- Six themes: four dark, two light.

## Run it locally

It uses JavaScript modules, so it needs a local server:

    python3 -m http.server

Then open http://localhost:8000.

## Put it on GitHub Pages

Push the folder to a repository, then go to Settings > Pages and deploy from the `main` branch.

## Folders

    index.html       page shell
    css/themes.css   colours and fonts for each theme
    css/app.css      layout and components
    js/config.js     ratings, themes, ranges
    js/dates.js      02:00 rollover
    js/rules.js      locks, scores, streaks
    js/store.js      saving, loading, validation
    js/views.js      screens
    js/charts.js     chart, heatmap
    js/demo.js       sample scenarios
    js/install.js    install button
    js/app.js        events and startup
    sw.js            offline cache

When you add a file, list it in `sw.js` and raise the cache version.

## Limits

Data stays in this browser, so export a backup now and then. The locks are client side: changing the device clock or editing storage gets around them. A backend would be needed to enforce them properly.
