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

**3. Get better German audio (recommended)**
On the iPhone, open Settings, Accessibility, Spoken Content (or Read and Speak), Voices, German, and download an Enhanced or Premium voice. Then choose it in the app under Profile, Settings.

**4. Add the German keyboard**
Settings, General, Keyboard, Keyboards, Add New Keyboard, German. Turn on Enable Dictation. You can then always speak your answers through the keyboard microphone, even if the app's own microphone button does not respond.

## Updating
When new files are pushed to `main`, GitHub publishes them by itself. The app then offers an "Update" button the next time you open it. Your progress stays, because it is stored on the phone.

## Looking up words
Tap any word in a German sentence to see its English meaning, its dictionary form and, where available, the whole sentence in English. Split verbs (stehe ... auf) and fixed expressions are recognised. "Add to my words" puts the word into your reviews, and Practice, My words, Looked up lists everything you tapped. It works offline. It is switched off for unanswered questions in the placement check, mastery checks and level tests.

## What is stored, and where
All progress is in the browser database (IndexedDB) on your iPhone, in these stores: kv (profile, settings, level tests, topic checks), cards (review schedule), attempts, lessons, days, sessions, conversations, achievements, mistakes. Nothing is sent to a server. Deleting the Home Screen app deletes the data, so use Settings, Back up progress.

## Limits of the free version
- The tutor and conversation partners are built in and rule-based. They do not understand free text the way an online AI does.
- Pronunciation feedback shows which words speech recognition understood. It does not grade your accent.
- Audio is spoken by the iPhone's German voices. There are no studio recordings.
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

Fonts: Figtree and Bricolage Grotesque (SIL Open Font License). ts-fsrs, React: MIT.
