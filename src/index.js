// تابع امنیتی برای جلوگیری از حملات XSS
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

export default {
  async fetch(request) {
    const reqUrl = new URL(request.url);
    const targetSite = reqUrl.searchParams.get("url");

    // بخش 2-2: نمایش سایت انتخابی در iframe به همراه دکمه بازگشت
    if (targetSite) {
      let safeUrl = "";
      try { safeUrl = new URL(targetSite).href; } 
      catch (e) { return new Response('آدرس نامعتبر است', { status: 400 }); }

      const html = `
        <!DOCTYPE html>
        <html dir="rtl" lang="fa">
        <head>
          <meta charset="UTF-8">
          <title>مشاهده سایت</title>
          <style>
            body, html { margin: 0; padding: 0; height: 100%; font-family: Tahoma, sans-serif; overflow: hidden; }
            header { background: #005ea2; color: white; padding: 15px; text-align: center; }
            header a { color: white; text-decoration: none; font-weight: bold; font-size: 16px; }
            iframe { width: 100%; height: calc(100vh - 60px); border: none; display: block; }
          </style>
        </head>
        <body>
          <header><a href="/">⬅️ بازگشت به لیست خبرگزاری‌ها</a></header>
          <iframe src="${safeUrl}" title="News Agency"></iframe>
        </body>
        </html>
      `;
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' }});
    }

    // بخش 2-1: دریافت فایل OPML از گیت‌هاب و تولید لیست HTML
    const opmlUrl = 'https://raw.githubusercontent.com/plenaryapp/awesome-rss-feeds/3a7a9e28943d28b8acb6d9197fb168a8be5267f6/countries/without_category/Iran.opml';
    const opmlRes = await fetch(opmlUrl);
    const xml = await opmlRes.text();

    // استخراج داده‌ها با Regular Expression
    const outlines = [...xml.matchAll(/<outline\s+([^>]+)\s*\/?>/g)];
    const feeds = outlines.map(m => {
      const attrs = m[1];
      const text = attrs.match(/text="([^"]+)"/)?.[1] || attrs.match(/title="([^"]+)"/)?.[1];
      const xmlUrl = attrs.match(/xmlUrl="([^"]+)"/)?.[1];
      
      // استخراج دامنه اصلی سایت از روی آدرس RSS
      let origin = "#";
      if (xmlUrl) { try { origin = new URL(xmlUrl).origin; } catch (e) {} }
      return { text, origin };
    }).filter(f => f.text && f.origin !== "#");

    const listHtml = feeds.map(f => `
      <li><a href="/?url=${encodeURIComponent(f.origin)}"><strong>${escapeHtml(f.text)}</strong></a></li>
    `).join("");

    const html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="UTF-8">
        <title>لیست خبرگزاری‌های ایران</title>
        <style>
          body { font-family: Tahoma, sans-serif; background: #f4f4f9; padding: 20px; color: #333; }
          h1 { text-align: center; color: #005ea2; }
          ul { list-style: none; padding: 0; max-width: 800px; margin: 0 auto; }
          li { background: white; margin: 10px 0; padding: 15px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.05); transition: 0.2s; }
          li:hover { transform: translateY(-2px); box-shadow: 0 4px 8px rgba(0,0,0,0.1); }
          a { text-decoration: none; color: #005ea2; display: block; }
        </style>
      </head>
      <body>
        <h1>📰 لیست خبرگزاری‌های ایران</h1>
        <ul>${listHtml}</ul>
      </body>
      </html>
    `;
    
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' }});
  },
};