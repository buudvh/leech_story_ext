// Địa chỉ SangTacViet: ô DOMAIN của Cấu hình tiện ích (app tiêm thành biến toàn cục). Để trống ⇒ dùng tên miền của link
// truyện được dán (name.js), tìm kiếm thì lùi về địa chỉ mặc định.
var DEFAULT_HOST = 'http://14.225.254.182';
var STV_HOST = (typeof DOMAIN !== 'undefined' && DOMAIN ? String(DOMAIN) : '').trim().replace(/\/+$/, '');

// Gốc dùng cho một link: ô DOMAIN nếu có, không thì origin của link, không nữa thì mặc định.
function stvBase(link) {
    if (STV_HOST) return STV_HOST;
    var m = /^(https?:\/\/[^\/?#]+)/i.exec(String(link || ''));
    return m ? m[1] : DEFAULT_HOST;
}

// "/truyen/<host>/1/<bookid>/" (có hoặc không có gốc) ⇒ { host, bookid }; không khớp ⇒ null.
function parseBookPath(link) {
    var m = /\/truyen\/([^\/?#]+)\/[^\/?#]+\/([^\/?#]+)/.exec(String(link || ''));
    return m ? { host: m[1], bookid: m[2] } : null;
}

// HTML một khối ⇒ chữ giữ ngắt dòng (<br>, đóng khối ⇒ xuống dòng), bỏ thẻ, giải vài thực thể hay gặp.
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
