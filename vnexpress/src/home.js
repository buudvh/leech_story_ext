// Các chuyên mục ⇒ tab danh sách (`gen.js` `execute(slug, page)`).
function execute() {
    var sections = [
        ['Mới nhất', 'tin-tuc-24h'], ['Thời sự', 'thoi-su'], ['Thế giới', 'the-gioi'], ['Kinh doanh', 'kinh-doanh'],
        ['Khoa học công nghệ', 'khoa-hoc-cong-nghe'], ['Góc nhìn', 'goc-nhin'], ['Bất động sản', 'bat-dong-san'],
        ['Sức khỏe', 'suc-khoe'], ['Giải trí', 'giai-tri'], ['Thể thao', 'the-thao'], ['Pháp luật', 'phap-luat'],
        ['Giáo dục', 'giao-duc'], ['Đời sống', 'doi-song'], ['Xe', 'oto-xe-may'], ['Du lịch', 'du-lich'],
        ['Ý kiến', 'y-kien'], ['Tâm sự', 'tam-su'], ['Thư giãn', 'thu-gian']
    ];
    return Response.success(sections.map(function (s) {
        return { title: s[0], input: s[1], script: 'gen.js' };
    }));
}
