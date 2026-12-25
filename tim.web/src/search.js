// Tìm trên Google; bị chặn thì sang Bing (theo ENGINE). Không vượt captcha: trả `verify` để người đọc tự mở trang.
var MAX_RESULTS = 10;

function execute(input) {
    var query = String(input.query || "").trim();
    if (!query) return Response.error("Thiếu câu cần tìm");
    var engine = localConfig.getItem("ENGINE", "Tự động");
    var verify = null;
    var reasons = [];

    if (engine !== "Bing") {
        var google = searchGoogle(query);
        if (google.results.length > 0) return done("Google", google.results, null);
        verify = google.verify || null;
        reasons.push("Google: " + google.reason);
    }
    if (engine !== "Google") {
        var bing = searchBing(query);
        if (bing.results.length > 0) return done("Bing", bing.results, verify);
        reasons.push("Bing: " + bing.reason);
    }
    if (verify) {
        return Response.success({ text: "Không tìm được. " + reasons.join("; "), verify: verify });
    }
    return Response.error(reasons.join("; "));
}

function done(name, results, verify) {
    var data = { note: name, results: results };
    if (verify) data.verify = verify;
    return Response.success(data);
}

// ---- Google: trang kết quả do JS dựng nên phải mở bằng trình duyệt ẩn.

// Chạy trong trang. Bám vào "link có tiêu đề bên trong", không bám tên lớp vì Google đổi lớp liên tục.
var GOOGLE_PROBE = "(function () {" +
    "var out = { blocked: /\\/sorry\\//.test(location.href) || /^consent\\./.test(location.hostname)" +
    " || !!document.querySelector('#captcha-form, iframe[src*=\"recaptcha\"]'), results: [], done: document.readyState === 'complete' };" +
    "var seen = {};" +
    "var links = document.querySelectorAll('a[href]');" +
    "for (var i = 0; i < links.length; i++) {" +
    "  var a = links[i];" +
    "  var h = a.querySelector('h3, [role=heading]');" +
    "  if (!h) continue;" +
    "  var url = a.href;" +
    "  var wrapped = /^https?:\\/\\/[^\\/]*google\\.[^\\/]+\\/url\\?(?:.*&)?(?:q|url)=([^&]+)/.exec(url);" +
    "  if (wrapped) { try { url = decodeURIComponent(wrapped[1]); } catch (e) {} }" +
    "  if (!/^https?:/.test(url) || /^https?:\\/\\/([^\\/]*\\.)?(google\\.[a-z.]+|gstatic\\.com)\\//.test(url)) continue;" +
    "  var key = url.split('#')[0];" +
    "  if (seen[key]) continue;" +
    "  var title = (h.innerText || h.textContent || '').trim();" +
    "  if (!title) continue;" +
    "  seen[key] = true;" +
    "  var box = a, text = '';" +
    "  for (var up = 0; up < 6 && box.parentElement; up++) {" +
    "    box = box.parentElement;" +
    "    if (box.querySelectorAll('h3, [role=heading]').length > 1) break;" +
    "    text = (box.innerText || '').trim();" +
    "  }" +
    "  var head = (a.innerText || '').trim();" +
    "  if (head && text.indexOf(head) === 0) text = text.substring(head.length);" +
    "  out.results.push({ title: title, url: key, summary: text.replace(/\\s+/g, ' ').trim().substring(0, 300) });" +
    "}" +
    "return JSON.stringify(out);" +
    "})()";

function searchGoogle(query) {
    var url = "https://www.google.com/search?hl=vi&num=10&q=" + encodeURIComponent(query);
    var browser = Engine.newBrowser();
    try {
        browser.launch(url, 12000);
        var page = null;
        // Kết quả có thể hiện sau khi trang báo tải xong.
        for (var i = 0; i < 8; i++) {
            page = readProbe(browser);
            if (page && (page.blocked || page.results.length > 0)) break;
            sleep(500);
        }
        if (!page) return { results: [], reason: "không mở được trang" };
        if (page.blocked) {
            return {
                results: [], reason: "đang đòi xác minh",
                verify: {
                    title: "Google đang đòi xác minh",
                    text: "Mở Google, bấm qua phần xác minh rồi quay lại đây tìm lại.",
                    button: "Mở Google", url: url
                }
            };
        }
        if (page.results.length === 0) return { results: [], reason: "không có kết quả" };
        return { results: page.results.slice(0, MAX_RESULTS) };
    } finally {
        browser.close();
    }
}

function readProbe(browser) {
    try {
        return JSON.parse(browser.callJs(GOOGLE_PROBE, 3000));
    } catch (e) {
        return null;
    }
}

// ---- Bing

function searchBing(query) {
    var url = "https://www.bing.com/search?q=" + encodeURIComponent(query);
    var res = fetch(url, { headers: { "Accept-Language": "vi-VN,vi;q=0.9,zh-CN;q=0.8,en;q=0.7" }, timeout: 12000 });
    var found = res.ok ? parseBing(res.html()) : [];
    var kept = relevant(found, query);
    if (kept.length > 0) return { results: kept };

    // Bing trả kết quả lạc đề cho thứ nó nghi là máy; mở như trình duyệt thật thì thường đúng.
    var browser = Engine.newBrowser();
    try {
        var opened = parseBing(browser.launch(url, 12000));
        if (opened.length > 0) found = opened;
        kept = relevant(opened, query);
    } finally {
        browser.close();
    }
    if (kept.length > 0) return { results: kept };
    if (found.length > 0) return { results: [], reason: "trả kết quả không liên quan" };
    return { results: [], reason: res.ok ? "không có kết quả" : "HTTP " + res.status };
}

function parseBing(doc) {
    var results = [];
    var seen = {};
    doc.select("li.b_algo").forEach(function (item) {
        var heading = item.select("h2").first();
        var title = heading.text().trim();
        var href = item.select("h2 a").attr("href") || item.select(".b_algoheader a").attr("href");
        // Bản di động bọc h2 trong thẻ a.
        if (!href && title) {
            var parent = heading.parent();
            href = parent ? parent.attr("href") : "";
        }
        var url = unwrapBing(href);
        if (!title || !/^https?:\/\//.test(url) || seen[url]) return;
        seen[url] = true;
        item.select("h2, .b_tpcn, .b_attribution, style, script").remove();
        var summary = item.select(".b_caption p, p").first().text() || item.text();
        results.push({ title: title, url: url, summary: summary.replace(/\s+/g, " ").trim().substring(0, 300) });
    });
    return results.slice(0, MAX_RESULTS);
}

// https://www.bing.com/ck/a?…&u=a1<base64url của link thật>&…
function unwrapBing(href) {
    var match = /^https?:\/\/(?:www\.)?bing\.com\/ck\/a\?.*?[?&]u=a1([^&]+)/.exec(href || "");
    if (!match) return href || "";
    try {
        var text = match[1].replace(/-/g, "+").replace(/_/g, "/");
        while (text.length % 4) text += "=";
        return Crypto.base64Decode(text);
    } catch (e) {
        return "";
    }
}

// Chỉ giữ kết quả có ít nhất một từ của câu tìm.
function relevant(results, query) {
    var terms = searchTerms(query);
    if (terms.length === 0) return results;
    return results.filter(function (item) {
        var url = item.url;
        try { url = decodeURIComponent(url); } catch (e) {}
        var text = plain(item.title + " " + item.summary + " " + url);
        return terms.some(function (term) { return text.indexOf(term) >= 0; });
    });
}

function searchTerms(query) {
    var text = plain(query.replace(/(^|\s)-?(site|inurl|intitle|filetype):\S+/gi, " "));
    var terms = [];
    (text.match(/[a-z0-9]{3,}/g) || []).forEach(function (word) { terms.push(word); });
    // Chữ Hán không có dấu cách: lấy từng cặp chữ.
    (text.match(/[\u3400-\u9fff]+/g) || []).forEach(function (run) {
        if (run.length === 1) terms.push(run);
        for (var i = 0; i + 1 < run.length; i++) terms.push(run.substring(i, i + 2));
    });
    return terms;
}

function plain(text) {
    return String(text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
}
