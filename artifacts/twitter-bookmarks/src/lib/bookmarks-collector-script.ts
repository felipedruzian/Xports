export const BOOKMARKS_SCRIPT = `(async function () {
  const SCROLL_DELAY = 1800;
  const END_RETRIES = 5;
  const SCROLL_AMOUNT = 1200;
  const collected = new Map();
  let endRetries = 0;
  let lastCount = 0;
  let running = true;

  function log(message) {
    console.log(\`%c[Xport] \${message}\`, "color:#1d9bf0;font-weight:bold");
  }

  function parseCount(value) {
    if (!value) return null;
    const normalized = value.trim().replace(/,/g, "");
    if (normalized.endsWith("K")) return Math.round(parseFloat(normalized) * 1000);
    if (normalized.endsWith("M")) return Math.round(parseFloat(normalized) * 1000000);
    const parsed = parseInt(normalized, 10);
    return Number.isNaN(parsed) ? null : parsed;
  }

  function detectProfile() {
    const profile = {
      handle: "",
      displayName: "",
      avatarUrl: null,
    };

    const accountSwitcher = document.querySelector('[data-testid="SideNav_AccountSwitcher_Button"]');
    if (accountSwitcher) {
      const texts = [...accountSwitcher.querySelectorAll("span")]
        .map((node) => node.textContent.trim())
        .filter(Boolean);
      profile.handle = texts.find((text) => text.startsWith("@"))?.replace(/^@+/, "") || profile.handle;
      profile.displayName = texts.find((text) => text && !text.startsWith("@")) || profile.displayName;
      profile.avatarUrl = accountSwitcher.querySelector("img")?.src || profile.avatarUrl;
    }

    const profileLink = document.querySelector('a[data-testid="AppTabBar_Profile_Link"]');
    if (profileLink) {
      const href = profileLink.getAttribute("href") || "";
      if (!profile.handle && href.startsWith("/")) {
        profile.handle = href.replace(/^\\//, "").split("/")[0] || profile.handle;
      }
      profile.avatarUrl = profile.avatarUrl || profileLink.querySelector("img")?.src || null;
      if (!profile.displayName) {
        const linkTexts = [...profileLink.querySelectorAll("span")]
          .map((node) => node.textContent.trim())
          .filter(Boolean);
        profile.displayName = linkTexts.find((text) => !text.startsWith("@")) || profile.displayName;
      }
    }

    if (!profile.handle) {
      const manualHandle = window.prompt("[Xport] Não consegui detectar o @handle. Digite-o sem @:");
      if (manualHandle) {
        profile.handle = manualHandle.replace(/^@+/, "").trim();
      }
    }

    if (!profile.displayName) {
      profile.displayName =
        window.prompt("[Xport] Não consegui detectar o nome do perfil. Digite um nome para o export:") ||
        profile.handle ||
        "perfil";
    }

    if (!profile.handle) {
      throw new Error("Não foi possível detectar o perfil logado.");
    }

    return profile;
  }

  function extractTweets() {
    document.querySelectorAll('article[data-testid="tweet"]').forEach((article) => {
      try {
        const href = article.querySelector('a[href*="/status/"]')?.getAttribute("href") || "";
        const tweetId = href.match(/\\/status\\/(\\d+)/)?.[1];
        if (!tweetId || collected.has(tweetId)) return;

        let authorName = "";
        let authorHandle = "";
        const nameEl = article.querySelector('[data-testid="User-Name"]');
        if (nameEl) {
          nameEl.querySelectorAll("span").forEach((span) => {
            const text = span.textContent.trim();
            if (text && !text.startsWith("@") && !authorName) authorName = text;
            if (text.startsWith("@") && !authorHandle) authorHandle = text.slice(1);
          });

          if (!authorHandle) {
            const link = nameEl.querySelector('a[href^="/"]');
            if (link) authorHandle = link.getAttribute("href").replace("/", "");
          }
        }

        const authorSlug = authorHandle || "i";
        const isQuote = !!article.querySelector('article[data-testid="tweet"] article[data-testid="tweet"]');

        collected.set(tweetId, {
          tweetId,
          text: article.querySelector('[data-testid="tweetText"]')?.innerText.trim() || "",
          authorName,
          authorHandle,
          authorAvatar: article.querySelector('[data-testid="Tweet-User-Avatar"] img')?.src || null,
          tweetUrl: \`https://x.com/\${authorSlug}/status/\${tweetId}\`,
          bookmarkedAt: article.querySelector("time")?.getAttribute("datetime") || null,
          mediaUrls: [...article.querySelectorAll('[data-testid="tweetPhoto"] img, video[poster]')]
            .map((element) => element.src || element.getAttribute("poster") || "")
            .filter(Boolean),
          likeCount: parseCount(article.querySelector('[data-testid="like"] [data-testid="app-text-transition-container"] span')?.textContent),
          retweetCount: parseCount(article.querySelector('[data-testid="retweet"] [data-testid="app-text-transition-container"] span')?.textContent),
          replyCount: parseCount(article.querySelector('[data-testid="reply"] [data-testid="app-text-transition-container"] span')?.textContent),
          tags: isQuote ? ["quote"] : [],
        });
      } catch (error) {}
    });
  }

  function download(profile) {
    const bookmarks = [...collected.values()];
    const payload = {
      profile,
      bookmarks,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const anchor = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob),
      download: \`xport-\${profile.handle}-bookmarks-\${new Date().toISOString().split("T")[0]}.json\`,
    });
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    log(\`✅ Concluído! \${bookmarks.length} bookmarks exportados para @\${profile.handle}.\`);
  }

  const profile = detectProfile();
  window.stopCollector = () => {
    running = false;
    log("Parado manualmente. Baixando o que foi coletado...");
    download(profile);
  };

  log(\`🚀 Iniciado para @\${profile.handle}. Digite stopCollector() para parar.\`);
  extractTweets();

  while (running) {
    await new Promise((resolve) => setTimeout(resolve, SCROLL_DELAY));
    window.scrollBy({ top: SCROLL_AMOUNT, behavior: "smooth" });
    await new Promise((resolve) => setTimeout(resolve, SCROLL_DELAY));
    extractTweets();
    log(\`📚 \${collected.size} bookmarks coletados...\`);

    const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 200;
    if (collected.size === lastCount && atBottom) {
      if (++endRetries >= END_RETRIES) {
        running = false;
        log("🏁 Fim da lista alcançado.");
      }
    } else {
      endRetries = 0;
    }

    lastCount = collected.size;
  }

  download(profile);
})();`;
