# EkoSafe for Android

A small Capacitor app that opens your EkoSafe server full screen, with the EkoSafe icon, a night-sky splash
and an offline page that still lets you call 108 or 112. The app itself is the same web app, so every feature
and every update on the server shows up in the phone app at once.

You can also skip the APK: open EkoSafe in Chrome on Android and tap **Install** (or the ⋮ menu → *Add to Home
screen*). On iPhone use Safari → Share → *Add to Home Screen*. Both need the server on **https**.

## Download the app

The latest app for the live site is always at
**https://github.com/abishekss2007/Eko_Safe/releases/latest/download/ekosafe.apk**. Open that link on the phone and
allow "Install unknown apps" once. Every change to `mobile/` on `main` rebuilds and republishes it.

## Get an APK for another server, without Android Studio

1. On GitHub open **Actions → Android app → Run workflow**.
2. Keep the default address, `https://ekosafe.vercel.app` (the live site), or enter another EkoSafe server such
   as your laptop on the same Wi-Fi (`http://192.168.1.20:8080`).
3. When the run finishes, download **ekosafe-debug-apk** from the run page, copy `app-debug.apk` to the phone
   and open it (allow "Install unknown apps" once).

## Build it yourself

Needs Node 22, JDK 21 and the Android SDK (Android Studio installs both).

```bash
cd mobile
npm ci
npm run server -- https://ekosafe.vercel.app # or your own server
npm run android                              # creates android/ (not committed)
pip install pillow && python scripts/brand_android.py
npm run apk                                  # android/app/build/outputs/apk/debug/app-debug.apk
```

## Using your laptop as the server

* Find the laptop's Wi-Fi address (`ipconfig` on Windows, the IPv4 address) and use `http://<that address>:8080`.
* Plain `http` is fine for trying it, but log-in cookies are https-only by default. Start the container with
  `-e COOKIE_SECURE=false` so you can log in over plain http on your own network. Phones also block location
  and notifications on plain http pages; an https address fixes both.
* Allow port 8080 through Windows Firewall for private networks if the phone cannot connect.

iOS and Play Store builds are not set up; the same Capacitor project can produce them later (`npx cap add ios`
needs a Mac with Xcode).
