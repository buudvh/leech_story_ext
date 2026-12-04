// Đọc bằng máy chủ TTS của SangTacViet — đúng các lối trang chương gọi trên iPhone (stv.tts.v2.min.js):
// - Google: POST /io/s1213/googlecloudtts?voice=google:N&rate=1&pitch=1, body {"text": ...} ⇒ mp3
// - TikTok: POST /io/s1213/tiktoktts?text=&voice=tiktok:N, body {"text": ...} ⇒ wav
//           (trang STV quên gửi voice nên luôn ra giọng 1; máy chủ nhận voice ở query)
// Tốc độ để 1: app tự chỉnh tốc độ khi phát, đặt ở máy chủ nữa là nhân đôi.

var DEFAULT_BASE_URL = "http://14.225.254.182";
var DEFAULT_VOICE = "google:3";

function execute(text, voice) {
    try {
        if (!text || !String(text).trim()) {
            return Response.error("Không có chữ để đọc");
        }
        text = String(text);
        var base = baseUrl();
        var id = voice ? String(voice) : DEFAULT_VOICE;

        if (/^tiktok:\d+$/.test(id)) {
            return Response.success(postAudio(base + "/io/s1213/tiktoktts?text=&voice=" + id, text, "TikTok"));
        }
        // Giọng đã chọn không còn trong danh sách ⇒ đọc bằng giọng mặc định thay vì im lặng.
        if (!/^google:\d+$/.test(id)) id = DEFAULT_VOICE;
        return Response.success(postAudio(base + "/io/s1213/googlecloudtts?voice=" + id + "&rate=1&pitch=1", text, "Google"));
    } catch (error) {
        return Response.error(error && error.message ? error.message : String(error));
    }
}

function baseUrl() {
    var url = (typeof BASE_URL !== "undefined" && BASE_URL) ? String(BASE_URL).trim() : DEFAULT_BASE_URL;
    if (!/^https?:\/\//i.test(url)) url = "http://" + url;
    while (url.endsWith("/")) url = url.slice(0, -1);
    return url;
}

// Content-Type phải đúng "application/json" — thêm "; charset=utf-8" là máy chủ báo "Text parameter is required".
// Body phải là chuỗi: fetch của app biến object thành form-urlencoded.
function postAudio(url, text, label) {
    var response = fetch(url, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({text: text})
    });
    if (!response.ok) {
        throw new Error("STV " + label + " lỗi HTTP " + response.status + errorHint(response));
    }
    var type = String(response.header("content-type") || "").toLowerCase();
    if (type && type.indexOf("audio") === -1 && type.indexOf("octet-stream") === -1) {
        throw new Error("STV " + label + " không trả âm thanh (" + type + ") — máy chủ có thể đang chặn" + errorHint(response));
    }
    var data = response.base64();
    if (!data) {
        throw new Error("STV " + label + " trả âm thanh rỗng");
    }
    return data;
}

function errorHint(response) {
    try {
        var body = String(response.text() || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
        return body ? ": " + body.substring(0, 120) : "";
    } catch (e) {
        return "";
    }
}
