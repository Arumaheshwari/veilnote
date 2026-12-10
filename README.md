# VeilNote

An anonymous personal problem-sharing and mentor guidance web application built for calm, thoughtful, distraction-free conversations.

**Live Demo:** [https://veilnote-eosin.vercel.app](https://veilnote-eosin.vercel.app)

---

## Features

* **Anonymous Alias Identity:** Generates a random, memorable alias (such as `QuietRiver_42`) with one-click alias regeneration—no sign-up or personal data required.
* **Category Filtering & Live Search:** Filter posts across **Career & Studies**, **Stress & Overthinking**, **Life Decisions**, **Confidence & Growth**, and **Relationships**, or search by keywords.
* **Mentor Guidance Threads:** Open any post in a clean detail modal to read existing advice, upvote helpful responses, and contribute structured mentor guidance.
* **Community Moderation & Demo Reset:** Built-in reporting threshold to hide unhelpful replies and a **Reset Demo** option to restore starter threads anytime.
* **Zero-Backend Fallback (`localStorage`):** Works seamlessly out of the box in the browser via `localStorage`, while keeping a clean `API_BASE` service layer ready to connect to a Python/MySQL backend.

---

## Tech Stack

* **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
* **Backend (Optional / Local Development):** Python, Flask, MySQL (`backend/app.py`)
* **Hosting:** Vercel

---

## Project Structure

```text
veilnote/
├── index.html      # Main layout, feed container, and <dialog> modals
├── styles.css      # Responsive card grid, typography, and modal styling
├── app.js          # Alias management, rendering, search/filter, and storage layer
├── backend/        # Optional Flask + MySQL REST API
└── README.md
