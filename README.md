# StayLens

**StayLens is a Firefox extension that records the pressure cues and paid-placement labels shown to travelers in hotel search results, so that what a booking platform displays can be documented, compared and checked.**

It was built during doctoral research on algorithmic ranking and consumer autonomy in the Albanian accommodation market. A three-wave manual audit of Booking.com showed how slow and error-prone it is to record these signals by hand. StayLens records the same signals automatically from pages the researcher opens.

Status: research prototype (v0.6, December 2026). Tested on Booking.com.

## What it records

For every result card on a search page, StayLens notes the listing name, its position in the list and a link to the property page. It then records which of the following cues the card shows:

| Category | What it detects | Examples |
| --- | --- | --- |
| Scarcity | Claims that few units remain | "We have 1 left at this price" |
| Urgency | Time-limited offers | "Early 2027 Deal", "Limited-time Deal" |
| Social pressure | Claims about other people's activity | "12 people are looking" |
| Paid / commission | Labels the platform itself links to higher commission | "Featured", Preferred Partner, Preferred Plus |
| Crossed-out price | A former price shown struck through next to the current one | ~~€ 150~~ € 128 |

Commission labels are read from the explanation text the platform attaches to each badge (for example, "It'll pay us a higher commission if you make a booking"), so they are recorded even when the explanation is only visible on mouse-over.

Each export also stores the search itself: destination, check-in and check-out dates, number of nights, adults, children, rooms, currency, language, the platform's sort order, and whether the window was private.

Detection works in English and Albanian.

## How it works

- It reads **only the pages you open yourself**. It does not search, click, scroll or navigate on its own, and it sends no requests to the platform.
- Everything is stored in the browser on your own computer. Nothing is uploaded anywhere.
- A small panel on the page shows the count for each category. The **Export log (JSON)** button saves the records to your Downloads folder.
- A listing that the site redraws while you scroll is counted once.

## Install (temporary, for testing)

1. Download this repository (green **Code** button → **Download ZIP**) and unzip it.
2. In Firefox, open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and select `extension/manifest.json`.
4. To use it in a private window: open `about:addons`, click StayLens, and set **Run in Private Windows** to **Allow**.
5. Search for accommodation on Booking.com and scroll through the results. Use **Export log (JSON)** on the panel to save.

A temporary add-on is removed when Firefox restarts; load it again the same way.

## First observations

On 10 December 2026 a single control search was run for three Albanian coastal destinations (stay 8–11 January 2027, 3 nights, 2 adults, EUR, English, sort order "Our top picks", no account, regular (non-private) Firefox window). Among the first 50 results:

| | Durrës | Vlorë | Velipojë |
| --- | --- | --- | --- |
| Preferred Partner or Preferred Plus | 36 (72%) | 38 (76%) | 6 (12%) |
| "Featured" (position) | 6, 22 | 5 | none |
| "We have N left at this price" | 29 (58%) | 37 (74%) | 16 (32%) |

The "Featured" label's explanation, visible only on mouse-over, states that the property "may be ranked higher in your search results" and that the platform earns a higher commission if it is booked.

These figures come from one search on one day. They describe what was displayed; they do not show why the platform ranks listings as it does, and they cannot be generalised to other dates, users or devices.

## Limitations

- Detection is text-based. A cue shown only as an image with no accompanying text is missed.
- Platforms change their page structure often. Check a few listings by eye against each export.
- Rankings differ by stay length: on Booking.com, searches of about a week switch to a different sort order ("Top picks for long stays").
- Searches are seen from the researcher's location. Users in other countries, logged-in users and mobile users may see different pages.
- Tested on Booking.com only; other supported sites are untested.

## Use in research

StayLens records pages that the researcher opens and reads in the ordinary way. It is not a crawler and must not be combined with automated browsing, which platform terms of service prohibit. Keep a decision log of search parameters, and treat new data collected with StayLens as a separate protocol from earlier manual audits.

## Development

StayLens was designed and field-tested by the author. Its code was written with the help of an AI assistant and checked against live search results and a test suite of simulated result pages.

## Licence

Mozilla Public License 2.0.
