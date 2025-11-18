# Quick Start Guide

Get the Synchronicity Moment Highlighter running in 5 minutes!

## Option 1: Local Development (Recommended for Development)

### Prerequisites
- Node.js 18+ and npm 9+
- PostgreSQL 16+ (or Docker)

### Steps

1. **Clone and setup**
```bash
git clone <repository-url>
cd synchronicity-moment-highlighter
cp .env.example .env
npm install
```

2. **Start PostgreSQL**

Using Docker:
```bash
docker run -d \
  --name synchronicity-postgres \
  -e POSTGRES_USER=syncuser \
  -e POSTGRES_PASSWORD=syncpass \
  -e POSTGRES_DB=synchronicity \
  -p 5432:5432 \
  postgres:16-alpine
```

Or install PostgreSQL locally and create a database.

3. **Setup database**
```bash
cd backend
npm run db:migrate
npm run db:seed
```

4. **Start the services**

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

5. **Access the app**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Health check: http://localhost:3001/health

6. **Trigger clustering**
```bash
curl -X POST http://localhost:3001/api/clustering/trigger \
  -H "Content-Type: application/json" \
  -d '{"communityId":"community-alpha"}'
```

7. **View results**
Open http://localhost:3000/clusters to see the detected synchronicity clusters!

## Option 2: Docker Compose (Easiest for Quick Demo)

### Prerequisites
- Docker and Docker Compose

### Steps

1. **Clone and setup**
```bash
git clone <repository-url>
cd synchronicity-moment-highlighter
cp .env.example .env
```

2. **Start everything**
```bash
docker-compose up -d
```

Wait ~30 seconds for services to start.

3. **Setup database**
```bash
docker exec -it synchronicity-backend npm run db:migrate
docker exec -it synchronicity-backend npm run db:seed
```

4. **Trigger clustering**
```bash
curl -X POST http://localhost:3001/api/clustering/trigger \
  -H "Content-Type: application/json" \
  -d '{"communityId":"community-alpha"}'
```

5. **Access the app**
Open http://localhost:3000/clusters

## Testing the API

### Ingest a new event
```bash
curl -X POST http://localhost:3001/api/symbol-events/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "community-alpha",
    "sourceType": "POST",
    "sourceRef": "test-post-1",
    "timestamp": "2025-11-18T10:00:00Z",
    "text": "I had a dream about crossing a threshold into a moonlit room with three doors",
    "meta": {"author": "testuser"}
  }'
```

### Get clusters
```bash
curl http://localhost:3001/api/clusters
```

### Get cluster details
```bash
curl http://localhost:3001/api/clusters/{cluster-id}
```

## Using OpenAI for Better Symbol Extraction

1. Get an OpenAI API key from https://platform.openai.com/

2. Update `.env`:
```bash
AI_PROVIDER=openai
AI_PROVIDER_KEY=sk-your-api-key-here
AI_MODEL=gpt-4o-mini
```

3. Restart the backend

## Troubleshooting

### Backend won't start
- Check PostgreSQL is running: `docker ps` or `pg_isadmin`
- Verify DATABASE_URL in `.env`
- Check logs: `docker logs synchronicity-backend`

### No clusters appearing
- Make sure you ran the seed: `npm run db:seed`
- Trigger clustering manually (see step 6 above)
- Check minimum score filter in the UI

### Frontend connection errors
- Verify backend is running on port 3001
- Check NEXT_PUBLIC_API_URL in `.env`
- Check browser console for CORS errors

## Next Steps

- Read the full [README.md](./README.md) for architecture details
- Explore the API endpoints
- Integrate with your community platform
- Customize clustering parameters in `.env`
- Add your own AI provider implementation

Enjoy discovering synchronicity moments! ✨
