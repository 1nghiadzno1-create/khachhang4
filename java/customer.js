import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getDatabase, ref, set, update, get, onValue } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyD-oPRRgeGfR3WrbjR7pUTpnbjNpU20Wa0",
    authDomain: "posmini-701b0.firebaseapp.com",
    databaseURL: "https://posmini-701b0-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "posmini-701b0",
    storageBucket: "posmini-701b0.appspot.com",
    messagingSenderId: "1066807592145",
    appId: "1:1066807592145:web:a3583ca77c288d82f431f0"
};

// Khởi tạo Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ==========================================
// CÁC HÀM DÙNG CHO MÀN HÌNH NHÂN VIÊN (Dữ liệu cũ để giữ tương thích)
// ==========================================
export function syncCartToCustomer(orderId, items, total) {
    const orderRef = ref(db, "current_order");
    set(orderRef, {
        orderId: orderId,
        items: items,
        total: total,
        status: "ordering"
    }).catch(err => console.error("Lỗi đồng bộ:", err));
}

export function triggerAskCustomerSaveInfo() {
    const orderRef = ref(db, "current_order");
    update(orderRef, { status: "ask_save_info" });
}

export function listenToCurrentOrder(callback) {
    const orderRef = ref(db, "current_order");
    onValue(orderRef, (snapshot) => {
        const data = snapshot.val();
        if (data) callback(data);
    });
}

export function customerUpdateSaveInfo(isSave) {
    const orderRef = ref(db, "current_order");
    update(orderRef, {
        saveInfo: isSave,
        status: "select_payment_method"
    });
}

export function customerSelectPayment(method) {
    const orderRef = ref(db, "current_order");
    update(orderRef, {
        paymentMethod: method,
        status: "completed"
    });
}

// ==========================================
// THIẾT LẬP LẮNG NGHE & ĐIỀU KHIỂN GIAO DIỆN KHÁCH HÀNG
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    const displayOrderId = document.getElementById("display-order-id");
    const cartList = document.getElementById("cart-list");
    const displayTotal = document.getElementById("display-total");
    const displayFinalTotal = document.getElementById("display-final-total");

    const viewCart = document.getElementById("view-cart");
    const viewAskInfo = document.getElementById("view-ask-info");
    const viewPayment = document.getElementById("view-payment");

    const btnNo = document.getElementById("btn-no");
    const btnYes = document.getElementById("btn-yes");
    const btnCash = document.getElementById("btn-cash");
    const btnQr = document.getElementById("btn-qr");
    const qrDisplay = document.getElementById("qr-display");

    // Lắng nghe dữ liệu giỏ hàng và trạng thái hiển thị từ Firebase
    const orderRef = ref(db, "current_order");
    onValue(orderRef, (snapshot) => {
        const data = snapshot.val();
        if (!data) {
            if (cartList) {
                cartList.innerHTML = '<li class="empty-msg">Chưa có sản phẩm nào...</li>';
            }
            const totalBox = document.querySelector(".total-box");
            if (totalBox) {
                totalBox.innerHTML = `
                    <span>Tổng hóa đơn:</span>
                    <span class="price-text" id="display-total">0đ</span>
                `;
            }
            return;
        }

        // Cập nhật Order ID hiển thị
        if (displayOrderId) {
            displayOrderId.innerText = `Order ID: #${data.orderId || "--"}`;
        }

        // Điều phối hiển thị các Panel tương ứng trạng thái
        if (data.status === "ask_save_info") {
            if (viewAskInfo) viewAskInfo.classList.remove("hidden");
            if (viewCart) viewCart.classList.add("hidden");
            if (viewPayment) viewPayment.classList.add("hidden");
        } else if (data.status === "select_payment_method") {
            if (viewAskInfo) viewAskInfo.classList.add("hidden");
            if (viewCart) viewCart.classList.add("hidden");
            if (viewPayment) viewPayment.classList.remove("hidden");
            if (displayFinalTotal) {
                displayFinalTotal.innerText = `${(data.total || 0).toLocaleString()}đ`;
            }

            if (data.paymentMethod === "cash") {
                if (btnCash) {
                    btnCash.classList.add("active");
                    btnCash.classList.remove("disabled");
                    // Update cash instructions
                    const cashP = btnCash.querySelector("p");
                    if (cashP) cashP.innerText = "Vui lòng thanh toán tiền mặt tại quầy";
                }
                if (btnQr) {
                    btnQr.classList.remove("active");
                    btnQr.classList.add("disabled");
                    const qrP = btnQr.querySelector("p");
                    if (qrP) qrP.innerText = "Chuyển khoản nhanh";
                }
                if (qrDisplay) qrDisplay.classList.add("hidden");
            } else if (data.paymentMethod === "qr") {
                if (btnQr) {
                    btnQr.classList.add("active");
                    btnQr.classList.remove("disabled");
                    const qrP = btnQr.querySelector("p");
                    if (qrP) qrP.innerText = "Quét mã chuyển khoản bên dưới";
                }
                if (btnCash) {
                    btnCash.classList.remove("active");
                    btnCash.classList.add("disabled");
                    const cashP = btnCash.querySelector("p");
                    if (cashP) cashP.innerText = "Thanh toán tại quầy";
                }
                if (qrDisplay) {
                    if (data.payOSQrCode) {
                        // Tạo QR Code thực tế từ mã của PayOS trả về
                        qrDisplay.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(data.payOSQrCode)}" alt="QR Code" style="margin-top:15px; max-width: 220px; border: 4px solid #fff; border-radius: 8px; box-shadow: 0 4px 15px rgba(0,0,0,0.5);">`;
                    } else {
                        // Fallback về mã chuyển khoản thông thường nếu chưa tạo được link PayOS
                        qrDisplay.innerHTML = `<img src="https://img.vietqr.io/image/MB-0399147796-compact.png?amount=${data.total || 0}&addInfo=Thanh%20toan%20don%20hang%20${data.orderId || ''}&accountName=NGUYEN%20XUAN%20NGHIA" alt="QR Code" style="margin-top:15px; max-width: 220px; border: 4px solid #fff; border-radius: 8px; box-shadow: 0 4px 15px rgba(0,0,0,0.5);">`;
                    }
                    qrDisplay.classList.remove("hidden");
                }
            } else {
                // Default state if payment method not selected by cashier yet
                if (btnCash) {
                    btnCash.classList.remove("active");
                    btnCash.classList.remove("disabled");
                    const cashP = btnCash.querySelector("p");
                    if (cashP) cashP.innerText = "Thanh toán tại quầy";
                }
                if (btnQr) {
                    btnQr.classList.remove("active");
                    btnQr.classList.remove("disabled");
                    const qrP = btnQr.querySelector("p");
                    if (qrP) qrP.innerText = "Chuyển khoản nhanh";
                }
                if (qrDisplay) qrDisplay.classList.add("hidden");
            }
        } else {
            // Mặc định hoặc trạng thái "ordering"
            if (viewAskInfo) viewAskInfo.classList.add("hidden");
            if (viewCart) viewCart.classList.remove("hidden");
            if (viewPayment) viewPayment.classList.add("hidden");

            // Vẽ danh sách giỏ hàng sản phẩm
            if (cartList) {
                cartList.innerHTML = "";
                const items = data.items || {};
                const keys = Object.keys(items);
                if (keys.length === 0) {
                    cartList.innerHTML = '<li class="empty-msg">Chưa có sản phẩm nào...</li>';
                } else {
                    for (let id in items) {
                        const item = items[id];
                        const lineTotal = (Number(item.price) || 0) * (Number(item.qty) || 0);
                        cartList.innerHTML += `
                            <li>
                                <div>
                                    <div class="item-name">${item.name || "Sản phẩm"}</div>
                                    <div class="item-qty">Số lượng: ${item.qty}</div>
                                </div>
                                <div class="item-price">${lineTotal.toLocaleString()}đ</div>
                            </li>
                        `;
                    }
                }
            }

            const totalBox = document.querySelector(".total-box");
            if (totalBox) {
                if (data.discount && data.discount > 0) {
                    const subtotal = (data.total || 0) + data.discount;
                    totalBox.innerHTML = `
                        <div style="width: 100%; display: flex; flex-direction: column; gap: 8px;">
                            <div style="display: flex; justify-content: space-between; font-size: 1.1rem; font-weight: normal; opacity: 0.8;">
                                <span>Tổng tiền hàng:</span>
                                <span>${subtotal.toLocaleString()}đ</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; font-size: 1.1rem; font-weight: normal; color: #f87171;">
                                <span>Giảm giá Voucher:</span>
                                <span>-${data.discount.toLocaleString()}đ</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; border-top: 1px dashed rgba(255,255,255,0.1); padding-top: 8px; font-size: 1.5rem;">
                                <span>Thanh toán:</span>
                                <span class="price-text">${(data.total || 0).toLocaleString()}đ</span>
                            </div>
                        </div>
                    `;
                } else {
                    totalBox.innerHTML = `
                        <span>Tổng hóa đơn:</span>
                        <span class="price-text" id="display-total">${(data.total || 0).toLocaleString()}đ</span>
                    `;
                }
            }
        }
    });

    // Sự kiện khi khách chọn KHÔNG lưu thông tin khuôn mặt
    if (btnNo) {
        btnNo.addEventListener("click", () => {
            update(ref(db, "current_order"), {
                saveInfo: false,
                status: "ordering" // Quay lại hiển thị giỏ hàng ngay lập tức
            });
        });
    }

    // Sự kiện khi khách chọn CÓ lưu thông tin tích điểm
    if (btnYes) {
        btnYes.addEventListener("click", () => {
            update(ref(db, "current_order"), {
                saveInfo: true,
                status: "ordering"
            });
        });
    }

    // Chọn phương thức thanh toán bằng Tiền Mặt
    if (btnCash) {
        btnCash.addEventListener("click", () => {
            update(ref(db, "current_order"), {
                paymentMethod: "cash",
                status: "completed"
            });
            alert("Vui lòng thanh toán tiền mặt tại quầy!");
        });
    }

    // Chọn phương thức thanh toán bằng Chuyển khoản QR
    if (btnQr) {
        btnQr.addEventListener("click", () => {
            update(ref(db, "current_order"), {
                paymentMethod: "qr",
                status: "completed"
            });
            if (qrDisplay) {
                qrDisplay.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=ChuyenKhoanStore" alt="QR Code" style="margin-top:10px;">`;
                qrDisplay.classList.remove("hidden");
            }
        });
    }
});