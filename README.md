# ExpenseTracker

## Deploy the frontend to GitHub Pages

The frontend is a Vite app in the `frontend` directory. The GitHub Actions workflow builds it and publishes `frontend/dist` when changes are pushed to `main`.

In the repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**. The site will be available at:

`https://rishabh-jaiswar.github.io/ExpenseTracker/`

GitHub Pages hosts only the frontend. To use API-backed features, deploy the Express backend separately and replace the frontend's local API URL with the deployed backend URL.