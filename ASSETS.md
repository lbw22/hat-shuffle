# 🎨 Real Art Drop-In Guide

The game ships with auto-generated, team-colored **placeholder** caps and
stadium gradients. To use real art, just drop files into the folders below with
the **exact filenames** in the table. No code changes — the game detects each
file and swaps it in automatically (and keeps the placeholder if a file is
missing).

## Folders & file specs

| Asset | Folder | Filename | Format | Recommended specs |
|-------|--------|----------|--------|-------------------|
| Caps | `assets/hats/` | `<id>.png` | **PNG, transparent bg** | ~512×512, cap centered, consistent angle (top/3-4 view) across all teams |
| Stadiums | `assets/stadiums/` | `<id>.jpg` | JPG | landscape ~1920×1080, <300 KB (compress at squoosh.app or tinypng.com). Will be darkened behind the caps. |

> Keep every cap the **same angle & scale** — that's what makes the shuffle read
> cleanly. Mismatched angles look jarring while they move.

## Exact filenames for all 30 teams

| ID | Team | Cap file | Stadium file | Stadium |
|----|------|----------|--------------|---------|
| ari | Arizona Diamondbacks | `assets/hats/ari.png` | `assets/stadiums/ari.jpg` | Chase Field |
| atl | Atlanta Braves | `assets/hats/atl.png` | `assets/stadiums/atl.jpg` | Truist Park |
| bal | Baltimore Orioles | `assets/hats/bal.png` | `assets/stadiums/bal.jpg` | Oriole Park |
| bos | Boston Red Sox | `assets/hats/bos.png` | `assets/stadiums/bos.jpg` | Fenway Park |
| chc | Chicago Cubs | `assets/hats/chc.png` | `assets/stadiums/chc.jpg` | Wrigley Field |
| cws | Chicago White Sox | `assets/hats/cws.png` | `assets/stadiums/cws.jpg` | Guaranteed Rate Field |
| cin | Cincinnati Reds | `assets/hats/cin.png` | `assets/stadiums/cin.jpg` | Great American Ball Park |
| cle | Cleveland Guardians | `assets/hats/cle.png` | `assets/stadiums/cle.jpg` | Progressive Field |
| col | Colorado Rockies | `assets/hats/col.png` | `assets/stadiums/col.jpg` | Coors Field |
| det | Detroit Tigers | `assets/hats/det.png` | `assets/stadiums/det.jpg` | Comerica Park |
| hou | Houston Astros | `assets/hats/hou.png` | `assets/stadiums/hou.jpg` | Minute Maid Park |
| kc | Kansas City Royals | `assets/hats/kc.png` | `assets/stadiums/kc.jpg` | Kauffman Stadium |
| laa | Los Angeles Angels | `assets/hats/laa.png` | `assets/stadiums/laa.jpg` | Angel Stadium |
| lad | Los Angeles Dodgers | `assets/hats/lad.png` | `assets/stadiums/lad.jpg` | Dodger Stadium |
| mia | Miami Marlins | `assets/hats/mia.png` | `assets/stadiums/mia.jpg` | loanDepot park |
| mil | Milwaukee Brewers | `assets/hats/mil.png` | `assets/stadiums/mil.jpg` | American Family Field |
| min | Minnesota Twins | `assets/hats/min.png` | `assets/stadiums/min.jpg` | Target Field |
| nym | New York Mets | `assets/hats/nym.png` | `assets/stadiums/nym.jpg` | Citi Field |
| nyy | New York Yankees | `assets/hats/nyy.png` | `assets/stadiums/nyy.jpg` | Yankee Stadium |
| oak | Oakland Athletics | `assets/hats/oak.png` | `assets/stadiums/oak.jpg` | Oakland Coliseum |
| phi | Philadelphia Phillies | `assets/hats/phi.png` | `assets/stadiums/phi.jpg` | Citizens Bank Park |
| pit | Pittsburgh Pirates | `assets/hats/pit.png` | `assets/stadiums/pit.jpg` | PNC Park |
| sd | San Diego Padres | `assets/hats/sd.png` | `assets/stadiums/sd.jpg` | Petco Park |
| sf | San Francisco Giants | `assets/hats/sf.png` | `assets/stadiums/sf.jpg` | Oracle Park |
| sea | Seattle Mariners | `assets/hats/sea.png` | `assets/stadiums/sea.jpg` | T-Mobile Park |
| stl | St. Louis Cardinals | `assets/hats/stl.png` | `assets/stadiums/stl.jpg` | Busch Stadium |
| tb | Tampa Bay Rays | `assets/hats/tb.png` | `assets/stadiums/tb.jpg` | Tropicana Field |
| tex | Texas Rangers | `assets/hats/tex.png` | `assets/stadiums/tex.jpg` | Globe Life Field |
| tor | Toronto Blue Jays | `assets/hats/tor.png` | `assets/stadiums/tor.jpg` | Rogers Centre |
| wsh | Washington Nationals | `assets/hats/wsh.png` | `assets/stadiums/wsh.jpg` | Nationals Park |

## Where to source

**Caps (transparent PNGs):**
- Official team shops / MLBshop product images (cap product photos are clean, consistent angle)
- A licensed/owned vector cap set you can recolor per team
- For a consistent look, consider one cap silhouette tinted per team's colors

**Stadium photos (landscape JPGs):**
- **Wikimedia Commons** — search each ballpark; many are Creative Commons (check the license on each file; CC-BY needs attribution)
- Team media/press pages
- Aim for a wide, recognizable view from the stands/outfield

**Tip:** start with just your 2–3 favorite teams to see real art in the game,
then fill in the rest over time. Missing files simply keep their placeholders.

## ⚠️ Legal note
MLB caps, logos, and stadium imagery are trademarked/copyrighted. Fine for a
personal/portfolio build; if you make it broadly public or monetize it, use
generic/original art or properly licensed assets. The drop-in system makes that
swap painless later.
