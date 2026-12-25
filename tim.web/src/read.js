// Đọc chữ của một trang (chỉ đọc) và gom link trong trang; app tự lọc ra link truyện mà tiện ích đã cài mở được.
var MIN_TEXT = 200;
var MAX_LINKS = 60;

function execute(input) {
    var page = input.page || {};
    if (!page.url) return Response.error("Thiếu trang cần đọc");

    var res = fetch(page.url, { timeout: 15000 });
    var best = res.ok ? parse(res.html(), page.url) : null;
    // Trang dựng nội dung bằng JS thì bản tải thẳng gần như trống.
    if (!best || best.text.length < MIN_TEXT) {
        var browser = Engine.newBrowser();
        try {
            var opened = parse(browser.launch(page.url, 15000), page.url);
            if (!best || opened.text.length > best.text.length) best = opened;
            if (best.text.length < MIN_TEXT) {
                sleep(2000);
                opened = parse(browser.html(), page.url);
                if (opened.text.length > best.text.length) best = opened;
            }
        } finally {
            browser.close();
        }
    }
    if (!best.text) return Response.error(res.ok ? "Trang không có chữ" : "HTTP " + res.status);
    return Response.success({
        text: (best.title ? best.title + "\n\n" : "") + best.text,
        books: best.books
    });
}

function parse(doc, base) {
    var title = doc.title() || "";
    // Lấy link trước khi bỏ khung trang.
    var books = collectLinks(doc, base);
    doc.select("script, style, noscript, svg, iframe, form, nav, header, footer, aside").remove();
    var body = doc.select("body");
    var html = (body.size() > 0 ? body.html() : doc.html())
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/\s+/g, " ")
        .replace(/<\/(a|td|th)>/gi, "$& ")
        .replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6]|\/dd|\/dt|\/section|\/article|\/blockquote)\b[^>]*>/gi, "\u0001");
    var text = Html.parse(html).text()
        .split("\u0001")
        .map(function (line) { return line.replace(/\s+/g, " ").trim(); })
        .filter(function (line) { return line.length > 0; })
        .join("\n");
    return { title: title.trim(), text: text, books: books };
}

function collectLinks(doc, base) {
    var titles = {};
    var order = [];
    doc.select("a[href]").forEach(function (a) {
        var url = absolute(a.attr("href"), base);
        var title = (a.text() || a.attr("title") || a.select("img").attr("alt") || "").replace(/\s+/g, " ").trim();
        if (!url || title.length < 2 || title.length > 80 || isChapter(title)) return;
        if (!titles[url]) {
            titles[url] = title;
            order.push(url);
        } else if (title.length > titles[url].length && titles[url].length < 4) {
            titles[url] = title;
        }
    });
    // Link nhiều chữ số thường là trang truyện; menu của trang thì không. Ưu tiên chúng khi trang quá nhiều link.
    order.sort(function (a, b) { return (/\d{3,}/.test(b) ? 1 : 0) - (/\d{3,}/.test(a) ? 1 : 0); });
    return order.slice(0, MAX_LINKS).map(function (url) { return { title: titles[url], link: url }; });
}

function isChapter(title) {
    return /第\s*[0-9零一二三四五六七八九十百千两]+\s*[章节回卷]|(chương|chapter|chap)\s*\d+/i.test(title);
}

function absolute(href, base) {
    href = String(href || "").trim();
    if (/^https?:\/\//i.test(href)) return href.split("#")[0];
    if (!href || /^(#|[a-z][a-z0-9+.-]*:)/i.test(href)) return "";
    var parts = /^(https?:)\/\/([^\/?#]+)([^?#]*)/i.exec(base);
    if (!parts) return "";
    href = href.split("#")[0];
    if (href.indexOf("//") === 0) return parts[1] + href;
    var root = parts[1] + "//" + parts[2];
    if (href.charAt(0) === "/") return root + href;
    if (href.charAt(0) === "?") return root + parts[3] + href;
    return root + parts[3].replace(/[^\/]*$/, "") .replace(/^$/, "/") + href.replace(/^\.\//, "");
}
