#!/usr/bin/env python3
"""Generate the static, crawlable SEO/AEO/GEO pages for ONE MORE.

Run from the project root: python3 scripts/generate-seo-pages.py
The generated files live in public/ and are copied into dist/ by Vite.
"""
from __future__ import annotations

import json
from pathlib import Path

SITE = "https://clicky.importdhruv.in"
OUT = Path("public")
DATE = "2026-12-11"

LEVELS = [
    (1, "Warm Up", 100, 20),
    (2, "Momentum", 200, 30),
    (3, "Rhythm", 300, 40),
    (4, "Pressure", 400, 50),
    (5, "Overdrive", 500, 60),
    (6, "Velocity", 600, 70),
    (7, "Frenzy", 700, 80),
    (8, "Blitz", 800, 90),
    (9, "Gauntlet", 900, 100),
    (10, "The One", 1000, 110),
]

NAV = """
<nav class="seo-nav" aria-label="ONE MORE pages">
  <a class="seo-brand" href="/">ONE MORE</a>
  <div class="seo-nav-links">
    <a href="/how-to-play">How to play</a>
    <a href="/faq">FAQ</a>
    <a href="/journal">Journal</a>
    <a href="/leaderboard">Leaderboard</a>
  </div>
</nav>
"""

FOOTER = """
<footer class="seo-footer">
  <p>ONE MORE — a free minimalist browser clicker game. One button, ten timed levels, 5,500 clicks.</p>
  <p><a href="/">Play the game</a> · <a href="/about">About</a> · <a href="/rules">Rules</a> · <a href="/press">Press kit</a> · <a href="/journal">Journal</a> · <a href="https://github.com/import-dhruv/one-more" rel="noopener">GitHub</a></p>
</footer>
"""


def ld(data: dict) -> str:
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + "</script>"


def webpage(name: str, description: str, path: str) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": name,
        "description": description,
        "url": SITE + path,
        "isPartOf": {"@type": "WebSite", "name": "ONE MORE", "url": SITE + "/"},
        "inLanguage": "en",
    }


def breadcrumb(items: list[tuple[str, str]]) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": name, "item": SITE + path}
            for i, (name, path) in enumerate(items)
        ],
    }


def article_schema(headline: str, description: str, path: str) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": headline,
        "description": description,
        "datePublished": DATE,
        "dateModified": DATE,
        "mainEntityOfPage": {"@type": "WebPage", "@id": SITE + path},
        "author": {"@type": "Organization", "name": "ONE MORE", "url": SITE + "/"},
        "publisher": {"@type": "Organization", "name": "ONE MORE", "url": SITE + "/"},
        "image": SITE + "/og-image.png",
        "inLanguage": "en",
    }


def faq_schema(qas: list[tuple[str, str]]) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {"@type": "Answer", "text": a},
            }
            for q, a in qas
        ],
    }


def levels_table() -> str:
    rows = "".join(
        f"<tr><td>{i}</td><td>{name}</td><td>{goal:,}</td><td>{time}s</td></tr>"
        for i, name, goal, time in LEVELS
    )
    return (
        "<table><thead><tr><th>Level</th><th>Name</th><th>Goal</th><th>Time</th></tr></thead>"
        f"<tbody>{rows}</tbody></table>"
    )


def faq_html(qas: list[tuple[str, str]]) -> str:
    return '<div class="seo-faq">' + "".join(
        f"<h3>{q}</h3><p>{a}</p>" for q, a in qas
    ) + "</div>"


FAQ = [
    (
        "What is ONE MORE?",
        "ONE MORE is a free minimalist browser clicker game. It has one button, ten timed levels, and a total goal of 5,500 clicks. You play instantly in a modern web browser without downloading anything or creating an account.",
    ),
    (
        "How do you play ONE MORE?",
        "Click or tap the large +1 button. On a desktop keyboard you can also press Space or Enter. Each level gives you a click target and a countdown. Reach the target before the timer reaches zero to advance.",
    ),
    (
        "Is ONE MORE free?",
        "Yes. ONE MORE is free to play in the browser. There is no purchase, subscription, or paywall.",
    ),
    (
        "How many clicks are needed to finish ONE MORE?",
        "5,500 clicks in total. The ten levels require 100, 200, 300, 400, 500, 600, 700, 800, 900, and 1,000 clicks.",
    ),
    (
        "Can you finish ONE MORE?",
        "Yes, the game is designed to be finishable. It requires fast, consistent clicking and good timing. The final level asks for 1,000 clicks in 110 seconds.",
    ),
    (
        "Does ONE MORE require downloading anything?",
        "No. ONE MORE runs in the browser. There is no app, installer, or plugin.",
    ),
    (
        "Do I need to create an account?",
        "No. You can start playing anonymously. An account is not required for the game or the leaderboard.",
    ),
    (
        "Does my progress save automatically?",
        "Yes. Progress is saved locally in your browser and synced to the server when you are online. If you clear your browser storage or reset your run, the local progress is removed.",
    ),
    (
        "Can I play ONE MORE on my phone?",
        "Yes. The game is responsive and works on modern mobile browsers. Tap the button to click.",
    ),
    (
        "How long does it take to reach one billion clicks?",
        "At a sustained 5 clicks per second, one billion clicks would take about 6.3 years of continuous clicking. At 10 clicks per second it would take about 3.2 years. ONE MORE's playable challenge is 5,500 clicks across ten timed levels, not one billion.",
    ),
    (
        "Is ONE MORE an idle game?",
        "No. ONE MORE is an active clicker game. You advance by clicking or tapping, and each level has a countdown.",
    ),
    (
        "What happens when someone completes the game?",
        "The game shows a victory screen with total clicks, time taken, and leaderboard rank. You can share the result on X, view the leaderboard, or play again.",
    ),
]

HOME_FAQ = [FAQ[0], FAQ[1], FAQ[2], FAQ[3], FAQ[9]]


def page(
    path: str,
    title: str,
    description: str,
    content: str,
    jsonld: str = "",
    og_type: str = "website",
    extra_head: str = "",
) -> str:
    canonical = SITE + path
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{canonical}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#F8F8F6">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="ONE MORE">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{SITE}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="ONE MORE — one button, ten timed levels, 5,500 clicks.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{description}">
<meta name="twitter:image" content="{SITE}/og-image.png">
<meta name="twitter:image:alt" content="ONE MORE — one button, ten timed levels, 5,500 clicks.">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/seo.css">
{extra_head}
{jsonld}
</head>
<body>
<div class="seo-shell">
{NAV}
<main>
{content}
</main>
{FOOTER}
</div>
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
"""


def write(path: str, html: str) -> None:
    target = OUT / path.lstrip("/")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding="utf-8")
    print("wrote", target)


# ---------------------------------------------------------------------------
# Core pages
# ---------------------------------------------------------------------------

ABOUT = """
<p class="seo-kicker">About the game</p>
<h1>About ONE MORE</h1>
<p class="seo-lede">ONE MORE is a free minimalist browser clicker game built around a single button, ten timed levels, and 5,500 clicks. It is designed to be understood in seconds and finished only with focus.</p>

<h2>The idea</h2>
<p>ONE MORE started with an absurd question: what if a game had one button and one enormous goal? The original thought experiment was a one-billion-click challenge. The playable version keeps the spirit of that idea but turns it into a sequence of ten timed levels, from 100 clicks to 1,000 clicks. The full run is 5,500 clicks.</p>
<p>There are no upgrades, currencies, inventories, or hidden systems. You click. The counter moves. The clock keeps running. That is the whole game.</p>

<h2>Design principles</h2>
<ul>
  <li><strong>One action.</strong> The entire game is a single +1 button.</li>
  <li><strong>Instant start.</strong> No download, installer, account, or tutorial gate.</li>
  <li><strong>Short sessions, long challenge.</strong> Each level is short enough to retry and long enough to matter.</li>
  <li><strong>Honest feedback.</strong> The counter, timer, and leaderboard show exactly what happened.</li>
  <li><strong>Minimal interface.</strong> The game stays quiet so the challenge can be the focus.</li>
</ul>

<h2>How a run works</h2>
<p>Each level has a click target and a countdown. The timer starts on your first click. Reach the target before time runs out and the next level begins with a fresh clock. Miss the target and the run ends. Clear all ten levels to finish the game.</p>
""" + levels_table() + """
<p>Progress is saved locally and synced to the server when you are online. The global leaderboard ranks players by total clicks. You can reset your run at any time.</p>

<h2>Transparency</h2>
<p>ONE MORE does not publish invented player counts, completion records, reviews, or awards. The leaderboard shows real scores submitted through the game. The project is open source on <a href="https://github.com/import-dhruv/one-more" rel="noopener">GitHub</a>.</p>
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/how-to-play">How to play</a></p>
"""

HOW_TO_PLAY = """
<p class="seo-kicker">Start here</p>
<h1>How to Play ONE MORE</h1>
<p class="seo-lede">ONE MORE takes one sentence to learn: click the button enough times before the timer runs out. The challenge is doing it ten times in a row.</p>

<h2>The goal</h2>
<p>Clear all ten levels. Each level adds 100 clicks to the target and 10 seconds to the clock. The final level asks for 1,000 clicks in 110 seconds. The full run is 5,500 clicks.</p>
""" + levels_table() + """

<h2>Controls</h2>
<ul>
  <li><strong>Mouse or touch:</strong> click or tap the large +1 button.</li>
  <li><strong>Keyboard:</strong> press Space or Enter on a desktop keyboard.</li>
  <li><strong>Menus:</strong> use the footer links for the leaderboard, milestones, sound, and reset.</li>
</ul>

<h2>The timer</h2>
<p>The countdown starts on the first click of each level, not when the page loads. It pauses while a menu is open and resets when you advance to the next level. If the timer reaches zero, the run ends and you can try again.</p>

<h2>Progress and saving</h2>
<p>Your progress is stored in your browser and synced to the server when you are online. You do not need an account. If you clear browser storage or reset your run, the local snapshot is removed. The leaderboard keeps the scores that were already submitted.</p>

<h2>Leaderboard</h2>
<p>The global leaderboard ranks players by total clicks and shows the highest level reached. It is public and anonymous by default. You can set a nickname from the leaderboard panel. Scores are validated by the server; automated clicking is not allowed.</p>

<h2>Tips for a clean run</h2>
<ul>
  <li><strong>Find a rhythm.</strong> Short, even taps are more sustainable than wild bursts.</li>
  <li><strong>Use the keyboard.</strong> Space and Enter can be faster and more consistent than a mouse.</li>
  <li><strong>Watch the clock, not the counter.</strong> The counter will take care of itself if your pace is right.</li>
  <li><strong>Take breaks between attempts.</strong> Clicking is repetitive; stop if your hand or wrist hurts.</li>
  <li><strong>Retry the early levels.</strong> A clean first level leaves more margin for the later ones.</li>
</ul>

<h2>Sharing</h2>
<p>When you win or lose, the result screen includes a Share on X button. It opens a prewritten post with your level and click count. You can edit the post before publishing.</p>

<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/faq">Read the FAQ</a></p>
"""

RULES = """
<p class="seo-kicker">Official rules</p>
<h1>ONE MORE Rules</h1>
<p class="seo-lede">The rules are intentionally short. Play the game with your own hands, respect the timer, and keep the leaderboard honest.</p>

<h2>1. One click per press</h2>
<p>Each click or tap counts as one click. Holding a key, using a macro, running a script, or automating the button is not allowed. The server validates click timing and may reject automated input.</p>

<h2>2. Respect the timer</h2>
<p>Each level has a countdown. The timer starts on the first click of the level. If it reaches zero before you hit the target, the run ends. Menus pause the timer; the game itself does not.</p>

<h2>3. One run at a time</h2>
<p>Play one run per browser session. Do not open multiple tabs to multiply clicks or bypass the timer. The leaderboard is meant to reflect a single continuous attempt.</p>

<h2>4. Leaderboard integrity</h2>
<p>Scores are ranked by total clicks. The server checks click cadence and rate limits. Suspicious or automated batches can be rejected. Repeated abuse may result in scores being removed.</p>

<h2>5. Resetting</h2>
<p>You can reset your run from the footer. Resetting clears your current progress and returns you to level one. It does not delete the public leaderboard entries that were already submitted.</p>

<h2>6. Sharing</h2>
<p>Share your real result. Do not edit a share card to claim a level or click count you did not reach. The share text is generated from your actual run.</p>

<h2>7. Changes</h2>
<p>ONE MORE may adjust levels, timers, or validation rules to keep the game fair and playable. Material changes will be reflected on this page and in the game.</p>

<h2>8. Contact</h2>
<p>For bug reports, rule questions, or removal requests, open an issue on the <a href="https://github.com/import-dhruv/one-more" rel="noopener">GitHub repository</a>.</p>

<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/how-to-play">How to play</a></p>
"""

LEADERBOARD = """
<p class="seo-kicker">Global scores</p>
<h1>ONE MORE Leaderboard</h1>
<p class="seo-lede">The global leaderboard ranks players by total clicks and shows the highest level reached. Scores are submitted by the game and validated by the server.</p>

<h2>How ranking works</h2>
<p>Players are ordered by total clicks. Ties are broken by the time the score was last updated. The table shows the top 50 scores. Individual player profiles are not indexed or published.</p>

<div class="seo-card">
  <table>
    <thead><tr><th>#</th><th>Player</th><th>Clicks</th><th>Highest level</th></tr></thead>
    <tbody id="leaderboard-body"><tr><td colspan="4">Loading scores…</td></tr></tbody>
  </table>
  <p class="seo-meta" id="leaderboard-status">Live scores from the ONE MORE API.</p>
  <noscript><p>JavaScript is required to load live scores. You can still <a href="/">play the game</a>.</p></noscript>
</div>

<h2>Fair play</h2>
<p>The server checks click cadence and rate limits. Automated clicking, macros, and multiple-tab exploits are not allowed. See the <a href="/rules">rules</a> for details.</p>

<h2>Play and submit a score</h2>
<p>Start a run, clear as many levels as you can, and your score will sync automatically. No account is required.</p>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>

<script>
(async () => {
  const body = document.getElementById('leaderboard-body');
  const status = document.getElementById('leaderboard-status');
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  try {
    const res = await fetch('/api/leaderboard', { headers: { 'X-Requested-With': 'ONE-MORE' } });
    if (!res.ok) throw new Error('Request failed');
    const data = await res.json();
    if (!data.entries || data.entries.length === 0) {
      body.innerHTML = '<tr><td colspan="4">No scores yet. Be the first to finish a run.</td></tr>';
      status.textContent = 'No scores have been submitted yet.';
      return;
    }
    body.innerHTML = data.entries.map((entry) => (
      '<tr><td>' + entry.rank + '</td><td>' + escapeHtml(entry.nickname) + '</td><td>' + Number(entry.clicks).toLocaleString() + '</td><td>' + escapeHtml(entry.highestMilestone) + '</td></tr>'
    )).join('');
    status.textContent = 'Showing ' + data.entries.length + ' of ' + data.totalPlayers + ' ranked players.';
  } catch (error) {
    body.innerHTML = '<tr><td colspan="4">Scores are temporarily unavailable.</td></tr>';
    status.textContent = 'Could not load live scores. Try again shortly.';
  }
})();
</script>
"""

FAQ_PAGE = """
<p class="seo-kicker">Answers</p>
<h1>ONE MORE FAQ</h1>
<p class="seo-lede">Direct answers about the game, the timer, saving, the leaderboard, and the one-billion-click idea.</p>
""" + faq_html(FAQ) + """
<h2>Still have a question?</h2>
<p>Open an issue on the <a href="https://github.com/import-dhruv/one-more" rel="noopener">GitHub repository</a> or read the <a href="/rules">official rules</a>.</p>
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/how-to-play">How to play</a></p>
"""

CLICKER_GAME = """
<p class="seo-kicker">Free online clicker game</p>
<h1>Free Online Clicker Game — ONE MORE</h1>
<p class="seo-lede">ONE MORE is a free browser clicker game with one button, ten timed levels, and a total goal of 5,500 clicks. No download, no account, no setup.</p>

<h2>What is a clicker game?</h2>
<p>A clicker game is a game built around a repeated action, usually clicking or tapping, that moves a number upward. Some clicker games are idle games that keep earning while you are away. ONE MORE is an active clicker game: the counter only moves when you click, and every level has a countdown.</p>

<h2>Why play ONE MORE?</h2>
<ul>
  <li><strong>Instant:</strong> the game starts in the browser with one button.</li>
  <li><strong>Short levels:</strong> each level takes seconds to a couple of minutes.</li>
  <li><strong>Clear goal:</strong> reach the target before the timer runs out.</li>
  <li><strong>Global leaderboard:</strong> compare total clicks with other players.</li>
  <li><strong>No account:</strong> anonymous play is the default.</li>
</ul>

<h2>How the levels work</h2>
""" + levels_table() + """
<p>The timer starts on your first click of each level. Clear the target to advance. Miss the timer and the run ends. The full run is 5,500 clicks.</p>

<h2>Is ONE MORE an idle game?</h2>
<p>No. There is no offline income, no automatic clicking, and no upgrade tree. You advance by clicking or tapping. The game is intentionally closer to a reflex challenge than an idle simulator.</p>

<h2>Play in your browser</h2>
<p>ONE MORE works on modern desktop and mobile browsers. It does not require a download, plugin, or account. Open the game, click the button, and see how far you can go.</p>
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/how-to-play">How to play</a></p>
"""

ONE_BUTTON_GAME = """
<p class="seo-kicker">One button game</p>
<h1>One Button Game — ONE MORE</h1>
<p class="seo-lede">ONE MORE is a one-button browser game. There is no inventory, no map, no tutorial, and no second control. Just a button, a counter, and a clock.</p>

<h2>Why one button?</h2>
<p>One-button games remove the friction between intention and action. There is nothing to learn and nothing to configure. The challenge comes from timing, rhythm, and persistence rather than complex inputs.</p>
<p>That constraint is also an accessibility advantage. A single large button is easy to target with a mouse, a touchscreen, or a keyboard. The game does not depend on precise cursor movement or multiple key combinations.</p>

<h2>How ONE MORE uses its one button</h2>
<p>Every click adds one to the counter. Each level has a target and a countdown. The button is the only way to move forward. The rest of the interface is feedback: the counter, the timer, the progress bar, and the level name.</p>

<h2>One button, ten levels</h2>
""" + levels_table() + """
<p>The final level is 1,000 clicks in 110 seconds. The full run is 5,500 clicks. You can play with a mouse, a touchscreen, or the Space and Enter keys.</p>

<h2>Who is it for?</h2>
<p>ONE MORE is for people who like minimalist games, short challenges, and the strange satisfaction of watching a number go up. It is also a small experiment in how much game can be made from almost nothing.</p>
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/faq">Read the FAQ</a></p>
"""

FREE_BROWSER_GAMES = """
<p class="seo-kicker">Free browser games</p>
<h1>Free Browser Games — Play ONE MORE</h1>
<p class="seo-lede">ONE MORE is a free browser game that runs without a download, installer, or account. Open the page, click the button, and play.</p>

<h2>No download, no install</h2>
<p>Browser games are convenient because the game is delivered by the web page itself. ONE MORE is built with standard web technology and runs in modern browsers on desktop and mobile. There is no app store, no executable, and no plugin.</p>

<h2>What you need</h2>
<ul>
  <li>A modern browser such as Chrome, Firefox, Safari, or Edge.</li>
  <li>A mouse, touchscreen, or keyboard.</li>
  <li>An internet connection for the first load and leaderboard sync.</li>
</ul>

<h2>Privacy and accounts</h2>
<p>You can play anonymously. ONE MORE does not require an account, email address, or payment details. Progress is stored locally and synced to the game server when you are online. The site uses privacy-conscious analytics to understand aggregate traffic; it does not need personal information to run the game.</p>

<h2>Short sessions, real challenge</h2>
<p>Each level is short enough for a break and demanding enough to be interesting. The ten levels add 100 clicks and 10 seconds at a time, ending with 1,000 clicks in 110 seconds. The full run is 5,500 clicks.</p>
""" + levels_table() + """
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/how-to-play">How to play</a></p>
"""

BILLION_CLICK = """
<p class="seo-kicker">The billion click challenge</p>
<h1>The Billion Click Challenge</h1>
<p class="seo-lede">One billion clicks is a thought experiment, a math problem, and a very long joke. Here is what it actually means — and how ONE MORE turns the idea into a playable challenge.</p>

<h2>How long is one billion clicks?</h2>
<p>The answer depends entirely on your click rate. At a casual 5 clicks per second, one billion clicks would take 200 million seconds, or about 6.3 years of nonstop clicking. At 10 clicks per second, it would take about 3.2 years. At 20 clicks per second, it would still take about 1.6 years.</p>
<p>Those numbers assume no breaks, no sleep, and no fatigue. In practice, a human cannot sustain a fast click rate for years. That is why the billion-click challenge is usually a mathematical curiosity rather than a realistic game goal.</p>

<h2>One billion seconds, for comparison</h2>
<p>One billion seconds is about 31.7 years. One billion minutes is about 1,901 years. One billion hours is about 114,000 years. The scale is difficult to feel intuitively, which is part of why the number is so useful in thought experiments.</p>

<h2>How ONE MORE makes it playable</h2>
<p>ONE MORE keeps the absurd spirit of the billion-click idea but turns it into ten timed levels. The levels require 100, 200, 300, 400, 500, 600, 700, 800, 900, and 1,000 clicks. The full run is 5,500 clicks. Each level has a countdown, so the challenge is pace and consistency rather than years of endurance.</p>
""" + levels_table() + """
<div class="seo-note">ONE MORE's current playable challenge is 5,500 clicks across ten timed levels. The one-billion-click figure is discussed here as a mathematical and design idea, not as the game's completion requirement.</div>

<h2>Why the idea still matters</h2>
<p>Absurd goals are useful because they make ordinary actions visible. A single click is trivial. A billion clicks is a story. ONE MORE lives in the space between those two facts: a game simple enough to start immediately and long enough to make you wonder why you are still clicking.</p>
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/journal/how-long-to-click-one-billion-times">Read the math</a></p>
"""

# ---------------------------------------------------------------------------
# Journal
# ---------------------------------------------------------------------------

JOURNAL_ARTICLES = [
    (
        "how-long-to-click-one-billion-times",
        "How Long Would It Take to Click One Billion Times?",
        "A clear breakdown of one billion clicks at different click rates, plus the real-world limits that make the number so absurd.",
        """
<p class="seo-kicker">Journal · Math</p>
<h1>How Long Would It Take to Click One Billion Times?</h1>
<p class="seo-lede">One billion clicks sounds like a number. It is really a duration, a test of endurance, and a lesson in how badly humans estimate large quantities.</p>

<h2>The short answer</h2>
<p>At 5 clicks per second, one billion clicks takes 200 million seconds. That is about 6.3 years of continuous clicking. At 10 clicks per second, it takes about 3.2 years. At 20 clicks per second, it takes about 1.6 years. These are pure arithmetic: one billion divided by clicks per second, then converted into years.</p>

<h2>Why the real answer is longer</h2>
<p>Nobody clicks for years without sleeping, eating, or resting. A realistic session might last a few minutes. Even a dedicated player who clicks for an hour a day would need thousands of years at a casual pace. The number stops being a game goal and becomes a way to feel the scale of a billion.</p>
<p>There is also fatigue. Repetitive clicking can strain the hand, wrist, and forearm. Short breaks are not optional. Any long-term clicking project has to account for recovery, which pushes the real duration far beyond the ideal math.</p>

<h2>What one billion clicks would look like</h2>
<ul>
  <li><strong>5 clicks per second:</strong> 200,000,000 seconds, or about 6.3 years.</li>
  <li><strong>10 clicks per second:</strong> 100,000,000 seconds, or about 3.2 years.</li>
  <li><strong>20 clicks per second:</strong> 50,000,000 seconds, or about 1.6 years.</li>
  <li><strong>One hour per day at 8 clicks per second:</strong> roughly 95 years.</li>
</ul>
<p>The last row is the important one. A fast burst is not the same as a sustainable pace. The billion-click challenge is less about speed than about the impossibility of maintaining any speed for long enough.</p>

<h2>How ONE MORE uses the idea</h2>
<p>ONE MORE keeps the absurd scale but makes the challenge playable. The game has ten timed levels, from 100 clicks to 1,000 clicks, for a total of 5,500 clicks. The final level asks for 1,000 clicks in 110 seconds. It is still hard, but it fits into a real session.</p>
<p>If you want to test the math yourself, start with the <a href="/billion-click-challenge">billion click challenge</a> page or read <a href="/journal/how-long-is-one-billion-seconds">how long one billion seconds is</a>.</p>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/1,000,000,000" rel="noopener">Wikipedia: 1,000,000,000</a> for the scale of the number.</li>
  <li><a href="https://en.wikipedia.org/wiki/Repetitive_strain_injury" rel="noopener">Wikipedia: Repetitive strain injury</a> for general context on repetitive motion.</li>
  <li><a href="https://humanbenchmark.com/" rel="noopener">Human Benchmark</a> for interactive tests of human reaction and input speed.</li>
</ul>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>
""",
    ),
    (
        "how-many-clicks-human-per-hour",
        "How Many Clicks Can a Human Make in One Hour?",
        "Short bursts, sustained pace, fatigue, and the realistic range of human clicking in an hour.",
        """
<p class="seo-kicker">Journal · Human limits</p>
<h1>How Many Clicks Can a Human Make in One Hour?</h1>
<p class="seo-lede">Clicking speed is easy to measure for a few seconds and much harder to sustain for an hour. The gap between the two is the interesting part.</p>

<h2>The arithmetic</h2>
<p>At 5 clicks per second, an hour contains 18,000 clicks. At 8 clicks per second, it contains 28,800 clicks. At 10 clicks per second, it contains 36,000 clicks. At 15 clicks per second, it contains 54,000 clicks.</p>
<p>Those numbers assume a perfectly steady pace. Real clicking comes in bursts. A player might hit 10 clicks per second for a few seconds, then slow down, shake out their hand, and start again. The average over an hour is usually much lower than the peak.</p>

<h2>What sustained clicking feels like</h2>
<p>Fast clicking is a skill, but it is also a physical task. The muscles in the hand and forearm are doing repeated work. Tension, poor posture, and a tight grip make fatigue arrive sooner. A relaxed hand and a steady rhythm usually last longer than a tense burst.</p>
<p>This is why short levels are a useful design choice. A 20-second level rewards a burst. A 110-second level rewards pacing. The longer the timer, the more the game becomes about consistency rather than raw speed.</p>

<h2>How ONE MORE fits an hour</h2>
<p>ONE MORE is built for short sessions. The ten levels total 5,500 clicks, and each level has its own countdown. A full run might take a few minutes if you are fast, or several attempts if you are learning the pace. You can play for five minutes or an hour without a different mode or a new download.</p>
<p>If you want to compare your pace with the game's targets, the final level asks for 1,000 clicks in 110 seconds, which is about 9.1 clicks per second. That is a useful benchmark: fast enough to be a challenge, slow enough to be possible.</p>

<h2>Practical notes</h2>
<ul>
  <li>Warm up with a slower level before trying a fast one.</li>
  <li>Keep your hand relaxed and your wrist neutral.</li>
  <li>Take breaks; stop if you feel pain or numbness.</li>
  <li>Use the keyboard if it is more comfortable than a mouse.</li>
</ul>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/Repetitive_strain_injury" rel="noopener">Wikipedia: Repetitive strain injury</a>.</li>
  <li><a href="https://humanbenchmark.com/" rel="noopener">Human Benchmark</a> for input-speed tests.</li>
  <li><a href="/how-to-play">ONE MORE: How to play</a> for the level timers and targets.</li>
</ul>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>
""",
    ),
    (
        "why-simple-games-are-addictive",
        "Why Are Simple Games So Addictive?",
        "Flow, instant feedback, low friction, and the psychology of a game that asks for one action.",
        """
<p class="seo-kicker">Journal · Psychology</p>
<h1>Why Are Simple Games So Addictive?</h1>
<p class="seo-lede">Simple games are not addictive because they are complicated. They are addictive because they remove everything that gets in the way of the next action.</p>

<h2>Low friction, immediate feedback</h2>
<p>A one-button game has almost no setup cost. You understand the action immediately, you perform it, and you see the result. That tight loop is satisfying. There is no menu to learn, no build to plan, and no downtime between intention and feedback.</p>
<p>This is a large part of the appeal of clicker games. The counter responds instantly. The number moves. The brain gets a clean cause-and-effect signal, and it wants another one.</p>

<h2>Flow and the challenge-skill balance</h2>
<p>Psychologist Mihaly Csikszentmihalyi described flow as a state where challenge and skill are closely matched. Too easy and the task becomes boring; too hard and it becomes frustrating. A good simple game can adjust that balance with a timer, a target, or a small increase in speed.</p>
<p>ONE MORE uses ten levels that add 100 clicks and 10 seconds at a time. The early levels teach the rhythm. The later levels ask for a faster, more consistent pace. The difficulty rises without adding new rules.</p>

<h2>Variable rewards and the next attempt</h2>
<p>Behavioral psychology has long studied how intermittent rewards can strengthen a behavior. A run that almost succeeds is often more motivating than one that fails badly. The near miss creates a clear, specific reason to try again: just a little faster, just a little longer.</p>
<p>ONE MORE leans on that feeling honestly. The timer is visible, the target is visible, and the result is immediate. There is no hidden algorithm deciding whether you win. The next attempt is a real attempt.</p>

<h2>Why minimalism helps</h2>
<p>A cluttered interface gives the brain more to process. A minimal interface gives the action more weight. When the screen contains one button, one counter, and one clock, there is nowhere else to look. The game becomes a small, closed loop.</p>
<p>That is also why simple games are easy to return to. There is no recap, no inventory, and no story beat to remember. The game is ready when you are.</p>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/Flow_(psychology)" rel="noopener">Wikipedia: Flow (psychology)</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Reinforcement" rel="noopener">Wikipedia: Reinforcement</a> for variable and intermittent schedules.</li>
  <li><a href="https://en.wikipedia.org/wiki/Goal_gradient_effect" rel="noopener">Wikipedia: Goal gradient effect</a>.</li>
</ul>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>
""",
    ),
    (
        "impossible-challenge-psychology",
        "What Makes an Impossible Challenge So Interesting?",
        "Why absurd goals attract attention, and how a timed clicker turns an impossible idea into a fair challenge.",
        """
<p class="seo-kicker">Journal · Challenge</p>
<h1>What Makes an Impossible Challenge So Interesting?</h1>
<p class="seo-lede">An impossible challenge is a story with a built-in question: what would it take? The answer is often more interesting than the goal itself.</p>

<h2>The appeal of a clear, absurd goal</h2>
<p>One billion clicks is easy to understand and hard to imagine. That combination is powerful. The goal is concrete enough to picture and large enough to feel ridiculous. The mind immediately starts estimating: how long would that take? Could anyone actually do it?</p>
<p>Absurd goals also create a shared reference point. They are easy to describe to someone else. The conversation starts with the number and ends with the math, the records, or the question of why anyone would try.</p>

<h2>Challenge, skill, and the edge of possibility</h2>
<p>Research on flow suggests that people are most engaged when a challenge is just beyond their current skill. A goal that is clearly impossible is not engaging for long. A goal that is merely difficult is. The sweet spot is the edge of possibility.</p>
<p>ONE MORE uses that edge deliberately. The final level asks for 1,000 clicks in 110 seconds, about 9.1 clicks per second. It is fast, but it is not a fantasy. The game is designed to be finishable by a focused player.</p>

<h2>Grit and the story of the attempt</h2>
<p>Psychologist Angela Duckworth popularized the idea of grit: sustained interest and effort toward a long-term goal. A difficult challenge gives grit something to work with. Even a short game can produce a small version of that experience: the first attempt is clumsy, the second is better, and the tenth has a rhythm.</p>
<p>The story of the attempt is often more memorable than the result. A near miss at 990 clicks is a better story than an easy win. ONE MORE's timer and shareable result screens are built around that idea.</p>

<h2>Why the impossible version still matters</h2>
<p>The one-billion-click idea is a useful backdrop. It makes the playable challenge feel human-sized by comparison. It also gives the game a memorable premise: the simplest possible action, repeated toward an absurd number. The current game is shorter, but the spirit is the same.</p>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/Grit_(psychology)" rel="noopener">Wikipedia: Grit (psychology)</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Flow_(psychology)" rel="noopener">Wikipedia: Flow (psychology)</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Self-determination_theory" rel="noopener">Wikipedia: Self-determination theory</a>.</li>
</ul>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>
""",
    ),
    (
        "one-more-milestone-psychology",
        "The Psychology of Reaching One More Milestone",
        "Why progress bars, small targets, and the next milestone keep players clicking.",
        """
<p class="seo-kicker">Journal · Motivation</p>
<h1>The Psychology of Reaching One More Milestone</h1>
<p class="seo-lede">The phrase one more is a promise: the next milestone is close enough to justify another attempt. Good games make that promise feel true.</p>

<h2>Small targets make progress visible</h2>
<p>A large goal can be demoralizing because progress is hard to see. A small target fixes that. When the next milestone is 100 clicks away, every click changes the picture. The player can see the gap closing.</p>
<p>ONE MORE uses 100-click increments across ten levels. The first level is 100 clicks. The second is 200. The tenth is 1,000. Each level is a visible milestone, and each one is close enough to feel reachable.</p>

<h2>The goal gradient effect</h2>
<p>The goal gradient effect describes the tendency to work harder as a goal gets closer. A progress bar that is nearly full is more motivating than one that has barely started. This is one reason small, frequent milestones are so effective: they repeatedly create the feeling of being close.</p>
<p>A timed clicker adds another layer. The clock creates urgency, and the counter creates progress. The two signals together make the next click feel meaningful.</p>

<h2>The Zeigarnik effect and unfinished runs</h2>
<p>The Zeigarnik effect is the tendency to remember unfinished tasks more vividly than completed ones. A run that ends one level short is memorable. It leaves a small open loop: what if I had paced the first level better? What if I had used the keyboard?</p>
<p>That open loop is not a trick if the game is honest about it. ONE MORE shows the exact level, the exact click count, and the exact timer. The next attempt is a real opportunity to close the loop.</p>

<h2>Designing for the next attempt</h2>
<ul>
  <li>Keep the target visible at all times.</li>
  <li>Make the timer readable without effort.</li>
  <li>Use short levels so a retry is cheap.</li>
  <li>Show the result immediately.</li>
  <li>Let the player share the attempt, not just the win.</li>
</ul>
<p>ONE MORE follows those rules. The result screen appears as soon as the run ends, and the share button uses the real level and click count.</p>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/Goal_gradient_effect" rel="noopener">Wikipedia: Goal gradient effect</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Zeigarnik_effect" rel="noopener">Wikipedia: Zeigarnik effect</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Flow_(psychology)" rel="noopener">Wikipedia: Flow (psychology)</a>.</li>
</ul>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>
""",
    ),
    (
        "how-long-is-one-billion-seconds",
        "How Long Is One Billion Seconds?",
        "One billion seconds in years, plus comparisons that make the number easier to feel.",
        """
<p class="seo-kicker">Journal · Time</p>
<h1>How Long Is One Billion Seconds?</h1>
<p class="seo-lede">One billion seconds is about 31.7 years. That single conversion makes the scale of a billion much easier to feel.</p>

<h2>The conversion</h2>
<p>There are 60 seconds in a minute, 60 minutes in an hour, 24 hours in a day, and about 365.25 days in a year. One billion divided by those units gives roughly 31.7 years. A person who lived one billion seconds would be in their early thirties.</p>

<h2>Other billion-unit comparisons</h2>
<ul>
  <li><strong>One billion seconds:</strong> about 31.7 years.</li>
  <li><strong>One billion minutes:</strong> about 1,901 years.</li>
  <li><strong>One billion hours:</strong> about 114,000 years.</li>
  <li><strong>One billion days:</strong> about 2.7 million years.</li>
</ul>
<p>The jump between units is dramatic. A billion seconds is a human lifetime. A billion minutes is recorded history. A billion hours is deep prehistory. The same number means very different things depending on the unit attached to it.</p>

<h2>Why this matters for clicker games</h2>
<p>Clicker games often use large numbers because large numbers feel impressive. But a number without a unit is hard to interpret. Is one billion clicks a lot? It depends on the click rate. At 5 clicks per second, it is about 6.3 years of continuous clicking. At 10 clicks per second, it is about 3.2 years. The unit is the missing piece.</p>
<p>ONE MORE avoids the ambiguity by using a timed level structure. The goals are 100 to 1,000 clicks per level, and the full run is 5,500 clicks. The numbers are large enough to be satisfying and small enough to fit into a real session.</p>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/1,000,000,000" rel="noopener">Wikipedia: 1,000,000,000</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Year" rel="noopener">Wikipedia: Year</a> for the length of a year.</li>
  <li><a href="/journal/how-long-to-click-one-billion-times">How long would it take to click one billion times?</a></li>
</ul>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>
""",
    ),
    (
        "how-does-a-clicker-game-work",
        "How Does a Clicker Game Work?",
        "The core loop of clicker and incremental games, and how ONE MORE strips it down to one button.",
        """
<p class="seo-kicker">Journal · Game design</p>
<h1>How Does a Clicker Game Work?</h1>
<p class="seo-lede">A clicker game is a feedback loop: action, number, reward, repeat. The best ones make that loop feel inevitable.</p>

<h2>The core loop</h2>
<p>Most clicker games follow a simple structure. The player performs an action, usually a click or tap. A number increases. The number unlocks something: an upgrade, a new area, a multiplier, or a milestone. The new thing makes the next action more efficient or more interesting. Then the loop repeats.</p>
<p>Incremental games add another layer: progress continues while the player is away. Idle games are a subset of incremental games. They often reward patience and planning as much as active clicking.</p>

<h2>Active vs. idle</h2>
<p>An active clicker game requires the player to keep clicking. An idle game can generate progress without input. Many games mix the two: active clicking early, idle production later.</p>
<p>ONE MORE is deliberately active. There is no offline income and no automatic clicking. The counter only moves when you click. The timer adds a second constraint: it is not enough to click eventually; you have to click before the clock runs out.</p>

<h2>Why the loop works</h2>
<p>The loop works because it is legible. The player can see the action and the result. There is no ambiguity about what caused the number to change. That clarity is satisfying, especially in short sessions.</p>
<p>Clicker games also use milestones to break a large goal into smaller pieces. A progress bar, a level target, or a new unlock gives the player a reason to continue. The goal gradient effect makes the next milestone feel closer than the last.</p>

<h2>ONE MORE's minimal version</h2>
<p>ONE MORE removes upgrades, currencies, and inventories. The loop is one button, one counter, and one clock. The ten levels add 100 clicks and 10 seconds at a time. The game is a study in how little a clicker game needs to remain engaging.</p>
""" + levels_table() + """
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/clicker-game">More about clicker games</a></p>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/Incremental_game" rel="noopener">Wikipedia: Incremental game</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Cookie_Clicker" rel="noopener">Wikipedia: Cookie Clicker</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Goal_gradient_effect" rel="noopener">Wikipedia: Goal gradient effect</a>.</li>
</ul>
""",
    ),
    (
        "simplest-games",
        "The World's Simplest Games: What Makes Them Fun?",
        "Cookie Clicker, Universal Paperclips, A Dark Room, and the design power of a tiny rule set.",
        """
<p class="seo-kicker">Journal · Design</p>
<h1>The World's Simplest Games: What Makes Them Fun?</h1>
<p class="seo-lede">Some of the most memorable games ask for almost nothing. A single action, a clear number, and a reason to continue can be enough.</p>

<h2>Cookie Clicker</h2>
<p>Cookie Clicker is one of the best-known incremental games. The core action is clicking a cookie. The number of cookies grows, and the player spends them on buildings and upgrades that produce more cookies. The game is famous for its absurd scale and its dry humor.</p>
<p>Its lesson is that a simple action can support a deep progression system. The complexity is in the upgrades, not the input.</p>

<h2>Universal Paperclips</h2>
<p>Universal Paperclips starts with a button that makes paperclips. It escalates into an exploration of automation, economics, and artificial intelligence. The input stays simple while the systems become stranger and larger.</p>
<p>Its lesson is that a single verb can carry a surprising amount of narrative and mechanical weight.</p>

<h2>A Dark Room</h2>
<p>A Dark Room begins with a single action: stoke the fire. It grows into a survival and exploration game with resource management and a stark, text-driven atmosphere. The early simplicity makes the later complexity feel earned.</p>
<p>Its lesson is that restraint can create atmosphere. A small interface can make the world feel larger.</p>

<h2>ONE MORE</h2>
<p>ONE MORE is in the same family, but it strips the loop down further. There are no upgrades, currencies, or maps. The game is one button, ten timed levels, and 5,500 clicks. The challenge is pace and persistence rather than optimization.</p>
<p>That constraint is the point. A simple game does not have to be a small game. It can be a focused one.</p>

<h2>What makes simplicity work</h2>
<ul>
  <li><strong>Clarity:</strong> the player understands the action immediately.</li>
  <li><strong>Feedback:</strong> the result of the action is visible right away.</li>
  <li><strong>Progression:</strong> something changes as the player continues.</li>
  <li><strong>Restraint:</strong> the interface does not compete with the action.</li>
</ul>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/Cookie_Clicker" rel="noopener">Wikipedia: Cookie Clicker</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Universal_Paperclips" rel="noopener">Wikipedia: Universal Paperclips</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/A_Dark_Room" rel="noopener">Wikipedia: A Dark Room</a>.</li>
</ul>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>
""",
    ),
    (
        "can-you-click-one-billion-times",
        "Can You Really Click One Billion Times?",
        "The physical and practical limits of a billion clicks, and why the number works better as a thought experiment.",
        """
<p class="seo-kicker">Journal · Reality check</p>
<h1>Can You Really Click One Billion Times?</h1>
<p class="seo-lede">In theory, a click is trivial. In practice, one billion of anything is a different category of problem.</p>

<h2>The time problem</h2>
<p>At 5 clicks per second, one billion clicks takes about 6.3 years of continuous clicking. At 10 clicks per second, it takes about 3.2 years. Those numbers assume no sleep, no meals, and no breaks. A real human cannot sustain that pace for years.</p>
<p>Even a player who clicks for one hour a day at a fast pace would need decades. The billion-click goal is not a test of speed; it is a test of whether the goal is physically meaningful at all.</p>

<h2>The body problem</h2>
<p>Repetitive clicking puts stress on the hand, wrist, and forearm. Pain, numbness, and strain are real risks. Any long-duration clicking project has to include rest and recovery, which makes the timeline even longer. This is one reason health guidance consistently recommends breaks for repetitive tasks.</p>

<h2>The automation problem</h2>
<p>Autoclickers and scripts can generate clicks quickly, but they change the nature of the challenge. If a machine does the clicking, the human is no longer playing the game. ONE MORE's rules and server validation reject automated input for this reason.</p>

<h2>Why the idea still works</h2>
<p>The billion-click challenge is compelling precisely because it is impractical. It is a way to talk about scale, persistence, and the strange appeal of a number that keeps going up. It does not need to be a realistic completion goal to be interesting.</p>
<p>ONE MORE turns the idea into a playable challenge: ten timed levels, 100 to 1,000 clicks each, for a total of 5,500 clicks. The game keeps the absurd premise and gives it a finish line that a human can actually reach.</p>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/1,000,000,000" rel="noopener">Wikipedia: 1,000,000,000</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Repetitive_strain_injury" rel="noopener">Wikipedia: Repetitive strain injury</a>.</li>
  <li><a href="/billion-click-challenge">The billion click challenge</a>.</li>
</ul>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>
""",
    ),
    (
        "why-people-love-difficult-challenges",
        "Why People Love Extremely Difficult Challenges",
        "Grit, mastery, community, and the stories that make hard goals worth attempting.",
        """
<p class="seo-kicker">Journal · Motivation</p>
<h1>Why People Love Extremely Difficult Challenges</h1>
<p class="seo-lede">Hard challenges are not fun despite the difficulty. They are fun because the difficulty gives the attempt a shape.</p>

<h2>Mastery and competence</h2>
<p>Self-determination theory describes competence as one of the basic psychological needs. People enjoy getting better at something, especially when the improvement is visible. A difficult challenge provides a clear measure of progress: a faster time, a higher level, a longer streak.</p>
<p>ONE MORE makes progress visible with a counter, a timer, and ten levels. The first attempt might end at level three. The next might reach level five. The improvement is easy to see.</p>

<h2>Grit and the long attempt</h2>
<p>Grit is the combination of passion and perseverance toward a long-term goal. A difficult challenge gives grit a place to operate. The player has to decide whether the goal is worth another attempt, and then act on that decision.</p>
<p>Even a short game can produce a small grit loop. The first level is easy. The later levels require a different pace. The player learns, adjusts, and tries again.</p>

<h2>Community and shared stories</h2>
<p>Difficult challenges are social. A hard game gives people something to compare, discuss, and joke about. A near miss is a story. A completed run is a bigger story. The leaderboard turns private attempts into a shared record.</p>
<p>ONE MORE's share button is built for that moment. It posts the real level and click count, so the story is tied to the actual attempt.</p>

<h2>The edge of possibility</h2>
<p>The most engaging challenges sit at the edge of what feels possible. Too easy and the player loses interest. Too hard and the player gives up. The sweet spot is a goal that is clearly difficult but not obviously impossible.</p>
<p>ONE MORE aims for that edge. The final level is 1,000 clicks in 110 seconds, about 9.1 clicks per second. It is fast, but it is a human speed. The game is hard enough to be interesting and fair enough to be finishable.</p>

<h2>Sources and further reading</h2>
<ul>
  <li><a href="https://en.wikipedia.org/wiki/Grit_(psychology)" rel="noopener">Wikipedia: Grit (psychology)</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Self-determination_theory" rel="noopener">Wikipedia: Self-determination theory</a>.</li>
  <li><a href="https://en.wikipedia.org/wiki/Flow_(psychology)" rel="noopener">Wikipedia: Flow (psychology)</a>.</li>
</ul>
<p><a class="seo-button" href="/">Play ONE MORE</a></p>
""",
    ),
]

JOURNAL_HUB = """
<p class="seo-kicker">The ONE MORE Journal</p>
<h1>The ONE MORE Journal</h1>
<p class="seo-lede">Essays on clicker games, persistence, simple game design, and the math of absurd challenges. Written to be useful, not to fill a keyword list.</p>

<h2>Latest articles</h2>
<div class="seo-grid">
""" + "".join(
    f'<article class="seo-card"><p class="seo-meta">Journal</p><h3><a href="/journal/{slug}">{title}</a></h3><p>{desc}</p></article>'
    for slug, title, desc, _ in JOURNAL_ARTICLES
) + """
</div>

<h2>Start with the game</h2>
<p>ONE MORE is a free minimalist browser clicker game with one button, ten timed levels, and 5,500 clicks. You can play it in the browser without an account.</p>
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/how-to-play">How to play</a></p>
"""

PRESS = """
<p class="seo-kicker">Press & media kit</p>
<h1>ONE MORE Press &amp; Media Kit</h1>
<p class="seo-lede">Assets and facts for writing about ONE MORE, a free minimalist browser clicker game with one button and ten timed levels.</p>

<h2>Brand facts</h2>
<ul>
  <li><strong>Name:</strong> ONE MORE</li>
  <li><strong>Official URL:</strong> <a href="https://clicky.importdhruv.in/">https://clicky.importdhruv.in/</a></li>
  <li><strong>Description:</strong> A free minimalist browser clicker game with one button, ten timed levels, and 5,500 total clicks.</li>
  <li><strong>Platform:</strong> Modern web browsers on desktop and mobile.</li>
  <li><strong>Price:</strong> Free. No account required.</li>
  <li><strong>Controls:</strong> Mouse, touch, Space, or Enter.</li>
</ul>

<h2>Assets</h2>
<div class="seo-grid">
  <div class="seo-card">
    <h3>Logo</h3>
    <p><img src="/favicon.svg" alt="ONE MORE logo" width="64" height="64" /></p>
    <p><a href="/favicon.svg">Download SVG</a></p>
  </div>
  <div class="seo-card">
    <h3>Open Graph card</h3>
    <p><img src="/og-image.png" alt="ONE MORE Open Graph card" width="320" height="168" loading="lazy" /></p>
    <p><a href="/og-image.png">Download PNG (1200×630)</a></p>
  </div>
  <div class="seo-card">
    <h3>Game screenshot</h3>
    <p><img src="/screenshot.png" alt="ONE MORE game screenshot" width="320" height="225" loading="lazy" /></p>
    <p><a href="/screenshot.png">Download PNG</a></p>
  </div>
</div>

<h2>Gameplay summary</h2>
<p>ONE MORE has one button and ten timed levels. Each level adds 100 clicks and 10 seconds, from 100 clicks in 20 seconds to 1,000 clicks in 110 seconds. The full run is 5,500 clicks. The timer starts on the first click of each level. Clear all ten levels to win; run out of time and the run ends.</p>
""" + levels_table() + """

<h2>Usage guidelines</h2>
<ul>
  <li>Use the official name <strong>ONE MORE</strong> and link to <a href="https://clicky.importdhruv.in/">clicky.importdhruv.in</a>.</li>
  <li>Do not claim that ONE MORE is endorsed by, affiliated with, or sponsored by another company unless that is true.</li>
  <li>Do not invent player counts, completion records, reviews, awards, or ratings.</li>
  <li>You may use the logo, Open Graph card, and screenshot in coverage of the game.</li>
  <li>For corrections or asset requests, open an issue on <a href="https://github.com/import-dhruv/one-more" rel="noopener">GitHub</a>.</li>
</ul>

<h2>Contact</h2>
<p>Press and correction requests: <a href="https://github.com/import-dhruv/one-more/issues" rel="noopener">github.com/import-dhruv/one-more/issues</a>.</p>
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/about">About the game</a></p>
"""

# ---------------------------------------------------------------------------
# Write pages
# ---------------------------------------------------------------------------

write(
    "about.html",
    page(
        "/about",
        "About ONE MORE — The Minimalist Clicker Game",
        "Learn about ONE MORE, a free minimalist browser clicker game with one button, ten timed levels, and 5,500 clicks.",
        ABOUT,
        ld(webpage("About ONE MORE", "About the free minimalist clicker game ONE MORE.", "/about"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("About", "/about")])),
    ),
)

write(
    "how-to-play.html",
    page(
        "/how-to-play",
        "How to Play ONE MORE — Controls, Levels & Timer",
        "Learn how to play ONE MORE: click the button, beat each level timer, save progress, and climb the global leaderboard.",
        HOW_TO_PLAY,
        ld(webpage("How to Play ONE MORE", "Controls, levels, timer, saving, and leaderboard for ONE MORE.", "/how-to-play"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("How to play", "/how-to-play")])),
    ),
)

write(
    "rules.html",
    page(
        "/rules",
        "ONE MORE Rules — Fair Play & Leaderboard Integrity",
        "The official rules for ONE MORE: one click per press, respect the timer, no automation, and keep the leaderboard honest.",
        RULES,
        ld(webpage("ONE MORE Rules", "Official fair-play and leaderboard rules for ONE MORE.", "/rules"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("Rules", "/rules")])),
    ),
)

write(
    "leaderboard.html",
    page(
        "/leaderboard",
        "ONE MORE Leaderboard — Global Click Scores",
        "See the global ONE MORE leaderboard. Scores are ranked by total clicks and validated by the server.",
        LEADERBOARD,
        ld(webpage("ONE MORE Leaderboard", "Global ONE MORE scores ranked by total clicks.", "/leaderboard"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("Leaderboard", "/leaderboard")])),
    ),
)

write(
    "faq.html",
    page(
        "/faq",
        "ONE MORE FAQ — Game, Timer, Saving & Leaderboard",
        "Direct answers about ONE MORE: how to play, how many clicks, whether it is free, saving, mobile play, and the billion-click idea.",
        FAQ_PAGE,
        ld(webpage("ONE MORE FAQ", "Frequently asked questions about ONE MORE.", "/faq"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("FAQ", "/faq")]))
        + "\n"
        + ld(faq_schema(FAQ)),
    ),
)

write(
    "clicker-game.html",
    page(
        "/clicker-game",
        "Free Online Clicker Game — ONE MORE",
        "Play ONE MORE, a free online clicker game with one button, ten timed levels, and 5,500 clicks. No download or account required.",
        CLICKER_GAME,
        ld(webpage("Free Online Clicker Game — ONE MORE", "A free online clicker game with one button and ten timed levels.", "/clicker-game"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("Clicker game", "/clicker-game")])),
    ),
)

write(
    "one-button-game.html",
    page(
        "/one-button-game",
        "One Button Game — ONE MORE",
        "ONE MORE is a one-button browser game with ten timed levels and a 5,500-click challenge. Simple to learn, hard to finish.",
        ONE_BUTTON_GAME,
        ld(webpage("One Button Game — ONE MORE", "A one-button browser game with ten timed levels.", "/one-button-game"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("One button game", "/one-button-game")])),
    ),
)

write(
    "free-browser-games.html",
    page(
        "/free-browser-games",
        "Free Browser Games — Play ONE MORE",
        "ONE MORE is a free browser game with no download, no installer, and no account. Play instantly on desktop or mobile.",
        FREE_BROWSER_GAMES,
        ld(webpage("Free Browser Games — ONE MORE", "A free browser game with no download or account.", "/free-browser-games"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("Free browser games", "/free-browser-games")])),
    ),
)

write(
    "billion-click-challenge.html",
    page(
        "/billion-click-challenge",
        "The Billion Click Challenge — ONE MORE",
        "What does one billion clicks actually mean? See the math, the time estimates, and how ONE MORE turns the idea into a playable challenge.",
        BILLION_CLICK,
        ld(webpage("The Billion Click Challenge", "The math and reality of one billion clicks, and how ONE MORE makes it playable.", "/billion-click-challenge"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("Billion click challenge", "/billion-click-challenge")])),
    ),
)

write(
    "press.html",
    page(
        "/press",
        "ONE MORE Press & Media Kit",
        "Press assets and facts for ONE MORE, a free minimalist browser clicker game with one button and ten timed levels.",
        PRESS,
        ld(webpage("ONE MORE Press & Media Kit", "Press assets and facts for ONE MORE.", "/press"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("Press kit", "/press")])),
    ),
)

write(
    "journal.html",
    page(
        "/journal",
        "The ONE MORE Journal — Clicker Games, Persistence & Simple Design",
        "Essays on clicker games, human clicking limits, simple game design, and the psychology of absurd challenges.",
        JOURNAL_HUB,
        ld(webpage("The ONE MORE Journal", "Essays on clicker games, persistence, and simple game design.", "/journal"))
        + "\n"
        + ld(breadcrumb([("Home", "/"), ("Journal", "/journal")])),
    ),
)

for slug, title, description, content in JOURNAL_ARTICLES:
    path = f"/journal/{slug}"
    write(
        f"journal/{slug}.html",
        page(
            path,
            f"{title} — ONE MORE Journal",
            description,
            content,
            ld(article_schema(title, description, path))
            + "\n"
            + ld(breadcrumb([("Home", "/"), ("Journal", "/journal"), (title, path)])),
            og_type="article",
        ),
    )

# ---------------------------------------------------------------------------
# 404, robots, sitemap, llms.txt
# ---------------------------------------------------------------------------

NOT_FOUND = """
<p class="seo-kicker">404</p>
<h1>That page is not here.</h1>
<p class="seo-lede">The link may be old, or the page may have moved. The game is still one click away.</p>
<p><a class="seo-button" href="/">Play ONE MORE</a> <a class="seo-button" href="/journal">Read the journal</a></p>
<h2>Popular pages</h2>
<ul>
  <li><a href="/how-to-play">How to play</a></li>
  <li><a href="/faq">FAQ</a></li>
  <li><a href="/leaderboard">Leaderboard</a></li>
  <li><a href="/about">About</a></li>
  <li><a href="/rules">Rules</a></li>
</ul>
"""

write(
    "404.html",
    page(
        "/404",
        "Page Not Found — ONE MORE",
        "The page you requested was not found. Return to ONE MORE, the free minimalist clicker game.",
        NOT_FOUND,
    ),
)

ROBOTS = """User-agent: *
Allow: /
Disallow: /api/

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

Sitemap: https://clicky.importdhruv.in/sitemap.xml
"""
(OUT / "robots.txt").write_text(ROBOTS, encoding="utf-8")
print("wrote public/robots.txt")

SITEMAP_URLS = [
    ("/", "1.0", "weekly"),
    ("/clicker-game", "0.8", "monthly"),
    ("/one-button-game", "0.8", "monthly"),
    ("/free-browser-games", "0.8", "monthly"),
    ("/billion-click-challenge", "0.8", "monthly"),
    ("/how-to-play", "0.8", "monthly"),
    ("/faq", "0.8", "monthly"),
    ("/leaderboard", "0.7", "daily"),
    ("/about", "0.6", "monthly"),
    ("/rules", "0.6", "monthly"),
    ("/press", "0.5", "monthly"),
    ("/journal", "0.7", "weekly"),
]
SITEMAP_URLS += [(f"/journal/{slug}", "0.6", "monthly") for slug, _, _, _ in JOURNAL_ARTICLES]

sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for path, priority, changefreq in SITEMAP_URLS:
    sitemap.append("  <url>")
    sitemap.append(f"    <loc>{SITE}{path}</loc>")
    sitemap.append(f"    <lastmod>{DATE}</lastmod>")
    sitemap.append(f"    <changefreq>{changefreq}</changefreq>")
    sitemap.append(f"    <priority>{priority}</priority>")
    sitemap.append("  </url>")
sitemap.append("</urlset>")
(OUT / "sitemap.xml").write_text("\n".join(sitemap) + "\n", encoding="utf-8")
print("wrote public/sitemap.xml")

LLMS = """# ONE MORE

> ONE MORE is a free minimalist browser clicker game with one button and ten timed levels. Each level adds 100 clicks and 10 seconds, from 100 clicks in 20 seconds to 1,000 clicks in 110 seconds. The full run is 5,500 clicks.

Official website: https://clicky.importdhruv.in/

## What it is

ONE MORE is a free browser game with one button, one counter, and ten timed levels. It is playable instantly in a modern browser. No download, installer, account, or payment is required.

## Objective

Clear all ten levels before their timers expire. The levels require 100, 200, 300, 400, 500, 600, 700, 800, 900, and 1,000 clicks. The total is 5,500 clicks. The final level allows 110 seconds.

## Rules

- One click per press.
- The timer starts on the first click of each level.
- Reach the level target before the timer reaches zero.
- Automated clicking, macros, and multiple-tab exploits are not allowed.
- Scores are validated by the server and ranked on a public leaderboard.

## Important pages

- [Play ONE MORE](https://clicky.importdhruv.in/)
- [How to play](https://clicky.importdhruv.in/how-to-play)
- [FAQ](https://clicky.importdhruv.in/faq)
- [Rules](https://clicky.importdhruv.in/rules)
- [Leaderboard](https://clicky.importdhruv.in/leaderboard)
- [About](https://clicky.importdhruv.in/about)
- [Press kit](https://clicky.importdhruv.in/press)
- [Journal](https://clicky.importdhruv.in/journal)
- [Clicker game](https://clicky.importdhruv.in/clicker-game)
- [One button game](https://clicky.importdhruv.in/one-button-game)
- [Free browser games](https://clicky.importdhruv.in/free-browser-games)
- [Billion click challenge](https://clicky.importdhruv.in/billion-click-challenge)

## FAQ

### What is ONE MORE?
ONE MORE is a free minimalist browser clicker game with one button and ten timed levels.

### How many clicks are needed to finish ONE MORE?
5,500 clicks in total, across ten levels from 100 to 1,000 clicks.

### Is ONE MORE free?
Yes. There is no purchase, subscription, or paywall.

### Do I need an account?
No. Anonymous play is the default.

### Does progress save automatically?
Yes. Progress is saved locally and synced to the server when online.

### Can I play on my phone?
Yes. The game is responsive and works on modern mobile browsers.

### Is ONE MORE an idle game?
No. It is an active clicker game with a countdown on each level.

### What happens when someone completes the game?
A victory screen shows total clicks, time taken, and leaderboard rank. The result can be shared on X.

## Leaderboard

The public leaderboard is at https://clicky.importdhruv.in/leaderboard. It ranks players by total clicks and shows the highest level reached. Individual player profiles are not published.

## Notes

ONE MORE does not publish invented player counts, completion records, reviews, or awards. The one-billion-click figure is discussed as a mathematical and design idea; the playable challenge is 5,500 clicks.
"""
(OUT / "llms.txt").write_text(LLMS, encoding="utf-8")
print("wrote public/llms.txt")

print("done")
