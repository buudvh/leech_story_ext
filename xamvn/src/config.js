// Gốc trang + hàm dùng chung của tiện ích XamVN (diễn đàn XenForo 2.3, loại "forum" cho Tàng Công Các).
// XamVN hay đổi tên miền (xamvn.help, xamvn.link…) ⇒ chỉ cần sửa BASE_URL; link đã lưu ở tên miền cũ tự đổi sang tên
// miền này (`threadBase`).
var BASE_URL = 'https://xamvn.help';
var IMAGE_HEADERS = { 'Referer': BASE_URL + '/' };

// Màu nhãn tiền tố của XenForo (`span.label label--<màu>`) ⇒ `<tag bg color>` trong tên chủ đề.
var LABEL_COLORS = {
    red: ['#E53935', '#FFFFFF'], orange: ['#FB8C00', '#FFFFFF'], yellow: ['#FDD835', '#000000'],
    green: ['#43A047', '#FFFFFF'], olive: ['#808000', '#FFFFFF'], lightGreen: ['#8BC34A', '#000000'],
    blue: ['#1E88E5', '#FFFFFF'], royalBlue: ['#4169E1', '#FFFFFF'], skyBlue: ['#4FC3F7', '#000000'],
    gray: ['#757575', '#FFFFFF'], silver: ['#BDBDBD', '#000000'], primary: ['#2577B1', '#FFFFFF'],
    accent: ['#F57C00', '#FFFFFF']
};

// Link tương đối của site ⇒ tuyệt đối. Rỗng / `data:` ⇒ "".
function absUrl(href) {
    var value = String(href || '').trim().replace(/&amp;/g, '&');
    if (!value || value.indexOf('data:') === 0) return '';
    if (/^https?:\/\//i.test(value)) return value;
    if (value.indexOf('//') === 0) return 'https:' + value;
    return BASE_URL + (value.charAt(0) === '/' ? '' : '/') + value;
}

// Link chủ đề (mọi tên miền xamvn, có / không slug, kèm `page-N`, `post-N`, `latest`, `#…`) ⇒ "BASE/threads/<id>/".
function threadBase(url) {
    var m = /\/threads\/(?:[^\/?#]*\.)?(\d+)(?:[\/?#]|$)/.exec(String(url || ''));
    return m ? BASE_URL + '/threads/' + m[1] + '/' : '';
}

// Giờ của thẻ `<time data-timestamp>` (giây epoch) ⇒ chuỗi; không có ⇒ "".
function timestampOf(el) {
    return el ? String(el.attr('data-timestamp') || '').trim() : '';
}

// Escape cho chữ chèn vào HTML tự dựng.
function escapeHtml(text) {
    return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Tên chủ đề: app gỡ lại `&` `<` `>` khi tách nhãn `<tag>` ⇒ chỉ escape ba ký tự đó.
function escapeTitle(text) {
    return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Lỗi của trang XenForo: trang đăng nhập (box / chủ đề / tìm kiếm cần tài khoản) hoặc trang báo lỗi ("không tìm thấy
// chủ đề"…), không thì HTTP lỗi. Trang bình thường ⇒ null. Cookie đăng nhập ở trình duyệt "Mở link lỗi" được app chép
// sang `fetch` trước khi thử lại ⇒ câu báo hướng người dùng đăng nhập ở đó.
function pageError(response, doc, url) {
    var template = doc ? String(doc.select('html').attr('data-template') || '') : '';
    if (template === 'login') {
        return Response.error('XamVN: trang này cần đăng nhập. Bấm "Mở link lỗi", đăng nhập trong trình duyệt rồi đóng lại để tải lại: ' + url);
    }
    if (template === 'error' || template === 'error_page') {
        var message = doc.select('.p-body-pageContent .blockMessage').text().trim();
        return Response.error('XamVN: ' + (message || 'trang báo lỗi') + ' — ' + url);
    }
    if (!response.ok) return Response.error('HTTP ' + response.status + ' ' + url);
    return null;
}

// Một hàng `div.structItem--thread` (danh sách chủ đề của box, "Bài mới") ⇒ item diễn đàn; không phải chủ đề ⇒ null.
function threadItem(e) {
    var a = e.select('.structItem-title a[data-tp-primary]').first();
    if (!a) a = e.select('.structItem-title a[href*="/threads/"]').last();
    if (!a) return null;
    var link = threadBase(a.attr('href'));
    var title = a.text().trim();
    if (!link || !title) return null;

    var tags = [];
    e.select('.structItem-title span.label').forEach(function (label) {
        var text = label.text().trim();
        if (!text) return;
        var color = LABEL_COLORS[(/label--([A-Za-z]+)/.exec(label.className()) || [])[1]];
        tags.push('<tag' + (color ? ' bg="' + color[0] + '" color="' + color[1] + '"' : '') + '>' + escapeTitle(text) + '</tag>');
    });

    var authorEl = e.select('.structItem-minor .username').first();
    var item = {
        name: (tags.length ? tags.join(' ') + ' ' : '') + escapeTitle(title),
        link: link,
        host: BASE_URL,
        author: String(e.attr('data-author') || (authorEl ? authorEl.text() : '')).trim(),
        time: timestampOf(e.select('.structItem-startDate time').first())
    };
    // Ô avatar đầu hàng (ô cuối là avatar người trả lời mới nhất); avatar mặc định chỉ là chữ cái ⇒ không có ảnh.
    var icon = e.select('.structItem-cell--icon').first();
    var avatar = icon ? absUrl(icon.select('img').attr('src')) : '';
    if (avatar) item.avatar = avatar;
    var counts = e.select('.structItem-cell--meta dd');
    if (counts.size() > 0) item.replies = counts.get(0).text().trim();
    if (counts.size() > 1) item.views = counts.get(1).text().trim();
    if (e.select('.structItem-status--sticky').size() > 0) item.pinned = true;
    if (e.select('.structItem-status--locked').size() > 0) item.locked = true;
    var latest = e.select('.structItem-cell--latest').first();
    if (latest) {
        var lastUser = latest.select('.username').text().trim();
        var lastTime = timestampOf(latest.select('time').first());
        if (lastUser || lastTime) item.last_post = { user: lastUser, time: lastTime };
    }
    // Trang "Bài mới" ghi box của chủ đề trong dòng phụ.
    var board = e.select('.structItem-parts a[href*="/forums/"]').text().trim();
    if (board) item.board = board;
    return item;
}
