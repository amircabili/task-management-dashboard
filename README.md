# Task Management Dashboard

Hebrew RTL task management dashboard for an Angular home assignment. The app uses a local `json-server` API, a simple login flow, protected dashboard routes, a Kanban-style task board, priority filtering, CRUD actions, and practical unit tests.

Built with modern Angular standalone architecture.
The goal was to keep the solution clean, maintainable, and realistic within the assignment scope.

## Features

### Authentication

- Email/password login against `json-server`
- Session persistence in `sessionStorage`
- Session id normalization to keep user-task ownership consistent
- Protected dashboard route with a functional guard
- Functional HTTP interceptor that adds a bearer token when a session exists

### Dashboard

- Task loading scoped to the current logged-in user
- Three Kanban columns: `todo`, `in-progress`, and `done`
- Priority filter across all columns
- Search by task title and description
- Loading, empty, and error states

### Task Management

- Create and edit tasks in Angular Material dialogs
- Update task status from each card
- Delete tasks from the board
- Local board updates after successful create, update, and delete calls
- Native submit handling for both login and task dialog forms

### Hebrew RTL UX

- `lang="he"` and `dir="rtl"` set on the document root
- Hebrew labels and user-facing messages
- Responsive login and dashboard layouts
- Shared Material error dialog for API failures
- Material icon ligatures and typography are connected to design-system tokens
- Mixed Hebrew/English text fields use `dir="auto"` for better readability

## Tech Stack

- Framework: Angular 21.2.x
- UI: Angular Material 21.2.x
- Language: TypeScript 5.9.x
- State: Angular signals and computed state
- Forms: Angular signal-based forms
- HTTP: Angular `HttpClient` with a functional interceptor
- Mock API: `json-server`
- Tests: Karma + Jasmine
- Linting: `angular-eslint`

Angular patterns used in the project:

- Standalone components
- Signals and computed state
- Functional guards and interceptors
- Lazy-loaded routes
- Angular Material
- OnPush change detection
- Signal-based forms

## Architecture

The project is organized by feature. App-level services live in `core`, and reusable models/components live in `shared`.

```text
Login Page
  -> AuthService
  -> sessionStorage
  -> authGuard protects /dashboard
  -> authTokenInterceptor adds Authorization header

Dashboard Page
  -> loads tasks and filters them by the current user
  -> filters and groups tasks with computed state
  -> delegates create/update/delete calls to TaskService
  -> shows API errors through ErrorPopupService

json-server
  -> db.json on http://localhost:3000
```

### Routing

| Path         | Access    | Description                   |
| ------------ | --------- | ----------------------------- |
| `/login`     | Public    | Lazy-loaded login page        |
| `/dashboard` | Protected | Lazy-loaded dashboard feature |
| `/`          | Redirect  | Redirects to `/dashboard`     |
| `/**`        | Redirect  | Redirects to `/dashboard`     |

### Auth Flow

1. The user submits email and password on the login page.
2. `AuthService` requests `GET /users?email=&password=`.
3. A session object is stored in `sessionStorage`.
4. `authGuard` allows dashboard navigation only when a token exists.
5. `authTokenInterceptor` attaches `Authorization: Bearer <token>` to outgoing HTTP requests.
6. Failed login attempts clear any stale local session.

### Data Flow

- `DashboardPageComponent` owns visible task state, filters, grouping, loading, and mutation state.
- `TaskService` handles task API calls and normalizes task status, priority, and `userId` values.
- `AuthService` normalizes session ids restored from login/storage.
- `task-column`, `task-card`, and `task-form-dialog` are UI components that emit events upward.
- `ErrorPopupService` centralizes user-friendly error messages.

## Project Structure

```text
Task_Management_Dashboard/
├── db.json
├── package.json
├── angular.json
├── eslint.config.js
└── src/
    ├── index.html
    ├── main.ts
    ├── styles.scss
    ├── styles/
    │   ├── design-system.scss
    │   ├── _tokens.scss
    │   ├── _base.scss
    │   ├── _layout.scss
    │   ├── _components.scss
    │   └── _material-overrides.scss
    └── app/
        ├── app.config.ts
        ├── app.routes.ts
        ├── core/
        │   ├── api.config.ts
        │   ├── auth/
        │   │   ├── auth.guard.ts
        │   │   └── auth.service.ts
        │   ├── http/
        │   │   └── auth-token.interceptor.ts
        │   └── ui/
        │       └── error-popup.service.ts
        ├── features/
        │   ├── auth/
        │   │   └── login-page/
        │   └── dashboard/
        │       ├── dashboard.routes.ts
        │       ├── dashboard-page/
        │       ├── components/
        │       │   ├── task-card/
        │       │   ├── task-column/
        │       │   └── task-form-dialog/
        │       └── data/
        │           └── task.service.ts
        └── shared/
            ├── components/
            │   └── error-popup/
            └── models/
                ├── task.model.ts
                └── user.model.ts
```

## Quick Start

### Prerequisites

- Node.js 20 LTS or newer
- npm 9 or newer

### Install

```bash
npm install
```

### Run App And API

```bash
npm start
```

This starts:

| Service     | URL                     |
| ----------- | ----------------------- |
| Angular app | `http://localhost:4200` |
| Mock API    | `http://localhost:3000` |

### Run Separately

```bash
npm run start:api
npm run start:ui
```

### Build

```bash
npm run build
```

The build output is written to `dist/task-management-dashboard/`. The `prebuild` script runs lint before the production build.

## Demo Credentials

Seed users are defined in `db.json`:

| User  | Email               | Password   |
| ----- | ------------------- | ---------- |
| Alice | `alice@example.com` | `alice123` |
| Bob   | `bob@example.com`   | `bob123`   |

Each user sees only their own tasks.

## API Reference

Base URL: `http://localhost:3000`

### Users

```http
GET /users?email=alice@example.com&password=alice123
```

Used by the login flow. A matching user record becomes the local session.

### Tasks

```http
GET    /tasks
POST   /tasks
PATCH  /tasks/:id
DELETE /tasks/:id
```

Task fields used by the UI:

```json
{
  "id": 1,
  "userId": 1,
  "title": "Prepare dashboard",
  "description": "Create the first board layout",
  "priority": "high",
  "status": "todo",
  "createdAt": "2026-05-01T10:00:00.000Z",
  "updatedAt": "2026-05-01T10:00:00.000Z"
}
```

Accepted values:

| Field      | Values                         |
| ---------- | ------------------------------ |
| `status`   | `todo`, `in-progress`, `done`  |
| `priority` | `low`, `medium`, `high`        |

## Testing

Run the unit tests once:

```bash
npm test -- --no-watch --browsers=ChromeHeadless
```

Current test coverage focuses on practical behavior:

- `auth.service.spec.ts`: login success, failed login cleanup, logout, session restore
- `auth.guard.spec.ts`: authenticated access and unauthenticated redirect
- `auth-token.interceptor.spec.ts`: Authorization header behavior
- `task.service.spec.ts`: fetch, create, update status, delete, string/number id normalization
- `dashboard-page.component.spec.ts`: priority filtering, status grouping, and action wiring (create/edit/status/delete/logout)
- `task-form-dialog.component.spec.ts`: native dialog submit behavior
- `login-page.component.spec.ts`: native login submit behavior
- `app.component.spec.ts`: app bootstrap smoke test

## Troubleshooting

### `File db.json not found`

Run commands from the project root, where `package.json` and `db.json` are located.

### Dashboard Shows A Network Error

Start the mock API:

```bash
npm run start:api
```

The UI expects the API at `http://localhost:3000`.

### Port 4200 Is Already In Use

Use another dev-server port:

```bash
npx ng serve --port 4201
```

### Login Works But The Board Is Empty

Check that the logged-in user has tasks in `db.json`, or create a new task from the dashboard.

### Build Fails On Lint

Run lint directly, fix the reported file, then build again:

```bash
npm run lint
npm run build
```

## Design Decisions

- `json-server` keeps the backend simple while still exercising real HTTP calls.
- `sessionStorage` is enough for this assignment and avoids pretending the demo has full production auth.
- Session and task user ids are normalized at the app boundary because `json-server` can return mixed string/number ids.
- Functional guards and interceptors keep routing and token behavior small.
- Signals and computed state fit the dashboard filtering and grouping logic without adding a state library.
- Angular Material keeps the UI consistent without a lot of custom component code.
- Design-system styles are split into focused partials (tokens/base/layout/components/material overrides).
- RTL and Hebrew copy are handled from the document root through the visible UI.

### Auth and data-scope notes

- Authentication is intentionally lightweight because `json-server` is a mock backend for this project.
- Login is implemented to avoid sending passwords in URL query parameters.
- Auth/public login requests intentionally bypass bearer-token injection in the interceptor.
- Dashboard task loading is scoped by `userId` at the API request level, rather than fetching all tasks and filtering only on the client.
- Invalid `userId` values fail clearly instead of silently defaulting to `0`.

## Tradeoffs

Given the assignment timeline, I focused on:

- stable core functionality
- clean RTL Hebrew UX
- maintainable Angular structure
- predictable state handling
- clear error/loading states

I intentionally avoided heavier additions such as NgRx, drag-and-drop, and complex backend abstractions because they were not required for the assignment.

## Future Improvements

- Add Playwright E2E coverage for login and task CRUD
- Add confirmation before deleting a task
- Add optimistic updates with rollback on failure
- Extract Hebrew copy into Angular i18n files for a larger app
- Improve keyboard navigation across the board
- Add drag-and-drop between columns if the assignment scope expands
