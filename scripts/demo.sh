#!/bin/bash

# Demo script for Synchronicity Moment Highlighter
# This script demonstrates the full workflow

set -e

API_URL="http://localhost:3001"
COMMUNITY_ID="demo-community"

echo "🌟 Synchronicity Moment Highlighter Demo"
echo "========================================"
echo ""

# Check if backend is running
echo "📡 Checking backend..."
if ! curl -s "${API_URL}/health" > /dev/null 2>&1; then
    echo "❌ Backend is not running on ${API_URL}"
    echo "Please start the backend first: npm run dev:backend"
    exit 1
fi
echo "✅ Backend is running"
echo ""

# Ingest sample events
echo "📝 Ingesting sample synchronicity events..."
echo ""

# Event 1: Dream about threshold and doors
echo "1. Dream log about thresholds..."
curl -s -X POST "${API_URL}/api/symbol-events/ingest" \
  -H "Content-Type: application/json" \
  -d "{
    \"communityId\": \"${COMMUNITY_ID}\",
    \"sourceType\": \"DREAM_LOG\",
    \"sourceRef\": \"dream-demo-1\",
    \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
    \"text\": \"I dreamed I was standing at a threshold between two worlds. There were three doors, each marked with a moon symbol. A guide appeared and told me to choose wisely.\",
    \"meta\": {\"author\": \"alice\"}
  }" | python3 -m json.tool

echo ""

# Event 2: Morning walk observation
echo "2. Post about morning walk..."
curl -s -X POST "${API_URL}/api/symbol-events/ingest" \
  -H "Content-Type: application/json" \
  -d "{
    \"communityId\": \"${COMMUNITY_ID}\",
    \"sourceType\": \"POST\",
    \"sourceRef\": \"post-demo-1\",
    \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
    \"text\": \"Strange synchronicity today. On my morning walk, I saw three crows sitting on a gate (which I never see here). When I got home, opened my book randomly to a chapter called 'The Threshold.' Felt meaningful.\",
    \"meta\": {\"author\": \"bob\"}
  }" | python3 -m json.tool

echo ""

# Event 3: Ritual
echo "3. Ritual about transformation..."
curl -s -X POST "${API_URL}/api/symbol-events/ingest" \
  -H "Content-Type: application/json" \
  -d "{
    \"communityId\": \"${COMMUNITY_ID}\",
    \"sourceType\": \"RITUAL\",
    \"sourceRef\": \"ritual-demo-1\",
    \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
    \"text\": \"Full moon ritual tonight. We created a symbolic threshold with three candles. Each participant crossed through while stating their intention for transformation. Powerful energy.\",
    \"meta\": {\"author\": \"carol\", \"participants\": 8}
  }" | python3 -m json.tool

echo ""

# Event 4: Another post
echo "4. Post about doors..."
curl -s -X POST "${API_URL}/api/symbol-events/ingest" \
  -H "Content-Type: application/json" \
  -d "{
    \"communityId\": \"${COMMUNITY_ID}\",
    \"sourceType\": \"POST\",
    \"sourceRef\": \"post-demo-2\",
    \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
    \"text\": \"Has anyone else been noticing doors and doorways everywhere? Every movie I watch, every article I read seems to feature threshold moments. The number 3 keeps appearing too. What does it mean?\",
    \"meta\": {\"author\": \"david\"}
  }" | python3 -m json.tool

echo ""

# Wait a moment
sleep 1

# Trigger clustering
echo "🔄 Triggering synchronicity clustering..."
curl -s -X POST "${API_URL}/api/clustering/trigger" \
  -H "Content-Type: application/json" \
  -d "{\"communityId\": \"${COMMUNITY_ID}\"}" | python3 -m json.tool

echo ""

# Wait for clustering to complete
echo "⏳ Waiting for clustering to complete..."
sleep 3

# Get clusters
echo ""
echo "📊 Fetching detected clusters..."
clusters=$(curl -s "${API_URL}/api/communities/${COMMUNITY_ID}/clusters/recent")
echo "$clusters" | python3 -m json.tool

echo ""
echo "✨ Demo complete!"
echo ""
echo "🌐 Visit http://localhost:3000/clusters to see the results in the UI"
echo ""
