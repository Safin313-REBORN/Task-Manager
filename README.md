# Task Manager

A clean, responsive, zero-dependency task manager built with vanilla HTML, CSS, and JavaScript. Tasks and theme preferences persist locally in your browser with no backend or sign-in required.

**Live Demo:** [https://safin313-reborn.github.io/Task-Manager/](https://safin313-reborn.github.io/Task-Manager/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/Hosted-GitHub%20Pages-0ea5e9?style=flat-square&logo=github)

## Key Features

- **Full CRUD with Keyboard Support:** Add tasks with `Enter`, toggle completion, edit inline (`Save` / `Cancel` / `Esc`), and delete tasks with inline validation feedback.
- **Metadata & Overdue Tracking:** Assign priority (`Low`, `Medium`, `High`), category (`General`, `Work`, `Study`, `Personal`, `Errands`), and optional due date with automatic overdue highlighting.
- **Search, Filters & Sorting:** Filter by `All`, `Active`, `Completed`, or `Overdue`, search live across titles/categories/priorities, and sort by newest, due date, priority, or title.
- **Local Persistence & Portability:** Automatic `localStorage` saving, one-click `Clear Completed`, and JSON export/import backup.
- **Accessible Responsive UI:** Light/Dark mode toggle synced with system preference, progress bar summary, keyboard focus rings, and mobile-first layout.

## Tech Stack

- HTML5 (semantic markup & ARIA labels)
- CSS3 (custom properties, CSS Grid/Flexbox, light/dark themes)
- Vanilla JavaScript (ES6+, `localStorage`, Blob/File API)

## Project Structure

```text
Task-Manager/
├── index.html   # App layout, composer form, filters, and stats
├── style.css    # Theme tokens, responsive layout, and states
├── JS.js        # State management, CRUD, search/sort, import/export
├── .gitignore   # Ignore OS, editor, and env files
└── README.md    # Project documentation
```

## Local Setup

No build step or package manager required:

```bash
git clone https://github.com/Safin313-REBORN/Task-Manager.git
cd Task-Manager
python3 -m http.server 8080
```

Open `http://localhost:8080` in your browser (or open `index.html` directly).
