# Provider.lk deployment

The hosting account checks GitHub's `main` branch every five minutes.
Allow additional time for the build and health checks. The server keeps the
current release while building the next one.

## Shared hosting worker limits

These settings live outside the Git checkout. Preserve them when rebuilding
the hosting account.

In `~/camping-lodge-rental/start-release.cjs`, before loading Next.js, set

```js
process.env.TOKIO_WORKER_THREADS = "2";
process.env.RAYON_NUM_THREADS = "1";
```

In `~/camping-deploy/build-release.sh`, before the dependency install and build, set

```sh
export TOKIO_WORKER_THREADS=1 RAYON_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 NEXT_TELEMETRY_DISABLED=1
```

Without the runtime limit, 192 Tokio workers were observed on the shared host.
This can leave too little capacity to start Node during a build (`spawn EAGAIN`).
Next.js's build CPU setting alone does not limit the running server's threads.

## Analytics IDs

`NEXT_PUBLIC_GA_MEASUREMENT_ID` (Google Analytics) and `NEXT_PUBLIC_CLARITY_PROJECT_ID`
(Microsoft Clarity) are built into the pages. Set them where the build reads the other
`NEXT_PUBLIC_` settings, then let the next release build. While they are unset, both tools
stay off. See the README for the setup in each tool.

## Check a push

Compare the release directory name with the GitHub commit. Check the build
log and the scheduler log separately if the release has not switched.

```sh
cd ~/camping-deploy
readlink current
tail -15 last-build.log
tail -10 cron.log
ps -u "$USER" -o pid,nlwp,comm
```

Check the homepage and rental catalogue on https://www.campinglodgelk.com/
after the release changes. Keep build credentials outside the repository.
