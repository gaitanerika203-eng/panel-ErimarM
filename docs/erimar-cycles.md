# ERIMAR Cycles on a self-hosted ServerOS machine

This guide connects the Cycles render API to this panel's existing machine and service-template system. It does not provision a cloud VM or buy hosting.

## 1. Own the VPS

Create a Linux VPS with your chosen hosting provider. ServerOS self-hosting starts at 2 CPUs, 4 GB RAM and 20 GB disk. The Cycles source build needs more room: use at least 4 vCPUs, 16 GB RAM and 40 GB free disk for the combined panel and CPU renderer. Larger scenes need more. The first Cycles build downloads its platform libraries and compiles C++; build time depends on the machine.

The panel repository does not create provider VPS instances. It installs onto a Linux server you already provisioned and manages machines that connect to it.

## 2. Install this panel on the VPS

Build the AGPL-3.0 community panel from this repository, then run the self-hosted installer:

    git clone https://github.com/gaitanerika203-eng/panel-ErimarM.git
    cd panel-ErimarM
    docker build -f docker/self-hosted/Dockerfile -t erimar/panel:cycles .
    sudo bash docker/self-hosted/install.sh --domain=panel.example.com --email=you@example.com --image=erimar/panel --version=cycles

Point the panel's DNS A record at the VPS and allow the ports required by the install guide: 80, 443 and 8443. Use the official self-hosting guide for tunnel, backups, upgrades and certificate setup.

## 3. Connect the Linux machine

In ServerOS, open **Machines → Connect machine** and run the installation command on the Linux host you want to render on. Confirm that the machine is online before deploying services. A browser-only account is not a registered machine and does not grant access to a user's PC.

## 4. Deploy ERIMAR Cycles

Open that machine's service templates and choose **ERIMAR Cycles**. The template:

- builds the Cycles API from a pinned commit in gaitanerika203-eng/cycles-Erimar;
- generates a private 64-character bearer token;
- keeps render jobs and outputs in a persistent Docker volume;
- binds the host port to loopback and the detected Docker bridge only;
- limits the renderer to four CPUs and 10 GB container memory in this CPU-only preset.

Copy the generated API token into the trusted REA connection. Do not commit it or put it in a public repository. Keep direct access private; use an authenticated HTTPS reverse proxy or private tunnel when REA is outside the machine's Docker network.

## 5. API surface and supported files

- GET /healthz: unauthenticated process/renderer health.
- GET /v1/capabilities: bearer-authenticated capabilities.
- POST /v1/jobs: bearer-authenticated multipart submission. Accepts one Cycles XML scene or a ZIP with exactly one XML scene and relative assets.
- GET /v1/jobs/{job_id}: bearer-authenticated job status.
- GET /v1/jobs/{job_id}/result: bearer-authenticated PNG output.

This initial adapter does not accept Blender .blend files. Cycles source contains volume shader and OpenVDB/NanoVDB code, but full fog, smoke and VDB ingestion through this XML API is not verified yet. The capabilities endpoint reports that limitation rather than claiming support.

## 6. Licenses

The Cycles renderer source and this adapter directory are Apache-2.0. The ServerOS panel in this repository remains AGPL-3.0. The service template calls the separate Cycles build; it does not relicense the panel or copy Cycles source into the panel repository.

## CI and release discipline

This change reuses the panel's existing CI workflow; it adds no new GitHub Actions workflow. Open a human-owned pull request after reviewing the branch. The existing panel CI must pass before merging. The Docker build, deployment on a real VPS, and a real render are separate acceptance checks; the template test alone does not prove those runtime stages.
