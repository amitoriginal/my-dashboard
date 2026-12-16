# Why it is built this way

What was decided in December 2026, why, and what was turned down. Open a decision again when its reason no longer
holds.

## No other app gets the data

Apple's own Shortcuts app saves the files, iCloud Drive carries them, and this page reads them. iOS gives a
permission to an app and not to the script inside it. An app that runs your scripts would therefore hold the access
to your health data and photos, and that defeats the purpose of building your own.

The price is a few taps. Safari never lets a page keep access to a folder, so the folder is picked again for every
refresh ([iphone.md](iphone.md)).

Turned down:

- **Scripting and Scriptable**, free apps that run your own code. Fewer taps, but the app holds the permissions.
- **A native app.** It stops working after 7 days with a free account, or needs the paid program
  ([Apple](https://developer.apple.com/support/compare-memberships/)). The usual way to install one from Windows also
  removes access to Health ([AltStore](https://github.com/altstoreio/AltStore/pull/1762)).
- **A computer at home as a server.** It would have to stay awake.

## It shows what Apple's Health app doesn't

Step charts alone are no reason to open another app. The app therefore opens on the day replay, the map comes second,
and the step charts sit under Trends. Before adding a chart, check whether Health already has it.

## React, ECharts, MapLibre and Dexie

- **React** instead of Angular. The charts and maps would look the same, but React has more examples for both, and its
  offline tool is still being developed. Angular's only gets security fixes
  ([Angular](https://angular.dev/ecosystem/service-workers)).
- **ECharts** for charts, **MapLibre** for maps, and **Dexie** to store data in the browser's own database. None of
  them needs an account or a server.

## The street map is online, and off until someone wants it

It uses [OpenFreeMap](https://openfreemap.org) with the colorful Liberty style, tilted into 3D close up.

- **Online,** because offline maps are downloaded per region. Someone who changes cities often would have to download
  each one first.
- **OpenFreeMap,** because it needs no key or account, so requests aren't tied to a person. It stores no IP addresses
  by default ([privacy policy](https://openfreemap.org/privacy/)). It is run on donations and could disappear. The app
  then falls back to its own country outlines.
- **Off at first,** because the service sees which areas are viewed, in squares of about 2 km, with the time, the
  browser type and this app's web address. The app says so before it asks for the first street.

Turned down: MapTiler, Protomaps' own service and Mapbox, which all need an account or a key.

Borders come from OpenStreetMap and can look different from a country's official maps.

## The security rule covers everything, including the map

The published page carries a rule that blocks every outside address except the street map. The map library loads tiles
in a background worker that this rule doesn't reach, so tiles are fetched by the page instead. This was tested with a
map service that pointed to another server: before the change the requests arrived there, and after it none did.

## Names of places come from the person

City names arrive with the shortcut. A single place such as home has no name until the person gives it one. An online
address lookup would send exact positions to a server.

## Overlapping saves repair gaps

Each shortcut saves the last seven days and not only today, because an iPhone regularly skips a run. The rules for
files that disagree are in [files.md](files.md).

## A few fixed questions instead of every possible pattern

Trends asks a short list of questions, such as weekends against weekdays. Checking everything against everything would
mostly find coincidences. A comparison needs at least 10 days of each kind. The likely range comes from redrawing whole
weeks, because neighboring days resemble each other.

## Published with GitHub Pages

The code is public and the data isn't part of it. Pages is free for public code and has the HTTPS that offline use
needs.

Everything under one `github.io` account shares a single storage area in the browser. Another page published by the
same account could read what this app stored. Publish nothing there that you don't trust, or give the app its own
domain.
