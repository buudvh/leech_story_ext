load('config.js');

// Tìm theo tên truyện; không có thì tìm theo tác giả. `page` của lượt tìm tác giả mang tiền tố "an:".
function execute(keyword, page) {
    var word = encodeURIComponent(String(keyword || '').trim());
    var byAuthor = String(page || '').indexOf('an:') === 0;
    var number = String(page || '1').replace('an:', '');
    var result;
    if (!byAuthor) {
        result = listPage('wn?bt=' + word, number);
        if (result.error) return result.error;
        if (result.items.length > 0 || number !== '1') return Response.success(result.items, result.next);
    }
    result = listPage('wn?an=' + word, number);
    if (result.error) return result.error;
    return Response.success(result.items, result.next ? 'an:' + result.next : null);
}
