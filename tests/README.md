# Tests

`simulated-page.js` loads the extension into a simulated Booking.com results page (built from the page structure observed in December 2026) and prints what StayLens records.

```
npm install jsdom
node tests/simulated-page.js
```

Expected: Featured and Preferred Partner on the first listing, a crossed-out price and Preferred Partner on the second, Preferred Plus on the third, and nothing on the fourth.
