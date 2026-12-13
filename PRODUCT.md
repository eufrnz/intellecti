# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Teacher (primary operator):** one private English teacher (or a very small number of teachers) running their own students. The teacher prepares study plans day by day, keeps a library of activities organized by theme, assigns plans to students with start and due dates, grades written and notebook exercises, and follows each student's progress.
- **Students:** the teacher's own students, of all ages (kids, teens and adults). They open their assigned plans, study the contents in order, answer quizzes and exercises, play Wordwall games, submit work, and track points, grades and their daily study streak. The same interface serves a child and an adult professional.

## Product Purpose

Give one English teacher a single place to build lessons, hand them out to each student, and see who is keeping up, and give each student a clear daily path to follow. Success means the teacher spends less time preparing and chasing work, and students study a little every day (streak) and finish their plans before the due date.

## Positioning

Built around how a private English teacher actually works: day-by-day study plans made of mixed content (lesson blocks, YouTube videos, quizzes, written exercises, PDF readings, Wordwall games), a reusable activity library split into Grammar, Vocabulary and Skills, and weekly review activities worth points with fixed dates. Not a general LMS for large institutions.

## Operating Context

- Teacher: desktop/laptop for building plans and grading; content is created in the app (lesson blocks, quizzes) or brought in from outside (YouTube links, PDF files, Wordwall embed codes).
- Students: phone and computer; short daily sessions (streak counts days with access).
- Assignments close automatically after their due date (daily job).

## Capabilities and Constraints

- Separate teacher and student accounts; token login; passwords with at least 8 characters and one special character; unique e-mail.
- Study plans: title, description, draft/published status, days, ordered contents of type Lesson, Video, Quiz, Exercise, Reading (PDF) and Wordwall; optional practice question per content.
- Assignments: one plan to one or many students, start and due dates, per-student progress and points.
- Activity library: tabs Grammar / Vocabulary / Skills, theme folders, activity types (explanation, short video, online writing exercise, Wordwall game, notebook exercise with photo upload, quiz, knowledge test), audience tag (kids, teens, adults, all), weekly review activities with points and dates, teacher grading with feedback.
- Engagement: daily streak, history of access days, points ranking.
- Interface language: **both Portuguese and English, chosen by each user** (product decision). Not implemented yet: today the UI mixes Portuguese and English labels. Lesson content itself is English.
- Undecided: dark mode (explicitly left for later); number of teachers beyond "one or a few" is not a goal.

## Brand Commitments

- Name: Intellecti. Logo: `frontend/public/logo.svg` (navy and red).

## Evidence on Hand

- Example content generated in-app: "Present Perfect" (with "Present Perfect Exercise") and "Wild animals – wordsearch (kids)".
- No testimonials, customer logos, pricing or usage metrics exist; do not fabricate them.

## Product Principles

1. The teacher's time is the scarcest resource: building, assigning and grading must take few steps.
2. A student should always know what to do next and by when.
3. Small daily progress beats long sessions: streak, points and short contents support the habit.
4. One interface must work for a child and an adult without feeling childish or bureaucratic.
5. Show only what is real: no placeholder data, fake notifications or controls that do nothing.
