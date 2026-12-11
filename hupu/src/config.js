// Gốc trang + hàm chung của tiện ích 虎扑社区 (bbs.hupu.com — diễn đàn Trung Quốc, loại "forum" của Tàng Công Các; app tự dịch
// chữ Trung). Trang bản máy tính dựng bằng Next.js: chủ đề lấy từ `__NEXT_DATA__`, kết quả tìm kiếm từ `window.$$data`,
// danh sách box / chủ đề đọc từ HTML.
var BASE_URL = 'https://bbs.hupu.com';
var SITE_NAME = '虎扑';
var IMAGE_HEADERS = { 'Referer': BASE_URL + '/' };
// Trang bản máy tính có đủ thanh bên (các khu + box) và phân trang theo đường dẫn; bản điện thoại thì không.
var DESKTOP_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
    'Referer': BASE_URL + '/'
};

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

// "/love", "//x", "https://…" ⇒ tuyệt đối theo BASE_URL; rỗng / "javascript:" / "data:" ⇒ "".
function absUrl(href) {
    var s = String(href || '').trim().replace(/&amp;/g, '&');
    if (!s || /^(javascript|data|mailto):/i.test(s) || s.charAt(0) === '#') return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (s.indexOf('//') === 0) return 'https:' + s;
    if (s.charAt(0) !== '/') s = '/' + s;
    return BASE_URL + s;
}

// Link chủ đề bất kỳ (bbs.hupu.com/<tid>.html, <tid>-<trang>.html, m.hupu.com/bbs/<tid>.html…) ⇒ tid; không có ⇒ "".
function threadId(url) {
    var m = /(?:^|\/)(\d{6,})(?:[-_]\d+)?\.html/.exec(String(url || ''));
    return m ? m[1] : '';
}

function threadUrl(tid) {
    return BASE_URL + '/' + tid + '.html';
}

// Tải trang (bản máy tính). Trả { text } hoặc { error } (Response.error dựng sẵn).
function loadText(url) {
    var response = fetch(url, { headers: DESKTOP_HEADERS });
    if (!response.ok) return { error: Response.error('HTTP ' + response.status + ' ' + url) };
    return { text: String(response.text() || '') };
}

// Đối tượng JSON bắt đầu ở `start` trong `text` (đếm ngoặc, bỏ qua ngoặc trong chuỗi) — `window.$$data={…};` có thể còn
// lệnh khác phía sau nên không `JSON.parse` cả đoạn được. Lỗi ⇒ null.
function jsonObjectAt(text, start) {
    var depth = 0, inString = false, escaped = false;
    for (var i = start; i < text.length; i++) {
        var c = text.charAt(i);
        if (inString) {
            if (escaped) escaped = false;
            else if (c === '\\') escaped = true;
            else if (c === '"') inString = false;
        } else if (c === '"') {
            inString = true;
        } else if (c === '{') {
            depth++;
        } else if (c === '}') {
            depth--;
            if (depth === 0) {
                try {
                    return JSON.parse(text.substring(start, i + 1));
                } catch (e) {
                    return null;
                }
            }
        }
    }
    return null;
}

// `pageProps` của `__NEXT_DATA__`; không có ⇒ null.
function nextPageProps(text) {
    var m = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(text);
    if (!m) return null;
    try {
        var data = JSON.parse(m[1]);
        return data && data.props ? data.props.pageProps : null;
    } catch (e) {
        return null;
    }
}

// Các khu + box ở thanh bên (trang nào của bản máy tính cũng có): [{ title, boards: [{ name, link, heat }] }].
function navGroups(doc) {
    var groups = [];
    doc.select('.hu-pc-navigation-topic-type-item').forEach(function (item) {
        var head = firstOf(item, 'a.hu-pc-navigation-topic-type-title');
        if (!head) return;
        var title = cleanText(head.text());
        var boards = [];
        var seen = {};
        item.select('a.topic-item').forEach(function (a) {
            var link = absUrl(a.attr('href'));
            var name = cleanText(a.select('.topic-item-name').text());
            if (!link || !name || seen[link]) return;
            seen[link] = true;
            boards.push({ name: name, link: link, heat: cleanText(a.select('.topic-item-heat').text()) });
        });
        if (title && boards.length) groups.push({ title: title, boards: boards });
    });
    // Đưa các khu giải trí lên đầu.
    var order = ['步行街', '影视娱乐', '游戏', '数码', '汽车'];
    groups.sort(function (a, b) {
        var ia = order.indexOf(a.title), ib = order.indexOf(b.title);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return groups;
}

// Link box + số trang ⇒ link trang đó ("/love" ⇒ "/love-2").
function boardPageUrl(url, n) {
    var base = absUrl(url).replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/-\d+$/, '');
    return n > 1 ? base + '-' + n : base;
}

// Tên + nhãn hot (chủ đề "亮" — có biểu tượng bóng đèn) cho tên chủ đề trong danh sách.
function threadName(title, hot) {
    return (hot ? '<tag bg="#c01e2f" color="#ffffff">热</tag> ' : '') + escapeHtml(title);
}

function cleanText(text) {
    return String(text || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function escapeHtml(text) {
    return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Bỏ thẻ HTML (tiêu đề tìm kiếm có `<font>` tô từ khoá).
function stripTags(html) {
    return cleanText(String(html || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
}
