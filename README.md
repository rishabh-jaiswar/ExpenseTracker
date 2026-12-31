# ExpenseTracker

## Run locally

1. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` and a private `JWT_SECRET`.
2. Start the API from the `backend` directory with `npm install` and `npm start`.
3. Copy `frontend/.env.example` to `frontend/.env`, then start the Vite app from `frontend` with `npm install` and `npm run dev`.
4. Open the local Vite URL and register an account. Income, expense, dashboard, and profile data are stored in MongoDB through the API.

## Deploy the frontend to GitHub Pages

The frontend is a Vite app in the `frontend` directory. The GitHub Actions workflow builds it and publishes `frontend/dist` when changes are pushed to `main`.

In the repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**. The site will be available at:

`https://rishabh-jaiswar.github.io/ExpenseTracker/`

The app uses hash-based navigation on GitHub Pages, so pages appear after the `#` (for example, `/#/income`).

GitHub Pages hosts only the frontend. To use API-backed features, deploy the Express backend separately and replace the frontend's local API URL with the deployed backend URL.

After hosting the backend, add a repository Actions variable named `VITE_API_BASE_URL` with the backend API base URL (for example, `https://your-api-host.example/api`). Configure the backend's `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN` in its hosting environment. Then rerun the GitHub Pages workflow.