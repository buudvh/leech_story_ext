load('config.js');

// Bình luận của một bài: `input` = link bài. Trang hiện mọi bình luận một lần ⇒ một lượt, không trang kế.
function execute(input, next) {
    var result = loadPage(absUrl(input));
    if (result.error) return result.error;
    var comments = pageComments(result.doc).map(function (c) {
        return {
            name: c.name,
            content: c.content,
            description: [c.rank, c.time].filter(function (s) { return s; }).join(' · '),
            avatar: c.avatar
        };
    });
    return Response.success(comments, '');
}
