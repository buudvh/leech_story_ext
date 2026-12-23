// Gốc trang + hàm chung của tiện ích Truyện Dịch AI (truyendichai.top).
var BASE_URL = 'https://truyendichai.top';

// Link trong trang có khi còn chữ có dấu / dấu cách ("/tac-gia/Thiên Ngoại Có Sơn") ⇒ link tuyệt đối đã mã hoá.
function absUrl(href) {
    var s = String(href || '').trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = BASE_URL + (s.charAt(0) === '/' ? '' : '/') + s;
    return s.indexOf('%') >= 0 ? s : encodeURI(s);
}

// Link truyện hoặc link chương ("/<slug>/<vị trí>/chuong-<số>") ⇒ slug của truyện.
function storySlug(url) {
    var m = /truyendichai\.top\/([^\/?#]+)/i.exec(String(url || ''));
    return m ? m[1] : '';
}

function cleanText(text) {
    return String(text || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

// Tải một trang HTML. Trả { doc } hoặc { error } (Response.error dựng sẵn).
// Trang "Truyện bị xóa…" của site vẫn trả mã 200 nên phải nhận bằng khối `.error-content`.
function loadPage(url) {
    var res = fetch(url);
    if (!res.ok) return { error: Response.error('HTTP ' + res.status + ' ' + url) };
    var doc = res.html();
    var message = cleanText(doc.select('.error-content h1').text());
    if (message) return { error: Response.error(message) };
    return { doc: doc };
}

// Danh sách truyện: mọi trang (danh mục, nhãn, tác giả, tìm kiếm, truyện liên quan) dùng chung thẻ `.single-trending-work`.
// Thẻ đầu trang chi tiết là chính truyện đó, không có `h3 a.work-title` nên tự bị bỏ.
function storyItems(doc) {
    var data = [];
    doc.select('.single-trending-work').forEach(function (card) {
        var a = card.select('h3 a.work-title').first();
        var name = cleanText(a.text());
        var link = absUrl(a.attr('href'));
        if (!name || !link) return;
        var author = cleanText(card.select('.work-tag--author').text());
        var chapters = cleanText(card.select('.work-stat:has(.ti-list)').text());
        var info = [author, chapters ? chapters + ' chương' : '', cleanText(card.select('.work-stage-badge').text())];
        data.push({
            name: name,
            link: link,
            cover: card.select('img.work-thumb').first().attr('src'),
            author: author,
            description: info.filter(function (s) { return s; }).join(' · '),
            tag: cleanText(card.select('.work-tag--cat').first().text()),
            host: BASE_URL
        });
    });
    return data;
}

// Một trang danh sách; nút "Trang sau" chỉ là link khi còn trang kế.
function listPage(url, page) {
    var n = parseInt(page, 10) || 1;
    var target = absUrl(url);
    if (n > 1) target += (target.indexOf('?') < 0 ? '?' : '&') + 'page=' + n;
    var result = loadPage(target);
    if (result.error) return result.error;
    var hasNext = result.doc.select('.pagination a[aria-label="Trang sau"]').size() > 0;
    return Response.success(storyItems(result.doc), hasNext ? String(n + 1) : null);
}
