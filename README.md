# BoxDome App

A movie discovery app with a React and Vite frontend, an Express API, and MongoDB for accounts and watchlists.

Live demo (Render): https://boxdome-app.onrender.com

## Features

- User signup & login (JWT)
- Profile picture upload
- Wishlist and Watch Later lists per user
- TMDB movie discovery, trailers, and a 3D featured-film carousel

## Quick start

Prerequisites:

- Node.js 22.12+
- A MongoDB connection (Atlas or self-hosted)

1. Install dependencies

```bash
npm install
```

2. Create a `.env` file at the project root with the following variables (example):

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
VITE_TMDB_API_KEY=your_tmdb_api_key
# Optional: mail provider settings if you use contact/email features
# MAILGUN_API_KEY=
# MAILGUN_DOMAIN=
# EMAIL_FROM=
```

3. Run locally

Development (auto-restart):

```bash
npm run dev
# In another terminal
npm run dev:client
```

Production:

```bash
npm start
```

4. Open the app

- Vite development frontend: http://localhost:5173/
- Production build served by Express: http://localhost:5000/

## Uploads

New profile images are stored on the user record in MongoDB. Upload a JPEG, PNG, or WebP image up to 1 MB. Existing `/uploads` links can still be served while their original files exist.

## Deployment

This project is deployed to Render at:

https://boxdome-app.onrender.com

If you deploy to Render (or similar), be sure to set the environment variables listed above in the service settings.

## Notes

- The backend uses `server.js` as the entry point. The `package.json` scripts included are:
  - `start`: build the React frontend and start Express
  - `build`: build the frontend into `dist/`
  - `dev:client`: start Vite with same-origin API and uploads proxies
  - `dev`: `nodemon server.js`
- If you change dependencies, run `npm install` and commit the updated `package-lock.json`.

## License

ISC


## Account readiness

Express serves the frontend and API on the same origin. Local development defaults to port `5000`. On Render, the process listens on the platform-provided `PORT` and binds to `0.0.0.0`.

Set `MONGODB_URI` and `JWT_SECRET` in the service environment. If MongoDB Atlas is used, the database user must have access to the app database and Atlas must allow traffic from the hosting service. Keep those values out of Git. Check `GET /api/health` for database connectivity and session configuration.
