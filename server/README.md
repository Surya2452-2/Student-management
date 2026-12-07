# Student Management API

Express and MongoDB API for the Campusly admin client.

## Setup

1. Install Node.js and run `npm install` in this directory.
2. Copy `.env.example` to `.env`; set a private `JWT_SECRET` with at least 32 characters and configure `MONGODB_URI`.
3. Start MongoDB.
4. Set `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` of at least 12 characters in `.env`, then run `npm run seed:admin`. The command creates the initial administrator and will not overwrite an existing account. Additional equal-permission administrators can be created from the authenticated Settings page.
5. Run `npm run seed:catalog` once to add any existing student course and department values to the managed catalogs. This command is safe to rerun.
6. Start the API with `npm run dev` (or `npm start`).

The client uses `http://localhost:5000/api` by default. Change `VITE_API_URL` in the client environment when deploying elsewhere. `CLIENT_ORIGIN` may contain a comma-separated allowlist of browser origins.

Login attempts are limited to 10 per 15 minutes by default and in production. Set `NODE_ENV=development` in the local `.env` to disable the limiter during development; `NODE_ENV=test` also disables it for automated tests.

## Endpoints

All endpoints except health and login require `Authorization: Bearer <JWT>`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API and MongoDB readiness |
| `POST` | `/api/auth/login` | Admin login; returns `{ token, admin }` |
| `PATCH` | `/api/auth/password` | Change the signed-in admin's password; invalidates that admin's existing sessions |
| `GET`, `POST` | `/api/admins` | List or add equal-permission administrator accounts |
| `DELETE` | `/api/admins/:id` | Remove another administrator; self-removal and removing the last account are blocked |
| `GET` | `/api/activity` | Read paginated administrator activity history |
| `GET` | `/api/students` | Paginated list; supports `page`, `limit`, `search`, `course`, `department`, `status`, and `archived=true` |
| `GET` | `/api/students/export` | Download the filtered student list as CSV |
| `GET` | `/api/students/options` | Distinct course and department values for filters |
| `POST` | `/api/students` | Create a student |
| `POST` | `/api/students/import/preview` | Validate CSV records and classify them as create/update without writing |
| `POST` | `/api/students/import` | Apply valid CSV rows; accepts up to 500 records and reports row failures |
| `PATCH` | `/api/students/bulk/status` | Update status for up to 100 active student records |
| `PATCH` | `/api/students/bulk/archive` | Archive up to 100 active student records |
| `GET` | `/api/students/:id` | Read a student |
| `PUT` | `/api/students/:id` | Replace a student's validated record |
| `PATCH` | `/api/students/:id/archive` | Archive a student without deleting the record |
| `PATCH` | `/api/students/:id/restore` | Restore an archived student |
| `DELETE` | `/api/students/:id` | Permanently delete a student |
| `GET` | `/api/dashboard/stats` | Current student, course, and department totals |
| `GET` | `/api/dashboard/recent-students` | Five most recently added active student records |
| `GET`, `POST` | `/api/courses` | List or add managed courses |
| `DELETE` | `/api/courses/:id` | Remove a course from the catalog |
| `GET`, `POST` | `/api/departments` | List or add managed departments |
| `PUT` | `/api/courses/:id` | Rename a catalog course |
| `PUT` | `/api/departments/:id` | Rename a catalog department |
| `DELETE` | `/api/departments/:id` | Remove a department from the catalog |

All student, dashboard, catalog, activity, and admin-management endpoints require `Authorization: Bearer <JWT>`. Archiving hides a student from the current directory and dashboard but preserves the record; permanent deletion remains available. Import matches records by student ID, skips invalid rows, and rejects email conflicts. Catalog renames and deletion do not change values already saved on student records. Student list responses use `{ students, totalStudents, page, limit, totalPages }`. Student IDs and email addresses are unique. Errors use `{ message }` and appropriate HTTP status codes.

## Tests

Run `npm test`. Tests exercise the Express endpoints with isolated Mongoose model doubles and do not require or write to a MongoDB instance.
