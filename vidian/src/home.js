load('config.js');

// Tab của nguồn: bài mới, các danh mục (`gen.js`) và mục Hỏi đáp (`qa.js`).
function execute() {
    var tabs = [['Bài mới', '/n/bai-moi/1'], ['Review', '/danh-muc/review/1'], ['Tin tức', '/danh-muc/tin-tuc/1'],
        ['Tóm tắt', '/danh-muc/tom-tat/1'], ['Nhân vật', '/danh-muc/tieu-diem-nhan-vat/1'],
        ['Trích dẫn', '/danh-muc/trich-dan-kinh-dien/1'], ['Sáng tác', '/danh-muc/chi-dao-sang-tac/1'],
        ['Bảng xếp hạng', '/danh-muc/bang-xep-hang/1'], ['Hệ thống tu luyện', '/danh-muc/he-thong-tu-luyen/1'],
        ['Tác giả', '/danh-muc/tac-gia/1']];
    var data = tabs.map(function (t) {
        return { title: t[0], input: BASE_URL + t[1], script: 'gen.js' };
    });
    data.push({ title: 'Hỏi đáp', input: BASE_URL + '/qas/qa/1', script: 'qa.js' });
    return Response.success(data);
}
