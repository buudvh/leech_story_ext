// Gốc trang + header chung của tiện ích VnExpress (mẫu loại "news" cho Tàng Công Các — hợp đồng vbook "News & Forum").
var BASE_URL = 'https://vnexpress.net';
var SEARCH_URL = 'https://timkiem.vnexpress.net/';
var COMMENT_URL = 'https://usi-saas.vnexpress.net/index/get';
var IMAGE_HEADERS = { 'Referer': BASE_URL + '/' };

// Ảnh của một khối (bài trong danh sách / hình trong bài): VnExpress tải lười — `src` thường là GIF 1×1 `data:`, ảnh thật
// nằm ở `data-src` hoặc `data-srcset` / `srcset` của `<source>` (lấy URL đầu, bỏ phần "1x"). Không có ⇒ "".
function pickImage(el) {
    var candidates = [];
    el.select('img').forEach(function (img) {
        candidates.push(img.attr('data-src'));
        candidates.push(img.attr('src'));
    });
    el.select('source').forEach(function (s) {
        candidates.push(s.attr('data-srcset'));
        candidates.push(s.attr('srcset'));
    });
    for (var i = 0; i < candidates.length; i++) {
        var url = String(candidates[i] || '').trim().split(/\s+/)[0];
        if (url && url.indexOf('data:') !== 0) return url.replace(/&amp;/g, '&');
    }
    return '';
}

// Bài của VnExpress (vnexpress.net/<tên>-<số>.html); video.vnexpress.net, podcast, e.vnexpress… có bố cục khác ⇒ bỏ.
function isArticleLink(link) {
    return /^https?:\/\/(www\.)?vnexpress\.net\/[^?#]*-\d+(-[a-z0-9-]+)?\.html/i.test(String(link || ''));
}

// Một `article.item-news` ⇒ item tin tức (`name, link, cover, description, time, host`); không phải bài ⇒ null.
function newsItem(e) {
    var a = e.select('.title-news a').first();
    if (!a) return null;
    var link = a.attr('href');
    if (!isArticleLink(link)) return null;
    var name = (a.attr('title') || a.text() || '').trim();
    if (!name) return null;
    var item = {
        name: name,
        link: link,
        cover: pickImage(e),
        description: e.select('.description').text().trim(),
        host: BASE_URL
    };
    // Trang tìm kiếm có `data-publishtime` (giây epoch); trang chuyên mục chỉ bài đầu có `datetime` ("YYYY-MM-DD HH:mm:ss").
    var publish = e.attr('data-publishtime');
    if (publish) {
        item.time = publish;
    } else {
        var dt = e.select('[datetime]').attr('datetime');
        var seconds = toEpochSeconds(dt);
        if (seconds) item.time = seconds;
    }
    return item;
}

// "2026-12-10 15:02:29" / "2026-12-10T15:02:29+07:00" (giờ Việt Nam) ⇒ chuỗi giây epoch; không đọc được ⇒ "".
function toEpochSeconds(text) {
    var m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(text || '').trim());
    if (!m) return '';
    var ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) - 7 * 3600 * 1000;
    return String(Math.floor(ms / 1000));
}

// Escape cho chữ chèn vào HTML tự dựng.
function escapeHtml(text) {
    return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
