load('libs.js');
load('config.js');

// Trang tìm kiếm chỉ nhận form POST rồi chuyển hướng sang /search/<mã>/<trang>.html, nên trang đầu
// phải gửi form bằng trình duyệt ẩn; các trang sau tải thẳng theo đường dẫn đó.
var SEARCH_PATH = /\/search\/(\d+)\/(\d+)\.html/;
var BOOK_PATH = /shuhaige\.net\/(?:shu_)?(\d+)(?:\.html|\/)?(?:[?#].*)?$/;

function execute(key, page) {
    var url = "";
    try {
        var doc = null;
        if (page && SEARCH_PATH.test(page)) {
            url = page.mayBeFillHost(BASE_URL);
        } else {
            var found = submitSearch(key) || proxySearch(key);
            if (!found) return Response.error("Không gửi được form tìm kiếm của shuhaige.net");
            url = found.url;
            doc = found.doc;
        }

        // Chỉ có một kết quả thì trang có thể mở thẳng trang truyện
        var book = url.match(BOOK_PATH);
        if (book) return Response.success(singleBook(book[1], doc));

        // Ưu tiên bản PC (đủ bìa + giới thiệu), hỏng thì đọc trang mà trình duyệt ẩn đang mở
        var path = url.match(SEARCH_PATH);
        var response = crawler.get(BASE_URL.rtrim('/') + path[0]);
        var data = [];
        if (response.ok) {
            var pcDoc = response.html();
            data = parseBooks(pcDoc);
            if (data.length || !doc) doc = pcDoc;
        }
        if (!data.length && doc) data = parseBooks(doc);
        if (!data.length) {
            return Response.error(response.ok ? `Không tìm thấy truyện nào (${url})` : `HTTP ${response.status} ${url}`);
        }

        return Response.success(data, nextPage(doc, path[1], parseInt(path[2], 10)));
    } catch (error) {
        return Response.error(`Url ${url} \nMessage: ${error.message}`);
    }
}

function parseBooks(doc) {
    var data = [];
    // Bản PC
    doc.select("#sitembox dl").forEach(function (e) {
        var a = e.select("dd:nth-child(2) h3 a").first();
        addBook(data, a, e.select("dt a img").first().attr("src"),
            e.select("dd:nth-child(3) span:nth-child(1)").first().text() + "\n" + e.select("dd.book_des").first().text());
    });
    if (data.length) return data;

    // Bản mobile (cùng khung với trang thể loại)
    doc.select("ul li").forEach(function (e) {
        var a = e.select(".bookname a").first();
        addBook(data, a, e.select("a img").first().attr("src"),
            e.select("p:nth-child(3) a").first().text() + "\n" + e.select(".intro").first().text());
    });
    return data;
}

function addBook(data, a, cover, description) {
    var link = a.attr("href");
    var name = a.text();
    if (!link || !name) return;
    data.push({
        name: name,
        link: link,
        cover: cover || DEFAULT_COVER,
        description: description.trim(),
        host: BASE_URL
    });
}

function singleBook(bookId, doc) {
    var name = "";
    var cover = "";
    if (doc) {
        name = doc.select("#info div.main div.detail p.name strong").text();
        cover = doc.select("#info div.main div.detail img").first().attr("src");
    }
    return [{
        name: name || bookId,
        link: `/shu_${bookId}.html`,
        cover: cover || DEFAULT_COVER,
        host: BASE_URL
    }];
}

// Còn trang sau khi trong trang có link tới số trang lớn hơn của cùng mã tìm kiếm
function nextPage(doc, searchId, current) {
    var hasNext = false;
    doc.select("a").forEach(function (a) {
        var m = (a.attr("href") || "").match(SEARCH_PATH);
        if (m && m[1] === searchId && parseInt(m[2], 10) > current) hasNext = true;
    });
    return hasNext ? `/search/${searchId}/${current + 1}.html` : null;
}

function submitSearch(key) {
    var pages = [MOBILE_URL.rtrim('/') + "/search.html", MOBILE_URL.rtrim('/') + "/"];
    for (var i = 0; i < pages.length; i++) {
        var browser = Engine.newBrowser();
        try {
            browser.launch(pages[i], 15000);
            // setTimeout: trả chuỗi về trước rồi mới chuyển trang
            var state = browser.callJs(`(function () {
                var input = document.querySelector('input[name="searchkey"]');
                if (!input) return 'missing';
                input.value = ${JSON.stringify(String(key))};
                var form = input.form;
                if (form) form.target = '_self';
                var button = (form || document).querySelector('button.layui-btn, button[type="submit"], input[type="submit"], button');
                setTimeout(function () {
                    if (button) button.click();
                    else if (form) form.submit();
                }, 50);
                return 'sent';
            })()`, 3000);
            if (state !== 'sent') continue;

            browser.waitUrl([
                "https?://[^/]+/search/\\d+/\\d+\\.html.*",
                "https?://[^/]+/shu_\\d+\\.html.*"
            ], 12000);
            // Chờ trang kết quả tải xong rồi mới đọc HTML
            var url = "";
            for (var n = 0; n < 10; n++) {
                var info = String(browser.callJs("document.readyState + '|' + location.href", 1000) || "");
                var href = info.slice(info.indexOf("|") + 1);
                if (SEARCH_PATH.test(href) || BOOK_PATH.test(href)) {
                    url = href;
                    if (info.indexOf("loading") !== 0) break;
                }
                sleep(300);
            }
            if (url) return { url: url, doc: browser.html() };
        } catch (error) {
            console.log("shuhaige search: " + error.message);
        } finally {
            browser.close();
        }
    }
    return null;
}

// Dự phòng: máy chủ trung gian trả về địa chỉ trang kết quả
function proxySearch(key) {
    try {
        var response = fetch(`https://read-web.onrender.com/api/proxy-shuhai?key=${encodeURIComponent(key)}`, { timeout: 15000 });
        if (!response.ok) return null;
        var url = String(response.json().data || "");
        return SEARCH_PATH.test(url) || BOOK_PATH.test(url) ? { url: url, doc: null } : null;
    } catch (error) {
        return null;
    }
}
