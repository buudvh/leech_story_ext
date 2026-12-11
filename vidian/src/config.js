// Gốc trang + hàm chung của tiện ích Tiên Hiền Thư Viện (vidian.vn — bài review / tóm tắt / nhân vật truyện + hỏi đáp,
// loại "news" của Tàng Công Các, hợp đồng vbook "News & Forum").
var BASE_URL = 'https://vidian.vn';
var SITE_NAME = 'Tiên Hiền Thư Viện';
var IMAGE_HEADERS = { 'Referer': BASE_URL + '/' };

// Trang dùng đủ kiểu link: "/x", "//vidian.vn/x", "////vidian.vn/x", "https:////vidian.vn/x" ⇒ "https://vidian.vn/x".
// Rỗng / "javascript:" / "data:" ⇒ "".
function absUrl(href) {
    var s = String(href || '').trim().replace(/&amp;/g, '&');
    if (!s || /^(javascript|data|mailto):/i.test(s) || s.charAt(0) === '#') return '';
    var m = /^(?:https?:)?\/{2,}(.*)$/i.exec(s);
    if (m) return 'https://' + m[1];
    if (/^https?:\/\//i.test(s)) return s;
    if (s.charAt(0) !== '/') s = '/' + s;
    return BASE_URL + s;
}

// Phần tử đầu / cuối khớp `selector` trong `scope`, **null khi không có**. Đừng kiểm `select(…).first()` bằng `if (!x)`:
// trong app (JSDom) `first()` / `last()` / `get()` của danh sách rỗng trả một phần tử rỗng (luôn "có"), không trả null.
function firstOf(scope, selector) {
    var els = scope.select(selector);
    return els.size() > 0 ? els.first() : null;
}

function lastOf(scope, selector) {
    var els = scope.select(selector);
    return els.size() > 0 ? els.last() : null;
}

// Tải một trang HTML. Trả { doc } hoặc { error } (Response.error dựng sẵn).
function loadPage(url) {
    var response = fetch(url, { headers: { 'Referer': BASE_URL + '/' } });
    if (!response.ok) return { error: Response.error('HTTP ' + response.status + ' ' + url) };
    return { doc: response.html() };
}

// Link danh sách có số trang ở cuối ("/danh-muc/review/1", "/the-loai/tien-hiep/2/", "/qas/qa/1") ⇒ link trang `n`.
function pageUrl(url, n) {
    var base = absUrl(url).replace(/\/+$/, '');
    return /\/\d+$/.test(base) ? base.replace(/\/\d+$/, '/' + n) : base + '/' + n;
}

// Còn trang sau trang `n` (thanh `.pagination` có link tới số lớn hơn `n`).
function hasPageAfter(doc, n) {
    var found = false;
    doc.select('.pagination a.page-link').forEach(function (a) {
        var m = /\/(\d+)\/?$/.exec(String(a.attr('href') || ''));
        if (m && parseInt(m[1], 10) > n) found = true;
    });
    return found;
}

// Một thẻ bài trong danh sách (danh mục / thể loại / bài mới / tag) ⇒ item tin tức hoặc null.
function articleItem(card) {
    var a = firstOf(card, '.card-title a');
    if (!a) return null;
    var link = absUrl(a.attr('href'));
    var name = cleanText(a.text());
    if (!link || !name || link.indexOf('/chi-tiet/') < 0) return null;
    var img = firstOf(card, 'img.posts-img') || firstOf(card, 'img');
    var description = cleanText(card.select('p.text-muted').text());
    if (!description) {
        card.select('p.card-text').forEach(function (p) {
            if (!description && p.select('.badge').size() === 0) description = cleanText(p.text());
        });
    }
    var genre = firstOf(card, '.badge-success a, .badge-primary a');
    return {
        name: name,
        link: link,
        cover: img ? absUrl(img.attr('src')) : '',
        description: description,
        tag: genre ? cleanText(genre.text()) : '',
        host: BASE_URL
    };
}

// "2026-09-26" (giờ Việt Nam, 0h) ⇒ chuỗi giây epoch; không đọc được ⇒ "".
function toEpochSeconds(text) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(String(text || '').trim());
    if (!m) return '';
    var ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) - 7 * 3600 * 1000;
    return String(Math.floor(ms / 1000));
}

function cleanText(text) {
    return String(text || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function escapeHtml(text) {
    return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Các bình luận / câu trả lời (`.comment-input-block`) của một trang bài / hỏi đáp: tên, cảnh giới, nội dung, giờ, avatar.
function pageComments(doc) {
    var list = [];
    doc.select('.comment-input-block').forEach(function (block) {
        var nameEl = firstOf(block, '.font-weight-bold[title]') || firstOf(block, '.text-truncate');
        var name = nameEl ? cleanText(nameEl.attr('title') || nameEl.text()) : '';
        var content = cleanText(block.select('.card .card-body').text());
        if (!content) return;
        var parent = block.parent();
        var avatar = parent ? firstOf(parent, '.comment-avatar img') : null;
        list.push({
            name: name || 'Thư hữu',
            rank: cleanText(block.select('.card-title.text-capitalize').text()),
            content: content,
            time: cleanText(block.select('.badge-secondary').text()),
            avatar: avatar ? absUrl(avatar.attr('src')) : ''
        });
    });
    return list;
}
