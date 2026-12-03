// Trang staff/bao-gia.html — DÙNG MẪU HTML: lấy khối HTML viết sẵn trong thẻ <template> của bao-gia.html rồi điền dữ liệu.
// Quy ước chỗ trống trong mẫu: {{ten}}      -> giá trị được mã hóa HTML tự động (an toàn, dùng cho chữ do người dùng nhập).
//                              {{tenHtml}}  -> tên kết thúc bằng "Html" = chèn nguyên văn (chỉ dùng cho mảnh HTML đã dựng từ mẫu khác).
import { maHoaHtml } from "../../../js/dung-chung/core.js";

export function dungMau(idMau, giaTri = {}) {
  const mau = document.getElementById(idMau);
  if (!mau) { console.error("Thiếu <template id=\"" + idMau + "\"> trong bao-gia.html"); return ""; }
  // Tra khóa KHÔNG phân biệt hoa thường: trình duyệt tự hạ chữ thường tên thuộc tính (vd {{tichAttr}} đặt trong thẻ thành {{tichattr}}).
  const bang = {};
  for (const khoa of Object.keys(giaTri)) bang[khoa.toLowerCase()] = { khoa, v: giaTri[khoa] };
  return mau.innerHTML.replace(/\{\{(\w+)\}\}/g, (_, ten) => {
    const m = bang[ten.toLowerCase()];
    if (!m || m.v == null) return "";
    return m.khoa.endsWith("Html") ? String(m.v) : maHoaHtml(m.v);
  });
}

// <option> dùng chung (giá trị + nhãn đều được mã hóa).
export function taoOption(giaTri, nhan, daChon = false) {
  return `<option value="${maHoaHtml(giaTri)}"${daChon ? " selected" : ""}>${maHoaHtml(nhan)}</option>`;
}
