ARG BASE=argus-v2:v2.2.6.9.5
FROM ${BASE}
COPY src/ /app/cs/src/
COPY public/index.html public/style.css /app/cs/public/
COPY server.ts dedicated.ts standings.ts lobby.ts verify.ts THIRD-PARTY.txt /app/cs/
COPY cs.html /app/backend/app/game_hub_assets/cs.html
RUN grep -q 'public/game.dat' /app/backend/app/cs.py && sed -i 's|public/game.dat|src/assets.ts|g' /app/backend/app/cs.py
RUN cd /app/cs && bun verify.ts
