# PulseWorks AI

## Run locally

1. Start MongoDB, then configure `backend/.env` with `MONGO_URL` and `JWT_SECRET`. `GEMINI_API_KEY` is needed for the AI assistant.
2. In `backend`, run `npm install` once and then `npm run dev`. The API and Socket.IO server listen on port `3001`.
3. In `frontend`, run `npm install` once and then `npm run dev`. Open the Vite URL, normally `http://localhost:5173`.

The frontend connects to `http://localhost:3001/api` for HTTP requests and `http://localhost:3001` for Socket.IO by default. Optional `VITE_API_URL` and `VITE_SOCKET_URL` variables can override those URLs.

## Verify

- Check `http://localhost:3001/api/health` for the backend health response.
- Log in from the frontend; API requests and Socket.IO use the JWT returned by the login endpoint.
- Open the Tasks page in two authenticated browser sessions. Join the same workspace and create, update, or delete a task in one session to see the other update in real time.
- Run backend tests with `npm test` from `backend`.
- Run frontend checks with `npm run lint` and `npm run build` from `frontend`.

Socket.IO reuses the authenticated `join_workspace` and `leave_workspace` events. Workspace creation and successful task mutations are broadcast using `workspace_created`, `task_created`, `task_updated`, and `task_deleted`.
