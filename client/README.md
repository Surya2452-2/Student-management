# Campusly Student Management Client

React and Vite admin interface for the Student Management API.

## Local development

1. Run `npm ci` in this directory.
2. Copy `.env.example` to `.env` and set `VITE_API_URL` if the API is not at `http://localhost:5000/api`.
3. Run `npm run dev`.

Useful commands:

- `npm run lint` — check the client source.
- `npm run build` — create the production bundle in `dist`.
- `npm run preview` — preview the production bundle locally.

The client includes student search/filter/pagination, CSV import preview and export, archive/restore, course and department management, administrator settings, activity history, and an overview dashboard with key totals and recently added students. Import updates an existing record only when its student ID matches; email conflicts are reported before import.

For Render, Vercel, and MongoDB Atlas deployment steps, see [Deployment](../DEPLOYMENT.md).
