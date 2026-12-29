# On-demand Cloud Run Job transcoder for Nachee Events (P07-T05, B-07, B-08)
# Never runs as an always-on service; executes FFprobe inspection + conditional stream-copy or 720p HLS transcode.
FROM node:22.17.0-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
  && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /bin/bash transcoder \
  && mkdir -p /app /tmp/nachee-work \
  && chown -R transcoder:transcoder /app /tmp/nachee-work

WORKDIR /app
COPY --chown=transcoder:transcoder entrypoint.mjs /app/entrypoint.mjs

USER transcoder
ENV NODE_ENV=production \
    TMPDIR=/tmp/nachee-work

ENTRYPOINT ["node", "/app/entrypoint.mjs"]
