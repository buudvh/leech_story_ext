// Địa chỉ Wiki Dịch: ô DOMAIN của Cấu hình tiện ích. wikicv.net / truyenwikidich.net chỉ chuyển hướng sang wikicv.org:
// gọi thẳng wikicv.org để cookie đăng nhập (chép từ trình duyệt "Mở link lỗi") khớp tên miền được gọi.
var BASE_URL = (typeof DOMAIN !== 'undefined' && DOMAIN ? String(DOMAIN) : 'https://wikicv.org').trim().replace(/\/+$/, '');
if (/^https?:\/\/(www\.)?(wikicv\.net|truyenwikidich\.net)$/i.test(BASE_URL)) BASE_URL = 'https://wikicv.org';

var LOGIN_WALL_TEXT = 'Đăng nhập để xem nội dung';
var LOGIN_MESSAGE = 'Wiki Dịch yêu cầu đăng nhập. Bấm "Mở link lỗi", đăng nhập trên trang đó rồi đóng lại để tải lại.';

// Link truyện ⇒ đường dẫn "/truyen/<slug>" trên BASE_URL (bỏ tên miền gốc của link, như trang get-name).
function bookPath(link) {
    var m = /\/truyen\/([^\/?#]+)/.exec(String(link || ''));
    return m ? '/truyen/' + m[1] : null;
}

// HTML ⇒ chữ giữ ngắt dòng (<br>, đóng khối ⇒ xuống dòng), bỏ thẻ, giải vài thực thể hay gặp.
function htmlToText(html) {
    return String(html || '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|li|tr)>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
}

// "ten-truyen-abc" ⇒ "Ten Truyen Abc" (tên dự phòng khi trang không có tiêu đề).
function prettyTitleFromSlug(slug) {
    return String(slug || '').split('-').filter(function (w) { return w; }).map(function (w) {
        return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
}
