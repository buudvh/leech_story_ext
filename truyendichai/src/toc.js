load('config.js');

// Mục lục do JS của trang tải từ /api/chapters/<WORK_ID> (một lần đủ mọi chương, cũ → mới); WORK_ID nằm trong trang truyện.
function execute(url) {
    var slug = storySlug(url);
    if (!slug) return Response.error('Link không phải của truyendichai.top: ' + url);
    var page = fetch(BASE_URL + '/' + slug);
    if (!page.ok) return Response.error('HTTP ' + page.status + ' ' + BASE_URL + '/' + slug);
    var id = /WORK_ID\s*=\s*(\d+)/.exec(page.text());
    if (!id) return Response.error('Truyện bị xoá hoặc trang đổi cấu trúc (không thấy mã truyện): ' + slug);

    var api = BASE_URL + '/api/chapters/' + id[1];
    var res = fetch(api, { headers: { 'Accept': 'application/json', 'Referer': BASE_URL + '/' + slug } });
    if (!res.ok) return Response.error('HTTP ' + res.status + ' ' + api);
    var list = res.json().data || [];
    if (list.length === 0) return Response.error('Truyện chưa có chương nào');
    return Response.success(list.map(function (c) {
        // Ngoại truyện / chương kết có code 0: trang chỉ hiện tên.
        var title = cleanText(c.name);
        return {
            name: c.code || !title ? 'Chương ' + c.code + (title ? ': ' + title : '') : title,
            url: BASE_URL + '/' + slug + '/' + c.position + '/chuong-' + c.code,
            host: BASE_URL
        };
    }));
}
