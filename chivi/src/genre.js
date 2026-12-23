// Trang không có API liệt kê thể loại ⇒ ghi sẵn; tham số `gr` nhận cả thể loại lẫn nhãn.
var GENRES = [
    'Huyền huyễn', 'Tiên hiệp', 'Đô thị', 'Lịch sử', 'Khoa viễn', 'Đồng nhân', 'Huyền nghi', 'Ngôn tình',
    'Đam mỹ', 'Kinh dị', 'Trạch văn', 'Thể thao', 'Vườn trường', 'Loại khác'
];
var TAGS = [
    'Xuyên không', 'Trọng Sinh', 'Vô hạn lưu', 'Tam Quốc', 'Quân sự', 'Dị năng', 'Hậu cung', 'Nữ cường',
    'Biến thân', 'Chủng điền văn', 'Cổ đại ngôn tình', 'Hiện đại ngôn tình'
];

function execute() {
    function entry(prefix) {
        return function (name) {
            return { title: prefix + name, input: 'wn?_s=mtime&gr=' + encodeURIComponent(name), script: 'gen.js' };
        };
    }
    return Response.success(GENRES.map(entry('')).concat(TAGS.map(entry('#'))));
}
