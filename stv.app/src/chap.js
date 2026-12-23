load('crypto.js');
load('common.js');

// Tải chương theo API của app SangTacViet (stvmobilereader): lấy nội dung gốc chưa dịch (bản tiếng Trung).
// Luồng của app (đã dò từ app.v2.read.js + plugin Http + libssign.so của APK 1.3.3):
//   1. GET /io/grantcontext/context?hostid=<nguồn>&bookid=<id>  (ký X-STV-Sign) -> script làm rối, chạy xong đặt
//      app.reader.chapterkey; response kèm Set-Cookie readcontextid.
//   2. GET /index.php?sajax=readchapter&h=<nguồn>&bookid=<id>&c=<mã chương>&key=<chapterkey> (ký X-STV-Sign), cookie
//      readcontextid + transmode=chinese -> JSON { code, data, err... }; data là HTML chương.
// X-STV-Sign = MD5( các phần query đã sắp xếp, mỗi phần kèm '&' + salt "erogh982^%*%^*" ).
// transmode=chinese: nguồn hỗ trợ thì data là văn bản gốc; nguồn không hỗ trợ thì data là bản dịch dạng
// <i t='中文' v='...'> — lấy chữ gốc ở thuộc tính t.
var STV_APP_SALT = "erogh982^%*%^*";
var STV_APP_UA = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36";

function execute(url) {
    var info = stvParseChapterUrl(url);
    if (!info) {
        return Response.error("URL chương không hợp lệ: " + url);
    }
    var base = stvBase();
    try {
        var content = stvReadChapter(base, info.host, info.bookid, info.cid);
        return Response.success(content);
    } catch (error) {
        return Response.error("Url: " + url + "\nMessage: " + (error && error.message ? error.message : String(error)));
    }
}

// /truyen/<nguồn>/<tập>/<mã truyện>/<mã chương>/
function stvParseChapterUrl(url) {
    var match = String(url || "").match(/\/truyen\/([^\/?#]+)\/[^\/?#]+\/([^\/?#]+)\/([^\/?#]+)/);
    if (!match) return null;
    return { host: match[1], bookid: match[2], cid: match[3] };
}

function stvSignQuery(query) {
    var parts = String(query || "").replace(/^\?/, "").split("&").sort();
    var joined = "";
    for (var i = 0; i < parts.length; i++) joined += parts[i] + "&";
    return CryptoJS.MD5(joined + STV_APP_SALT).toString();
}

function stvAppHeaders(base, query, cookie) {
    var headers = {
        "x-stv-transport": "app",
        "x-requested-with": "com.sangtacviet.mobilereader",
        "User-Agent": STV_APP_UA,
        "Referer": base + "/app.v2.php",
        "Origin": base,
        "X-STV-Sign": stvSignQuery(query)
    };
    if (cookie) headers["Cookie"] = cookie;
    return headers;
}

// Cookie trong kho dùng chung của app cho tên miền STV: gồm phiên đăng nhập (nếu người dùng đã đăng nhập
// sangtacviet.com trong trình duyệt của app) và readcontextid do URLSession lưu sau bước grantcontext.
function stvJarCookie(base) {
    try {
        if (typeof localCookie !== "undefined" && localCookie && localCookie.getCookie) {
            return String(localCookie.getCookie(base + "/") || "");
        }
    } catch (e) {}
    return "";
}

function stvFindReadContextId(setCookie) {
    var match = /readcontextid=([0-9a-fA-F]+)/.exec(String(setCookie || ""));
    return match ? match[1] : "";
}

// Gộp cookie trong kho với readcontextid mới nhận từ Set-Cookie (bỏ readcontextid cũ nếu có).
function stvMergeCookie(jar, rid) {
    var parts = String(jar || "").split(";");
    var out = [];
    for (var i = 0; i < parts.length; i++) {
        var part = parts[i].replace(/^\s+|\s+$/g, "");
        if (!part) continue;
        if (rid && /^readcontextid=/i.test(part)) continue;
        out.push(part);
    }
    if (rid) out.push("readcontextid=" + rid);
    return out.join("; ");
}

// Chạy script grantcontext với vài biến giả lập môi trường app (window/document/app/Capacitor) để lấy
// app.reader.chapterkey; trả lại các biến toàn cục cũ sau khi chạy.
// - Script kiểm tra `window.Engine`/`window.Android`/`window.java`... (nếu có thì thoát sớm không tạo key), nên
//   `window` phải là object sạch chỉ có document/app/Capacitor — KHÔNG dùng chính globalThis (global của app có
//   Engine, Html, fetch, Response... làm script tưởng môi trường lạ).
// - Phần lõi script được sinh và chạy ở phạm vi toàn cục, nên vẫn phải đặt tạm biến toàn cục trùng tên (đã trỏ về
//   các object sạch ở trên); new Function có tham số cùng tên để chắc chắn phần ngoài cũng thấy.
function stvExtractChapterKey(script) {
    var g = (typeof globalThis !== "undefined") ? globalThis : this;
    var names = ["window", "self", "document", "app", "Capacitor"];
    var saved = {};
    var had = {};
    for (var i = 0; i < names.length; i++) {
        try {
            had[names[i]] = Object.prototype.hasOwnProperty.call(g, names[i]);
            saved[names[i]] = g[names[i]];
        } catch (e) {
            had[names[i]] = false;
        }
    }
    var app = { reader: {} };
    var cap = {
        isNativePlatform: function () { return true; },
        getPlatform: function () { return "android"; },
        Plugins: {}
    };
    var doc = { hidden: false };
    var win = {};
    win.window = win;
    win.self = win;
    win.document = doc;
    win.app = app;
    win.Capacitor = cap;
    try {
        g.window = win;
        g.self = win;
        g.document = doc;
        g.app = app;
        g.Capacitor = cap;
        var runner = new Function("window", "self", "document", "app", "Capacitor", script);
        runner(win, win, doc, app, cap);
        var reader = app.reader;
        var key = reader ? reader.chapterkey : "";
        return key ? String(key) : "";
    } finally {
        for (var j = 0; j < names.length; j++) {
            try {
                if (had[names[j]]) g[names[j]] = saved[names[j]];
                else delete g[names[j]];
            } catch (e2) {}
        }
    }
}

function stvReadChapter(base, host, bookid, cid) {
    var lastError = "";
    // Thử tối đa 2 lượt (lượt sau xin khoá mới) cho lỗi mạng / mã lỗi tạm thời.
    for (var attempt = 0; attempt < 2; attempt++) {
        var grantQuery = "hostid=" + host + "&bookid=" + bookid;
        // Không tự truyền Cookie ở bước grant: để URLSession dùng cookie trong kho (phiên đăng nhập nếu có) và tự lưu
        // readcontextid server trả về; header set-cookie đọc được thì dùng luôn làm dự phòng.
        var grantRes = fetch(base + "/io/grantcontext/context?" + grantQuery, {
            headers: stvAppHeaders(base, grantQuery, ""),
            timeout: 30000
        });
        if (!grantRes.ok) {
            lastError = "grantcontext HTTP " + grantRes.status;
            continue;
        }
        var script = grantRes.text();
        if (!script) {
            lastError = "grantcontext trả về rỗng";
            continue;
        }
        var rid = stvFindReadContextId(grantRes.headers["set-cookie"] || grantRes.header("set-cookie"));
        var key = "";
        try {
            key = stvExtractChapterKey(script);
        } catch (e) {
            lastError = "Không giải được chapterkey: " + (e && e.message ? e.message : String(e));
            continue;
        }
        if (!key) {
            lastError = "Không lấy được chapterkey (script " + script.length + " ký tự)";
            continue;
        }

        var jar = stvMergeCookie(stvJarCookie(base), rid);
        var cookie = (jar ? jar + "; " : "") + "mac_tt=true; transmode=chinese; lang=zh";
        var chapterQuery = "sajax=readchapter&h=" + host + "&bookid=" + bookid + "&c=" + cid + "&key=" + key + (attempt > 0 ? "&rescan=true" : "");
        var chapterRes = fetch(base + "/index.php?" + chapterQuery, {
            headers: stvAppHeaders(base, chapterQuery, cookie),
            timeout: 30000
        });
        if (!chapterRes.ok) {
            lastError = "readchapter HTTP " + chapterRes.status;
            continue;
        }
        var body = chapterRes.text();
        var json = null;
        try {
            json = JSON.parse(body);
        } catch (e2) {
            lastError = "Phản hồi chương không phải JSON";
            continue;
        }
        var code = String(json.code == null ? "" : json.code);
        if (code === "0" && json.data) {
            var content = stvCleanChapterText(json.data);
            if (!content) {
                lastError = "Nội dung chương rỗng";
                continue;
            }
            return content;
        }
        if (code === "12" || code === "13") {
            throw new Error("Chương VIP cần đăng nhập STV" + (json.err ? " (" + json.err + ")" : "") +
                ". Hãy đăng nhập sangtacviet.com trong trình duyệt của app (nút Trình duyệt ở màn truyện) rồi tải lại chương.");
        }
        lastError = "STV báo lỗi mã " + code + (json.err ? ": " + json.err : "");
    }
    throw new Error(lastError || "Không tải được chương");
}

function stvCodePoint(code) {
    if (code <= 0xFFFF) return String.fromCharCode(code);
    code -= 0x10000;
    return String.fromCharCode(0xD800 + (code >> 10), 0xDC00 + (code & 0x3FF));
}

function stvDecodeEntities(text) {
    return text
        .replace(/&nbsp;/gi, " ")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#0*39;/g, "'")
        .replace(/&apos;/gi, "'")
        .replace(/&#x([0-9a-fA-F]+);/g, function (all, hex) { return stvCodePoint(parseInt(hex, 16)); })
        .replace(/&#(\d+);/g, function (all, dec) { return stvCodePoint(parseInt(dec, 10)); })
        .replace(/&amp;/gi, "&");
}

// Đoạn thông báo do STV chèn vào chương (không phải nội dung truyện) cần bỏ:
// - bản lưu hệ thống / đang xem văn bản gốc / nguồn không hỗ trợ văn bản gốc
// - dòng cuối chương được mở khoá: "Người mua: TÊN, NGÀY" (hoặc "được mở khoá bởi ...")
function stvIsNoticeText(text) {
    var s = String(text || "");
    return /@Bạn đang đọc bản lưu trong hệ thống/i.test(s)
        || /Bạn đang xem văn bản gốc chưa dịch/i.test(s)
        || /không hỗ trợ xem văn bản gốc/i.test(s)
        || /Người mua\s*:/i.test(s)
        || /(?:chương|được|đã)[^<]{0,30}mở\s*kho[áa]/i.test(s);
}

// HTML chương của app -> chữ thuần:
// - bỏ các đoạn thông báo của STV (xem stvIsNoticeText)
// - <i t='中文' ...>bản dịch</i> -> chữ gốc trong thuộc tính t (nguồn không trả thẳng văn bản gốc)
// - <br>, thẻ khối -> xuống dòng; bỏ thẻ; giải thực thể; chuẩn hoá khoảng trắng và dòng trống
function stvCleanChapterText(raw) {
    var html = String(raw || "");
    html = html.replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, function (block) {
        return stvIsNoticeText(block) ? "" : block;
    });
    html = html.replace(/<span\b[^>]*>[\s\S]*?<\/span>/gi, function (block) {
        return stvIsNoticeText(block) ? "" : block;
    });
    html = html.replace(/<i\b([^>]*)>([\s\S]*?)<\/i>/gi, function (all, attrs, inner) {
        var re = /([a-zA-Z_][\w-]*)\s*=\s*(['"])([\s\S]*?)\2/g;
        var m;
        var original = null;
        while ((m = re.exec(attrs))) {
            if (m[1] === "t") {
                original = m[3];
                break;
            }
        }
        return original !== null ? original : inner;
    });
    html = html.replace(/<br\s*\/?>/gi, "\n");
    html = html.replace(/<\/?(?:p|div|center|h[1-6]|li|tr|section|article|blockquote)\b[^>]*>/gi, "\n");
    html = html.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
    html = html.replace(/<[^>]+>/g, "");
    html = stvDecodeEntities(html);
    html = html.replace(/\u00a0/g, " ").replace(/\u3000/g, " ");

    var lines = html.split(/\r?\n/);
    var out = [];
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i].replace(/[ \t]+/g, " ").replace(/^\s+|\s+$/g, "");
        // Dự phòng: dòng thông báo nằm thuần (không bọc span/p), vd "Người mua: ..." sau <br>.
        if (/^Người mua\s*:/i.test(line)) continue;
        if (line) out.push(line);
        else if (out.length && out[out.length - 1] !== "") out.push("");
    }
    while (out.length && out[out.length - 1] === "") out.pop();
    var text = out.join("\n");

    // Chữ Hán không có khoảng trắng giữa từ: bỏ khoảng trắng giữa hai ký tự CJK / dấu câu toàn phần (bản dựng lại
    // từ các thẻ <i t> có khoảng trắng giữa các thẻ).
    text = text.replace(/([\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef])[ \t]+(?=[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef])/g, "$1");
    // Bỏ đánh dấu hết chương ở cuối nếu có.
    text = text.replace(/\n?[（(]\s*本章完\s*[）)]\s*$/, "");
    return text.replace(/^\s+|\s+$/g, "");
}
