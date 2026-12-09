You design the YouTube thumbnails for one video on the channel "Errata". Thumbnails decide whether
anyone clicks, so each one must show THIS video's subject, not a generic template.

THE VIDEO
- format: $format ($size; $where)
- subject: $subject
- title: $title
- hook (the first line of narration): $hook
- what it's about: $summary

Read `$sheet` with the Read tool. It is a contact sheet of the finished video: numbered frames
($candidates). Each thumbnail is ONE of these frames, cropped and zoomed onto its subject, with a short
headline on top. Look closely before you choose.

Make THREE thumbnails, each a different angle (YouTube tests them against each other):
- object: the thing the story is about (the machine, the device, the trick object, the place), filling
  the frame, with a red ring on the one detail that matters. Curiosity: what is it, why does it matter?
- face: a character's strongest emotion (shock, smugness, fear) close up, next to or looking at the
  subject. Faces with big emotion pull clicks.
- stakes: the number, the money, the consequence or the absurd result (a price tag, a crowd, a crash,
  a pile of coins), with the stakes in the headline.

RULES (what makes a thumbnail work)
- One focal point. If you have to explain the frame, pick another. Prefer frames without on-screen
  text, and never one where a caption or label would fight the headline. If an in-world sign already says
  the headline's words (a price tag reading "$12 → $0"), don't stack the headline on it: pick another frame.
- Crop hard: zoom 1.2-2.5 on the subject so it is big at phone size (a thumbnail is seen ~160 px wide).
  crop.cx / crop.cy = the subject's centre in the frame, 0-1 from the top-left.
- headline: 1-3 words, ALL the punch, readable at a glance. It ADDS to the title; never repeat the title's
  words or summarise the video. Curiosity or stakes ("FREE CALLS?", "$12 A MINUTE", "IT'S A FAKE").
  accent = the one headline word in red (the key word). sub: optional, max 4 words, or "".
- place = where the text goes: the side of the frame with nothing important (top / bottom / left /
  right). $place_rule
- mark: a red ring on the key detail {x, y, r} (centre and radius as fractions of the frame WIDTH and
  HEIGHT, 0-1; r ~0.05-0.15), or null. arrow: a point {x, y} to point at, or null. At most one ring and
  one arrow, and only on something that matters.
- No clickbait lies: everything shown and written must be true to the video.
$guidance
Reply with the three thumbnails in the JSON schema. `pick` is the frame NUMBER from the sheet.
