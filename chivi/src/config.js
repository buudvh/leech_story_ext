// Gốc trang + hàm chung của tiện ích Chivi (www.chivi.app). Trang là SvelteKit, dữ liệu lấy thẳng từ API JSON:
//   /_wn/wnbooks  truyện dài (máy dịch), mã truyện là chữ + số      ⇒ link /wn/books/<mã>
//   /_vt/vtbooks  truyện thành viên dịch sẵn, mã truyện là số       ⇒ link /uc/trans/<mã>
//   /_zc/chaps    mục lục truyện dài, /_zv/chaps mở chương, /_zt/tran-data lấy bản dịch
var BASE_URL = 'https://www.chivi.app';
var PAGE_SIZE = 16;

function cleanText(text) {
    return String(text || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function escapeHtml(text) {
    return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Tải một đường API. Trả { data } hoặc { error } (Response.error dựng sẵn).
function loadJson(path, timeout) {
    var res = fetch(BASE_URL + path, {
        headers: { 'Accept': 'application/json', 'Referer': BASE_URL + '/' },
        timeout: timeout || 20000
    });
    if (!res.ok) {
        var hint = res.status === 401 || res.status === 403
            ? ' — trang đang chặn hoặc cần đăng nhập, mở chivi.app trong app, đăng nhập rồi thử lại'
            : '';
        return { error: Response.error('HTTP ' + res.status + hint + ' (' + path + ')') };
    }
    var text = String(res.text() || '').trim();
    try {
        return { data: JSON.parse(text) };
    } catch (e) {
        // Trang xác minh Cloudflare hoặc trang lỗi HTML trả mã 200.
        return { error: Response.error('Chivi không trả dữ liệu (có thể đang xác minh trình duyệt), mở chivi.app trong app rồi thử lại (' + path + ')') };
    }
}

// Link truyện hoặc link chương ⇒ { kind: 'wn' | 'vt', id }.
function parseBook(url) {
    var s = String(url || '');
    var m = /\/uc\/trans\/(\d+)/.exec(s);
    if (m) return { kind: 'vt', id: m[1] };
    m = /\/(?:wn|rd)\/books\/([A-Za-z0-9]+)/.exec(s);
    return m ? { kind: 'wn', id: m[1] } : null;
}

function wnItem(book) {
    var info = [book.author_cl, (book.chap_count || 0) + ' chương', book.voters > 0 ? '★ ' + book.rating : ''];
    return {
        name: cleanText(book.btitle_cl),
        link: BASE_URL + '/wn/books/' + book.wn_id,
        cover: (book.covers || [])[0] || '',
        author: cleanText(book.author_cl),
        description: info.filter(function (s) { return s; }).join(' · '),
        tag: cleanText(book.genre_cl),
        host: BASE_URL
    };
}

// Bìa "i0.wp.com/cdn.chivi.app/…" và "i0.wp.com/cdn.cwndb.app/…" bị máy chủ ảnh từ chối (403) ⇒ gọi thẳng máy chủ gốc.
function vtCover(url) {
    return String(url || '').replace(/^https?:\/\/i0\.wp\.com\/(cdn\.(?:chivi|cwndb)\.app\/)/, 'https://$1');
}

function vtItem(book) {
    var info = [book.author_vi, (book.chap_count || 0) + ' chương', book.uname ? 'dịch: ' + book.uname : ''];
    return {
        name: cleanText(book.btitle_vi),
        link: BASE_URL + '/uc/trans/' + book.vb_id,
        cover: vtCover(book.cover_og),
        author: cleanText(book.author_vi),
        description: info.filter(function (s) { return s; }).join(' · '),
        tag: cleanText(book.genre_vi),
        host: BASE_URL
    };
}

// Một trang danh sách. `input` = "wn?<tham số>" hoặc "vt?<tham số>". Trang trả dư một mục khi còn trang kế.
function listPage(input, page) {
    var n = parseInt(page, 10) || 1;
    var isVt = String(input).indexOf('vt?') === 0;
    var query = String(input).replace(/^(wn|vt)\?/, '');
    var path = (isVt ? '/_vt/vtbooks' : '/_wn/wnbooks') + '?lm=' + PAGE_SIZE + '&pg=' + n + (query ? '&' + query : '') + (isVt ? '' : '&_l=vi');
    var result = loadJson(path);
    if (result.error) return { error: result.error };
    var books = result.data || [];
    return {
        items: books.slice(0, PAGE_SIZE).map(isVt ? vtItem : wnItem).filter(function (item) { return item.name; }),
        next: books.length >= PAGE_SIZE ? String(n + 1) : null
    };
}

// Mã lỗi trong thân JSON của API chương ⇒ câu giải thích.
function chapterError(code, task) {
    if (code === 403) return 'Chưa đăng nhập Chivi hoặc tài khoản chưa đủ quyền xem chương này (nút mở trang đăng nhập ở phần cấu hình tiện ích)';
    if (code === 414) return 'Chivi chưa có nội dung chương này';
    if (code === 413 || code === 415) {
        if (task && (task.failed_stage === 'tran' || task.failed_stage === 'edit')) {
            return 'Hết hạn mức dịch miễn phí của tài khoản Chivi cho máy dịch đang chọn: chờ hạn mức làm mới, đổi máy dịch, hoặc nạp vcoin';
        }
        return 'Chương này cần vcoin để mở khoá, tài khoản Chivi không đủ vcoin';
    }
    return 'Chivi báo lỗi ' + code;
}
