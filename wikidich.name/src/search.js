load('config.js');

// Tìm truyện theo tên (/tim-kiem, mọi thể loại) — cùng trang tìm của tiện ích wikidich, cần đăng nhập Wiki Dịch.
function execute(key, page) {
    // App gửi "1" cho trang đầu; start của Wiki Dịch là vị trí (offset) ⇒ trang đầu = 0.
    if (!page || page === '1') page = '0';
    var url = BASE_URL + '/tim-kiem?qs=1&vo=1';
    var response = fetch(url, { method: 'GET', queries: { q: String(key || '').trim(), start: page } });
    if (!response.ok) {
        if (response.status === 401 || response.status === 403 || response.status === 500) return Response.error(LOGIN_MESSAGE);
        return Response.error('HTTP ' + response.status + ' ' + url);
    }
    var doc = response.html();
    if (doc.select('.book-list').size() === 0 && doc.text().indexOf(LOGIN_WALL_TEXT) >= 0) {
        return Response.error(LOGIN_MESSAGE);
    }

    var data = [];
    doc.select('.book-list > .book-item').forEach(function (e) {
        data.push({
            name: e.select('.book-title').text(),
            link: e.select('.info-col > a').first().attr('href'),
            cover: e.select('.cover-col img').attr('src'),
            author: e.select('.book-author').text(),
            host: BASE_URL
        });
    });
    var next = String(doc.select('.pagination').select('li.active + li').select('a').attr('href')).match(/start=(\d+)/);
    return Response.success(data, next ? next[1] : '');
}
