# Cloud Vitrine

Interactive lessons that show how AWS services work. Each one has a narrated film of about three minutes, animations you
can control, and a quiz in the style of the AWS Certified Cloud Practitioner exam (CLF-C02).

**Live site: https://clf-c02-lessons.vercel.app**

| Lesson        | What you can try                                                                                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EC2 explained | Overload an online shop, break its servers and cut the power in one zone. Take an instance name apart, compare prices, make an image, and choose a scaling policy for a busy day.                       |
| VPC explained | Follow a packet and see which check stops it. Cut a network into subnets, change routes and firewall rules, read flow logs, and join networks with peering, a transit gateway, a VPN or Direct Connect. |

The facts were checked against AWS's own documentation on 24 December 2026. Each lesson has a table of details to get right,
with a link to the AWS page behind each one.

## Run it on your computer

The website is plain HTML, CSS and JavaScript, with no build step. You need [Node.js](https://nodejs.org) 22.12 or later to
serve it and test it.

```
npm install
npm start
```

Then open http://127.0.0.1:8080.

## What is in the repository

| Folder   | Content                                                                      |
| -------- | ---------------------------------------------------------------------------- |
| `site/`  | The website: a home page, and one folder for each lesson                     |
| `films/` | The scripts that make the two films, from the written text to the MP4 file   |
| `tests/` | Browser tests that use every control of both lessons like a reader would     |
| `tools/` | A small web server and a headless browser, shared by the films and the tests |

## Test it

`npm test` runs everything in Chrome or Edge, on computer and phone screens: every control, the quiz answers, the films,
the contrast of each text, and the layout at 19 widths. To run only a part, name it:

```
npm test vpc quiz
```

## Change a film

The words are in `films/ec2/script.mjs` and `films/vpc/script.mjs`, and the drawings are in `film.js` next to them.

```
npm run film ec2
```

This reads the text aloud with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), checks the recording with
[Whisper](https://huggingface.co/openai/whisper-base.en), draws the 30 frames of each second on a canvas, and writes
`site/ec2/film.mp4`. The first run downloads the two speech models.

## Credits

- Based on two French revision sheets by [LeCloudFacile](https://lecloudfacile.com). The VPC lesson links to some of its videos.
- Built with [Claude Code](https://claude.com/claude-code).
- Fonts: Red Hat Display, Red Hat Text and Red Hat Mono, from Google Fonts.

This is independent study material. It is not made or endorsed by Amazon Web Services.
