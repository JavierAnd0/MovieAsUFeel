import test from "node:test";
import assert from "node:assert/strict";
import { parseRSS } from "./parser.ts";

const item = (fields) => `<item>${Object.entries(fields).map(([k, v]) => `<${k}>${v}</${k}>`).join("")}</item>`;
const feed = (...items) => `<rss><channel>${items.join("")}</channel></rss>`;

test("numeric titles stay text", () => {
  const films = parseRSS(feed(
    item({ title: "1917, 2019", "letterboxd:watchedDate": "2026-01-02", "letterboxd:filmTitle": "1917", "letterboxd:filmYear": "2019" }),
    item({ title: "300, 2006", "letterboxd:watchedDate": "2026-01-01", "letterboxd:filmTitle": "300", "letterboxd:filmYear": "2006" }),
  ));
  assert.deepEqual(films.map((f) => [f.title, f.year]), [["1917", 2019], ["300", 2006]]);
});

test("a normal entry keeps its numbers and its like", () => {
  const [film, plain] = parseRSS(feed(
    item({
      title: "Inception, 2010 - ★★★★½",
      link: "https://letterboxd.com/u/film/inception/",
      "letterboxd:watchedDate": "2026-01-02",
      "letterboxd:filmTitle": "Inception",
      "letterboxd:filmYear": "2010",
      "letterboxd:memberRating": "4.5",
      "letterboxd:memberLike": "Yes",
      "tmdb:movieId": "27205",
    }),
    item({ title: "Tár, 2022", "letterboxd:watchedDate": "2026-01-01", "letterboxd:memberLike": "No" }),
  ));
  assert.deepEqual(film, {
    title: "Inception", year: 2010, letterboxdUrl: "https://letterboxd.com/u/film/inception/",
    rating: 4.5, liked: true, watchedDate: "2026-01-02", tmdbId: 27205,
  });
  assert.deepEqual([plain.title, plain.year, plain.rating, plain.liked, plain.tmdbId], ["Tár", 2022, undefined, false, undefined]);
});
