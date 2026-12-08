# MATH 205 Workspace

A study app for **MATH 205: Differential & Integral Calculus II** (Concordia), built from the course outline.

Live: https://boubabkk.github.io/math205/

## What's inside

| Section | What it does |
|---|---|
| **Course plan** | The 12 weeks with textbook sections, pages and every recommended problem to tick off. |
| **Lectures** | 24 lessons (every section + two exam-strategy lessons). Each starts with a plain-language "Start here" box; worked examples reveal one step at a time. |
| **Formula sheet** | Everything for the course in 17 sections, searchable and printable. |
| **Exercises** | 262 problems (easy / medium / hard) with an answer checker, three hints each and step-by-step solutions. |
| **Visual labs** | Riemann sums, FTC, area between curves, disk/washer volumes, improper integrals, series, Taylor polynomials. |
| **Practice problems** | Random problems generated on demand, including midterm and final mixes. |
| **Flashcards** | 24 formula cards with spaced repetition. |
| **Grade calculator** | Both grading schemes from the outline and the final-exam mark you need. |

Progress (ticks, read lectures, solved exercises) is saved in the browser.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173/math205/
npm run build      # production build in dist/
```

## Tests

Run after every change:

```bash
npm test           # unit + integration (Vitest): answer checker, all 262 answers verified, generators, content, app behaviour
npx playwright test   # browser tests on desktop and phone sizes; fails on any console error
```

Every push to `main` runs both test suites on GitHub Actions, then builds and deploys to GitHub Pages.

## Project layout

```
index.html               page markup (side menu, views, formula sheet)
src/main.js              app logic: views, lectures, exercises, labs, practice, flashcards, grades
src/style.css            styles
src/lib/evaluate.js      safe math-expression evaluator, exercise parser, answer checker
src/lib/generators.js    random practice-problem generators
src/lib/math.js          loads the bundled MathJax and typesets math
src/data/lectures.html   lecture content
src/data/starts.txt      "Start here" boxes (picture ~ idea ~ words ~ remember)
src/data/bank.txt        exercises: section ~ level ~ type ~ question ~ answer ~ hints ~ steps ~ check
tests/                   Vitest unit and integration tests
e2e/                     Playwright browser tests
```

The plan follows the Winter 2025 outline; check sections and dates against the current one.
