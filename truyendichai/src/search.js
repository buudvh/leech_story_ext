load('config.js');

function execute(keyword, page) {
    return listPage('/tim-kiem?q=' + encodeURIComponent(keyword), page);
}
