// Tab Khám phá: "Bài mới" + các box của XamVN theo thứ tự trang chủ (`gen.js` `execute(input, page)`).
// Box "VIP ( Pro Max)" (forums/27) không có ở đây: chỉ nhóm VIP xem được. "Bàn chuyện vĩ mô" (forums/19) là box riêng
// tư — khách gặp lỗi kèm "Mở link lỗi" để đăng nhập (`gen.js`).
function execute() {
    var boxes = [
        ['Bài mới', 'whats-new/posts/'],
        ['Chuyện trò linh tinh', 'forums/2/'], ['Lô đẹp, tip kèo', 'forums/9/'], ['Bóc phốt nhà cái', 'forums/26/'],
        ['Bác sĩ mạng', 'forums/20/'], ['Lều báo', 'forums/4/'], ['Tư vấn tình cảm', 'forums/5/'],
        ['Bàn chuyện vĩ mô', 'forums/19/'], ['Trại sáng tác', 'forums/23/'], ['Check var', 'forums/18/'],
        ['Ăn chơi miền Nam', 'forums/6/'], ['Ăn chơi miền Bắc', 'forums/8/'], ['Ăn chơi miền Trung', 'forums/7/'],
        ['Quán con sò say', 'forums/3/'], ['Thế giới vô hình', 'forums/10/'],
        ['Chợ cóc', 'forums/12/'], ['Bàn về kiếm tiền', 'forums/13/'], ['Đầu trộm, đuôi cướp', 'forums/14/'],
        ['Loa phường', 'forums/25/']
    ];
    return Response.success(boxes.map(function (b) {
        return { title: b[0], input: b[1], script: 'gen.js' };
    }));
}
