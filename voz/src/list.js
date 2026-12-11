load('config.js');
load('xf.js');

// Danh sách chủ đề của một box / "Bài mới": `url` = trang đầu, `page` = link trang kế do lượt trước trả (rỗng ⇒ trang
// đầu). Chủ đề ghim chỉ có ở trang đầu. Token trang kế = link nút "Tiếp" của thanh trang.
function execute(url, page) {
    var target = /^https?:\/\//i.test(String(page || '')) ? String(page) : absUrl(url);
    var result = loadPage(target);
    if (result.error) return result.error;
    var data = threadItems(result.doc);
    var next = data.length > 0 ? nextPageUrl(result.doc) : '';
    return Response.success(data, next);
}
