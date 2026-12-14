const siteUrl = "https://resultsbreakthrough.com";

function getIndexNowKey() {
  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key) {
    throw new Error("INDEXNOW_KEY is required to submit URLs to IndexNow");
  }
  if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
    throw new Error("INDEXNOW_KEY must be 8-128 letters, numbers, or hyphens");
  }
  return key;
}

async function main() {
  const key = getIndexNowKey();
  const sitemapUrl = `${siteUrl}/sitemap.xml`;
  const sitemap = await fetch(sitemapUrl).then((response) => {
    if (!response.ok) throw new Error(`Could not fetch ${sitemapUrl}: ${response.status}`);
    return response.text();
  });
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  if (!urls.length) throw new Error(`No URLs found in ${sitemapUrl}`);

  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(siteUrl).hostname,
      key,
      keyLocation: `${siteUrl}/${key}.txt`,
      urlList: urls,
    }),
  });

  if (!response.ok && response.status !== 202) {
    throw new Error(`IndexNow returned ${response.status}: ${await response.text()}`);
  }
  console.log(`Submitted ${urls.length} URLs to IndexNow for ${siteUrl}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
