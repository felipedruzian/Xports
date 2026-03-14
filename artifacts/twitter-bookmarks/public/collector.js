/**
 * Twitter/X Bookmarks Collector Script
 * 
 * Instructions:
 * 1. Go to https://twitter.com/bookmarks (or https://x.com/bookmarks)
 * 2. Open the browser's developer console (F12 or Ctrl+Shift+I, then click "Console")
 * 3. Paste this entire script and press Enter
 * 4. Scroll through ALL your bookmarks while the script runs
 * 5. When done scrolling, type: exportBookmarks() in the console and press Enter
 * 6. A JSON file will be downloaded - import it into the app!
 */

(function() {
  const collected = new Map();

  function extractTweetData(article) {
    try {
      const tweetIdMatch = article.querySelector('a[href*="/status/"]');
      if (!tweetIdMatch) return null;

      const href = tweetIdMatch.getAttribute('href');
      const tweetIdExtract = href.match(/\/status\/(\d+)/);
      if (!tweetIdExtract) return null;
      const tweetId = tweetIdExtract[1];

      if (collected.has(tweetId)) return null;

      const authorLink = article.querySelector('a[href^="/"][role="link"]');
      const authorHandle = authorLink ? authorLink.getAttribute('href').replace('/', '') : 'unknown';

      const authorNameEl = article.querySelector('[data-testid="User-Name"] span span');
      const authorName = authorNameEl ? authorNameEl.textContent.trim() : authorHandle;

      const avatarEl = article.querySelector('[data-testid="Tweet-User-Avatar"] img');
      const authorAvatar = avatarEl ? avatarEl.getAttribute('src') : null;

      const textEl = article.querySelector('[data-testid="tweetText"]');
      const text = textEl ? textEl.textContent.trim() : '';

      const tweetUrl = `https://twitter.com/${authorHandle}/status/${tweetId}`;

      const mediaEls = article.querySelectorAll('[data-testid="tweetPhoto"] img, video');
      const mediaUrls = Array.from(mediaEls)
        .map(el => el.getAttribute('src') || el.getAttribute('poster') || '')
        .filter(Boolean);

      const likesEl = article.querySelector('[data-testid="like"] span span');
      const retweetsEl = article.querySelector('[data-testid="retweet"] span span');
      const repliesEl = article.querySelector('[data-testid="reply"] span span');

      function parseCount(str) {
        if (!str) return null;
        str = str.trim().replace(',', '');
        if (str.endsWith('K')) return Math.round(parseFloat(str) * 1000);
        if (str.endsWith('M')) return Math.round(parseFloat(str) * 1000000);
        return parseInt(str) || null;
      }

      const timeEl = article.querySelector('time');
      const bookmarkedAt = timeEl ? timeEl.getAttribute('datetime') : null;

      return {
        tweetId,
        text,
        authorName,
        authorHandle,
        authorAvatar,
        tweetUrl,
        bookmarkedAt,
        mediaUrls,
        likeCount: parseCount(likesEl?.textContent),
        retweetCount: parseCount(retweetsEl?.textContent),
        replyCount: parseCount(repliesEl?.textContent),
      };
    } catch (e) {
      return null;
    }
  }

  function scanPage() {
    const articles = document.querySelectorAll('article[data-testid="tweet"]');
    let newCount = 0;
    articles.forEach(article => {
      const data = extractTweetData(article);
      if (data) {
        collected.set(data.tweetId, data);
        newCount++;
      }
    });
    if (newCount > 0) {
      console.log(`📚 Collected ${collected.size} bookmarks total (${newCount} new)`);
    }
  }

  // Observe DOM changes for new tweets loaded on scroll
  const observer = new MutationObserver(() => scanPage());
  observer.observe(document.body, { childList: true, subtree: true });

  // Initial scan
  scanPage();
  console.log('🔍 Twitter Bookmarks Collector started!');
  console.log('👇 Scroll through all your bookmarks...');
  console.log('✅ When done, type: exportBookmarks()');

  // Export function
  window.exportBookmarks = function() {
    const bookmarks = Array.from(collected.values());
    const data = JSON.stringify({ bookmarks }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `twitter-bookmarks-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    console.log(`✅ Exported ${bookmarks.length} bookmarks!`);
    return bookmarks.length;
  };

  console.log(`✅ Ready! Currently at ${collected.size} bookmarks.`);
})();
