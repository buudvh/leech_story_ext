load('config.js');

// Thể loại truyện của trang ⇒ danh sách bài (`gen.js`).
function execute() {
    var genres = [['Tiên hiệp', 'tien-hiep'], ['Huyền huyễn', 'huyen-huyen'], ['Linh dị', 'linh-di'], ['Đô thị', 'do-thi'],
        ['Trò chơi', 'tro-choi'], ['Khoa huyễn', 'khoa-huyen'], ['Lịch sử', 'lich-su'], ['Ngôn tình', 'ngon-tinh'],
        ['Tổng hợp', 'tong-hop']];
    return Response.success(genres.map(function (g) {
        return { title: g[0], input: BASE_URL + '/the-loai/' + g[1] + '/1', script: 'gen.js' };
    }));
}
