load('config.js');

function execute(url) {
    var result = loadPage(url);
    if (result.error) return result.error;
    // Chương không tồn tại ⇒ trang chuyển về trang truyện với mã 200, không có <article>.
    var content = result.doc.select('.chapter-reader-content article');
    if (content.size() === 0) return Response.error('Không thấy nội dung chương (chương bị xoá hoặc đổi vị trí, thử tải lại mục lục)');
    content.select('script, style, iframe, ins, .pikachu').remove();
    var html = content.html();
    if (!cleanText(content.text())) return Response.error('Chương này trang chưa có nội dung');
    return Response.success(html);
}
