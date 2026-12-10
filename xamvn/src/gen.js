load('config.js');

// Danh sách chủ đề của một box ("forums/<id>/") hoặc "Bài mới" ("whats-new/posts/").
// Trang kế = href của nút "Tiếp" (`a.pageNav-jump--next`), dùng nguyên làm token: "Bài mới" chuyển hướng sang
// "/whats-new/posts/<mã>/" và trang sau phải giữ đúng mã đó. App có thể gửi "1" cho trang đầu ⇒ số ≤ 1 = trang đầu.
function execute(input, page) {
    var path = String(input || '').replace(/^\/+/, '');
    var token = String(page || '').trim();
    var url;
    var firstPage = false;
    if (!token || /^\d+$/.test(token)) {
        var n = parseInt(token, 10) || 1;
        firstPage = n <= 1;
        url = BASE_URL + '/' + path + (n > 1 ? 'page-' + n : '');
    } else {
        url = absUrl(token);
    }
    var response = fetch(url);
    var doc = response.html();
    var error = pageError(response, doc, url);
    if (error) return error;

    var data = [];
    var seen = {};
    doc.select('.structItem--thread').forEach(function (e) {
        var item = threadItem(e);
        if (!item || seen[item.link]) return;
        seen[item.link] = true;
        data.push(item);
    });
    // Box riêng tư (vd "Trẻ trâu bàn chuyện vĩ mô") cho khách xem trang trống "Chưa có chủ đề nào" thay vì trang đăng nhập.
    if (data.length === 0 && firstPage && path.indexOf('forums/') === 0) {
        return Response.error('XamVN: box này không hiện chủ đề nào cho khách (box riêng tư, cần đăng nhập). Bấm "Mở link lỗi", đăng nhập trong trình duyệt rồi đóng lại để tải lại: ' + url);
    }
    var next = String(doc.select('a.pageNav-jump--next').attr('href') || '');
    return Response.success(data, data.length > 0 && next ? next : '');
}
