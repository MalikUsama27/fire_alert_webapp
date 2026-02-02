# Fire Alert Web App (React + Vite)

Shows realtime fire alerts by polling your API endpoint and displaying the latest Cloudinary snapshot.

## Run locally
```bash
npm install
npm run dev
```

Open the URL shown in terminal (usually http://localhost:5173)

## API it expects
It polls:
`https://fire-event-server-mongo.vercel.app/api/fire-events?limit=20`

Response:
```json
{ "ok": true, "events": [ { "_id": "...", "timestamp": "...", "score": "6/10", "best": {...}, "snapshot_filename": "https://res.cloudinary.com/..." } ] }
```

## Change API URL
You can edit it inside the UI (top input).
