load('config.js');

// Trang tìm kiếm có đủ danh mục (thanh trên) và nhãn phổ biến (cuối trang) ⇒ chỉ tải một trang.
function execute() {
    var result = loadPage(BASE_URL + '/tim-kiem');
    if (result.error) return result.error;
    var data = [];
    result.doc.select('.works-cat-track a[href*="/danh-muc/"]').forEach(function (a) {
        data.push({ title: cleanText(a.attr('title') || a.text()), input: absUrl(a.attr('href')), script: 'gen.js' });
    });
    result.doc.select('.popular-tags-wrapper a[href*="/tag/"]').forEach(function (a) {
        data.push({ title: '#' + cleanText(a.attr('title') || a.text()), input: absUrl(a.attr('href')), script: 'gen.js' });
    });
    if (data.length === 0) return Response.error('Không đọc được danh mục của trang');
    return Response.success(data);
}
