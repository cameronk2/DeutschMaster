# Deutsch Meister

A German course from A1 to C2 for iPhone. It installs from Safari, works offline and costs nothing to run: no server, no AI service, no account, no API keys.

## Put it on your iPhone (free)

**1. Switch the website on (once)**
In this repository on GitHub: Settings, Pages, "Deploy from a branch", branch `main`, folder `/ (root)`, Save. After a minute or two the app is at https://cameronk2.github.io/DeutschMaster/

The finished app is at the top level of the repository. Its source code is in `source/`. Any other host that serves static files over https works too.

**2. Install it**
1. Open the address in Safari on your iPhone.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the Home Screen and start there. The Home Screen app keeps its own progress, separate from Safari.

**3. Add the German keyboard**
Settings, General, Keyboard, Keyboards, Add New Keyboard, German. Turn on Enable Dictation. You can then always speak your answers through the keyboard microphone, even if the app's own microphone button does not respond.

## Updating
When new files are pushed to `main`, GitHub publishes them by itself. The app then offers an "Update" button the next time you open it. Your progress stays, because it is stored on the phone.

## Looking up words
Tap any word in a German sentence to see its English meaning, its dictionary form and, where available, the whole sentence in English. Split verbs (stehe ... auf) and fixed expressions are recognised. "Add to my words" puts the word into your reviews, and Practice, My words, Looked up lists everything you tapped. It works offline. It is switched off for unanswered questions in the placement check, mastery checks and level tests.

## The voice
All course audio (5,560 clips, about 28 MB) uses Thorsten-Voice by Thorsten Müller, released under CC0, generated with the open-source Piper model `de_DE-thorsten-medium`. Second speakers in dialogues are the same voice, slightly deeper. Recordings load per unit when needed and are then kept for offline use.

## What is stored, and where
All progress is in the browser database (IndexedDB) on your iPhone, in these stores: kv (profile, settings, level tests, topic checks), cards (review schedule), attempts, lessons, days, sessions, conversations, achievements, mistakes. Nothing is sent to a server. Deleting the Home Screen app deletes the data, so use Settings, Back up progress.

## Limits of the free version
- The tutor and conversation partners are built in and rule-based. They do not understand free text the way an online AI does.
- Pronunciation feedback shows which words speech recognition understood. It does not grade your accent.
- The German voice is synthetic, though natural-sounding. Text without a recording (such as your own sentences) uses an iPhone voice.
- Web push needs a server, so reminders go through the iPhone Calendar instead.
- There is no leaderboard with other people. You compete with your own earlier weeks.
- The level tests are the app's own and are not CEFR certificates.

## For developers
React, TypeScript, Vite, ts-fsrs (spaced repetition). Run these inside `source/`. Course text lives in `source/content/*.txt`. After a build, copy the contents of `source/dist/` to the top level of the repository.

    npm install
    npm run dev       # local development
    npm test          # answer checking, scheduling, grammar rules, every lesson
    npm run build     # validates content, type-checks, builds dist/ with the service worker

To add a unit, copy a `U ...` block in `content/`, change it and run `npm run content`. The builder stops with a message if anything is missing, including any German word without a definition (add those to `content/glossary.txt`).

The recordings are in `audio/` at the top level. For a build, copy that folder to `source/public/audio/` first. New or changed texts: `npx tsx scripts/audio-texts.ts`, record with `tools/record-voice.py`, then join with `scripts/build-audio.py`.

Fonts: Figtree and Bricolage Grotesque (SIL Open Font License). ts-fsrs, React: MIT.
