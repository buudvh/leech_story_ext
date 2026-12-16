load('config.js');
load('libs.js');

function execute(url) {
    try {
        var response = crawler.get(url);
        if (!response.ok) throw new Error(`Status ${response.status}`)

        var doc = response.html();
        // Tên chương nằm ở <h2>, nội dung ở <section> của .page-content. Có truyện còn chép lại tên chương thành đoạn
        // đầu (<p>第4章牛筋草</p>) — cleanHtml bỏ dòng đầu dạng 第…章, nên chỉ lấy <section> là hết lặp tên chương.
        var htm = doc.select(".page-content section");
        if (htm.size() == 0) htm = doc.select(".page-content");
        htm.select("div").remove();
        htm.select("a").remove();
        htm.select("h2").remove();
        htm.select("h3").remove();

        htm = htm.html();
        htm = htm.cleanHtml();
        return Response.success(htm);
    } catch (error) {
        return Response.error(`Url ${url} \nMessage: ${error.message}`);
    }
}