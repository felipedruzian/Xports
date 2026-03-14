/**
 * Twitter/X Bookmarks Auto-Collector Script v2
 *
 * HOW TO USE:
 * 1. Go to https://x.com/i/bookmarks
 * 2. Open DevTools console (F12 → Console tab)
 * 3. Paste this entire script and press Enter
 * 4. Wait — it will scroll automatically and download the JSON when done!
 *
 * DO NOT interact with the page while it runs.
 */

(async function () {
  const SCROLL_DELAY = 1800;      // ms between each scroll step
  const END_RETRIES = 5;          // how many times to retry before declaring "end of list"
  const SCROLL_AMOUNT = 1200;     // pixels per scroll step

  const collected = new Map();
  let endRetries = 0;
  let lastCount = 0;
  let running = true;

  function log(msg) {
    console.log(`%c[Bookmark Collector] ${msg}`, 'color: #1d9bf0; font-weight: bold');
  }

  function extractTweets() {
    const articles = document.querySelectorAll('article[data-testid="tweet"]');
    let added = 0;

    articles.forEach(article => {
      try {
        const statusLink = article.querySelector('a[href*="/status/"]');
        if (!statusLink) return;

        const href = statusLink.getAttribute('href') || statusLink.href;
        const tweetIdMatch = href.match(/\/status\/(\d+)/);
        if (!tweetIdMatch) return;

        const tweetId = tweetIdMatch[1];
        if (collected.has(tweetId)) return;

        // Author handle — look for the @handle link
        let authorHandle = '';
        let authorName = '';
        const userNameEl = article.querySelector('[data-testid="User-Name"]');
        if (userNameEl) {
          const spans = userNameEl.querySelectorAll('span');
          // First non-empty span with actual text is the display name
          for (const s of spans) {
            const t = s.textContent.trim();
            if (t && !t.startsWith('@') && !authorName) authorName = t;
            if (t.startsWith('@') && !authorHandle) authorHandle = t;
          }
          // Fallback — grab from a link href
          if (!authorHandle) {
            const link = userNameEl.querySelector('a[href^="/"]');
            if (link) authorHandle = '@' + link.getAttribute('href').replace('/', '');
          }
        }

        // Reconstruct tweetUrl
        const authorSlug = authorHandle.replace('@', '') || 'i';
        const tweetUrl = `https://x.com/${authorSlug}/status/${tweetId}`;

        // Tweet text
        const textEl = article.querySelector('[data-testid="tweetText"]');
        const text = textEl ? textEl.innerText.trim() : '';

        // Avatar
        const avatarEl = article.querySelector('[data-testid="Tweet-User-Avatar"] img');
        const authorAvatar = avatarEl ? avatarEl.src : null;

        // Media
        const mediaUrls = [];
        article.querySelectorAll('[data-testid="tweetPhoto"] img, video[poster]').forEach(el => {
          const src = el.src || el.getAttribute('poster') || '';
          if (src) mediaUrls.push(src);
        });

        // Metrics
        function parseCount(str) {
          if (!str) return null;
          str = str.trim().replace(/,/g, '');
          if (str.endsWith('K')) return Math.round(parseFloat(str) * 1000);
          if (str.endsWith('M')) return Math.round(parseFloat(str) * 1_000_000);
          const n = parseInt(str);
          return isNaN(n) ? null : n;
        }

        const likeEl = article.querySelector('[data-testid="like"] [data-testid="app-text-transition-container"] span');
        const rtEl = article.querySelector('[data-testid="retweet"] [data-testid="app-text-transition-container"] span');
        const replyEl = article.querySelector('[data-testid="reply"] [data-testid="app-text-transition-container"] span');

        // Timestamp
        const timeEl = article.querySelector('time');
        const bookmarkedAt = timeEl ? timeEl.getAttribute('datetime') : null;

        collected.set(tweetId, {
          tweetId,
          text,
          authorName,
          authorHandle,
          authorAvatar,
          tweetUrl,
          bookmarkedAt,
          mediaUrls,
          likeCount: parseCount(likeEl?.textContent),
          retweetCount: parseCount(rtEl?.textContent),
          replyCount: parseCount(replyEl?.textContent),
        });

        added++;
      } catch (e) {
        // skip malformed articles silently
      }
    });

    return added;
  }

  function downloadJSON() {
    const bookmarks = Array.from(collected.values());
    const json = JSON.stringify({ bookmarks }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `x-bookmarks-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    log(`✅ Done! Downloaded ${bookmarks.length} bookmarks as JSON.`);
    log('📥 Import the file into your Bookmark Manager app!');
  }

  function isAtBottom() {
    return window.innerHeight + window.scrollY >= document.body.scrollHeight - 200;
  }

  // Stop handle exposed globally
  window.stopCollector = () => {
    running = false;
    log('Stopped by user. Downloading what was collected...');
    downloadJSON();
  };

  log('🚀 Started! Auto-scrolling to collect all bookmarks...');
  log('👉 Type stopCollector() in the console to stop early.');

  // Initial extraction of already-visible tweets
  extractTweets();

  while (running) {
    await new Promise(r => setTimeout(r, SCROLL_DELAY));

    // Scroll down
    window.scrollBy({ top: SCROLL_AMOUNT, behavior: 'smooth' });

    // Wait for potential lazy loading after scroll
    await new Promise(r => setTimeout(r, SCROLL_DELAY));

    // Extract newly visible tweets
    extractTweets();

    log(`📚 Collected ${collected.size} bookmarks so far...`);

    // Check if we've stopped finding new bookmarks
    if (collected.size === lastCount && isAtBottom()) {
      endRetries++;
      log(`⏳ No new bookmarks found (attempt ${endRetries}/${END_RETRIES})...`);
      if (endRetries >= END_RETRIES) {
        log('🏁 Reached the end of bookmarks!');
        running = false;
      }
    } else {
      endRetries = 0;
    }

    lastCount = collected.size;
  }

  downloadJSON();
})();
