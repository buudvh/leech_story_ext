load('config.js');

function execute(url) {
    var slug = storySlug(url);
    if (!slug) return Response.error('Link không phải của truyendichai.top: ' + url);
    var storyUrl = BASE_URL + '/' + slug;
    var result = loadPage(storyUrl);
    if (result.error) return result.error;
    var doc = result.doc;
    var card = doc.select('.work-detail-card').first();
    var name = cleanText(card.select('h1.work-title').text());
    if (!name) return Response.error('Không đọc được thông tin truyện ở ' + storyUrl);

    var authorLink = card.select('.work-tag--author').first();
    var genres = [];
    card.select('.work-tag--cat, .work-tag-chip').forEach(function (a) {
        genres.push({ title: cleanText(a.text()).replace(/^#\s*/, ''), input: absUrl(a.attr('href')), script: 'gen.js' });
    });

    var original = cleanText(card.select('.work-original-name span').text());
    var chapters = cleanText(card.select('.work-stat:has(.ti-list)').text());
    var views = cleanText(card.select('.work-stat:has(.ti-eye)').text());
    var info = [
        original ? 'Tên gốc: ' + original : '',
        'Trạng thái: ' + cleanText(card.select('.work-stage-badge').text()),
        chapters ? 'Số chương: ' + chapters : '',
        views ? 'Lượt xem: ' + views : '',
        'Mới nhất: ' + cleanText(card.select('.work-chap-link').last().text()),
        cleanText(card.select('.work-date').text())
    ].filter(function (s) { return s && !/:$/.test(s); });

    var suggests = [];
    if (authorLink.attr('href')) {
        suggests.push({ title: 'Cùng tác giả', input: absUrl(authorLink.attr('href')), script: 'gen.js' });
    }
    suggests.push({ title: 'Truyện liên quan', input: storyUrl, script: 'gen.js' });

    return Response.success({
        name: name,
        author: cleanText(authorLink.text()),
        cover: card.select('img.work-thumb').first().attr('src'),
        description: doc.select('#workDesc').html(),
        detail: info.join('<br>'),
        host: BASE_URL,
        genres: genres,
        suggests: suggests
    });
}
