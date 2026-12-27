<?php

// SPDX-License-Identifier: AGPL-3.0-only

return [
    'name' => 'ERIMAR Cycles',
    'category' => 'Infrastructure',
    'description' => 'A private, authenticated Cycles path-tracing render API.',
    'icon' => 'box',
    'kind' => 'compose',
    'port' => 8781,
    'web' => true,
    'port_editable' => false,
    'health' => '/healthz',
    'health_retries' => 12,
    'notes' => 'The API token is generated for this installation and shown once after deployment. Store it in the ERIMAR/REA connection. Keep this service private or behind HTTPS. Apps on this machine connect to http://{bridge}:8781 with Authorization: Bearer. The first build compiles Cycles on this machine and can take time.',
    'setup_warnings' => [
        'The first build compiles Cycles from source. Use a Linux machine with at least 16 GB RAM and 40 GB free disk; larger scenes need more.',
        'This image is CPU-only. It does not configure CUDA, OptiX or a GPU runtime.',
        'This first API accepts Cycles XML scenes and ZIP packages, not Blender .blend files. Fog, smoke and VDB ingestion through XML are not yet verified.',
    ],
    'env' => [
        [
            'key' => 'ERIMAR_CYCLES_API_TOKEN',
            'label' => 'Private API token',
            'default' => '{random:64}',
            'secret' => true,
            'required' => true,
            'hint' => 'Generated automatically. Copy the generated value into the trusted ERIMAR/REA connector.',
        ],
        ['key' => 'ERIMAR_CYCLES_DEVICE', 'label' => 'Render device', 'default' => 'CPU', 'hint' => 'This service image is built for CPU rendering.'],
        ['key' => 'ERIMAR_CYCLES_JOB_TIMEOUT_SECONDS', 'label' => 'Maximum render time (seconds)', 'default' => '3600'],
        ['key' => 'ERIMAR_CYCLES_MAX_UPLOAD_BYTES', 'label' => 'Maximum upload size (bytes)', 'default' => '26214400'],
        ['key' => 'ERIMAR_CYCLES_MAX_UNPACKED_BYTES', 'label' => 'Maximum unpacked scene package (bytes)', 'default' => '262144000'],
        ['key' => 'ERIMAR_CYCLES_MAX_QUEUE', 'label' => 'Maximum queued/running jobs', 'default' => '12'],
        ['key' => 'ERIMAR_CYCLES_MAX_SAMPLES', 'label' => 'Maximum samples per pixel', 'default' => '512'],
        ['key' => 'ERIMAR_CYCLES_MAX_WIDTH', 'label' => 'Maximum image width', 'default' => '3840'],
        ['key' => 'ERIMAR_CYCLES_MAX_HEIGHT', 'label' => 'Maximum image height', 'default' => '2160'],
        ['key' => 'ERIMAR_CYCLES_MAX_PIXELS', 'label' => 'Maximum image pixels', 'default' => '8294400'],
        ['key' => 'ERIMAR_CYCLES_MAX_THREADS', 'label' => 'Maximum render threads', 'default' => '4'],
    ],
    'files' => [
        'compose.yaml' => <<<'YAML'
services:
  erimar-cycles:
    build:
      context: https://github.com/gaitanerika203-eng/cycles-Erimar.git#2fb038014f4aa397b3a59625329bf3a0f811b1bf
      dockerfile: adapters/erimar-cycles-api/Dockerfile
      args:
        CYCLES_REF: 7c48cb71e997a022595910549ab6c5a8bb6c0e8d
        CYCLES_BUILD_JOBS: 2
    image: erimar/cycles-api:0.1.0-cpu
    restart: unless-stopped
    init: true
    read_only: true
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    pids_limit: 256
    mem_limit: 10g
    cpus: 4.0
    tmpfs:
      - /tmp:rw,noexec,nosuid,size=256m
    environment:
      ERIMAR_CYCLES_API_TOKEN: ${ERIMAR_CYCLES_API_TOKEN}
      ERIMAR_CYCLES_DATA_DIR: /var/lib/erimar-cycles
      ERIMAR_CYCLES_BIN: /opt/cycles-src/install/cycles
      ERIMAR_CYCLES_DEVICE: ${ERIMAR_CYCLES_DEVICE}
      ERIMAR_CYCLES_JOB_TIMEOUT_SECONDS: ${ERIMAR_CYCLES_JOB_TIMEOUT_SECONDS}
      ERIMAR_CYCLES_MAX_UPLOAD_BYTES: ${ERIMAR_CYCLES_MAX_UPLOAD_BYTES}
      ERIMAR_CYCLES_MAX_UNPACKED_BYTES: ${ERIMAR_CYCLES_MAX_UNPACKED_BYTES}
      ERIMAR_CYCLES_MAX_QUEUE: ${ERIMAR_CYCLES_MAX_QUEUE}
      ERIMAR_CYCLES_MAX_SAMPLES: ${ERIMAR_CYCLES_MAX_SAMPLES}
      ERIMAR_CYCLES_MAX_WIDTH: ${ERIMAR_CYCLES_MAX_WIDTH}
      ERIMAR_CYCLES_MAX_HEIGHT: ${ERIMAR_CYCLES_MAX_HEIGHT}
      ERIMAR_CYCLES_MAX_PIXELS: ${ERIMAR_CYCLES_MAX_PIXELS}
      ERIMAR_CYCLES_MAX_THREADS: ${ERIMAR_CYCLES_MAX_THREADS}
    ports:
      - "127.0.0.1:${PORT}:8781"
      - "${DOCKER_BRIDGE}:${PORT}:8781"
    volumes:
      - erimar-cycles-data:/var/lib/erimar-cycles
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8781/healthz', timeout=3)"]
      interval: 30s
      timeout: 5s
      retries: 6
    stop_grace_period: 40s

volumes:
  erimar-cycles-data:
YAML,
    ],
];
