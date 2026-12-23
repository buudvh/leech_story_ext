load('config.js');

function execute(input, page) {
    var result = listPage(input, page);
    return result.error || Response.success(result.items, result.next);
}
