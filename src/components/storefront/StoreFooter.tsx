import React, { useState } from "react";
import { useStore } from "../../context/StoreContext";

export const StoreFooter: React.FC = () => {
  const { navigate, showToast } = useStore();
  const [newsletterEmail, setNewsletterEmail] = useState("");

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    showToast(
      `Đăng ký nhận ưu đãi 10% thành công cho ${newsletterEmail.trim()}!`,
      "success"
    );
    setNewsletterEmail("");
  };

  return (
    <footer className="w-full bg-surface-container-low border-t border-outline-variant/30 relative z-10">
      <div className="max-w-[1440px] mx-auto px-margin-mobile md:px-margin lg:px-margin-desktop py-space-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-desktop">
          {/* Col 1: Brand */}
          <div className="space-y-space-md">
            <div className="flex items-center gap-space-sm">
              <div className="w-10 h-10 rounded bg-primary-container text-on-primary flex items-center justify-center font-bold font-title-md tracking-wider flex-shrink-0 shadow-sm">
                KM
              </div>
              <div className="flex flex-col">
                <span className="font-title-md text-title-md text-primary tracking-tight font-bold uppercase">
                  K&amp;M FASHION
                </span>
                <span className="font-caption text-caption text-secondary tracking-widest uppercase">
                  K&amp;M FASHION &amp; READY-TO-WEAR
                </span>
              </div>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
              Thương hiệu thời trang cao cấp thanh lịch hiện đại. Tôn vinh nét
              đẹp chuẩn mực qua từng thiết kế sang trọng và bền vững.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-space-sm py-space-xs bg-surface-container-highest text-primary font-label-sm text-label-sm uppercase rounded tracking-wider font-semibold">
                • K&amp;M FASHION EXPERIENCE
              </span>
              <button
                type="button"
                onClick={() => navigate("admin-login")}
                className="text-caption font-caption text-outline hover:text-primary underline underline-offset-4 transition-colors"
              >
                Admin Portal
              </button>
            </div>
          </div>

          {/* Col 2: Address & Hotline */}
          <div className="space-y-space-md">
            <h4 className="font-title-md text-title-md text-on-surface font-semibold">
              Địa chỉ &amp; Hotline
            </h4>
            <div className="space-y-space-sm font-body-sm text-body-sm text-on-surface-variant">
              <p className="flex items-start gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[18px] mt-0.5">
                  location_on
                </span>
                <span>128 Hai Bà Trưng, P. Đa Kao, Q.1, TP.HCM</span>
              </p>
              <p className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[18px]">
                  call
                </span>
                <span>Hotline: 1900 6868</span>
              </p>
              <p className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[18px]">
                  mail
                </span>
                <span>Email: contact@kmfashion.vn</span>
              </p>
              <p className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[18px]">
                  schedule
                </span>
                <span>Giờ mở cửa: 08:30 - 22:00 hàng ngày</span>
              </p>
            </div>
          </div>

          {/* Col 3: Support Policies */}
          <div className="space-y-space-md">
            <h4 className="font-title-md text-title-md text-on-surface font-semibold">
              Chính sách hỗ trợ
            </h4>
            <ul className="space-y-space-sm font-body-sm text-body-sm text-on-surface-variant">
              {[
                {
                  label: "Đổi trả trong 7 ngày",
                  msg: "Chính sách đổi size và đổi mẫu linh hoạt trong vòng 7 ngày trên toàn quốc.",
                },
                {
                  label: "Hướng dẫn chọn size",
                  msg: "Quý khách có thể hỏi Stylist AI để được đo và chọn size chuẩn xác.",
                },
                {
                  label: "Vận chuyển & Giao nhận",
                  msg: "Miễn phí vận chuyển toàn quốc cho đơn hàng từ 1.000.000 đ.",
                },
                {
                  label: "Bảo hành sản phẩm",
                  msg: "Miễn phí sửa gấu, hạ eo và bảo dưỡng phụ kiện trọn đời sản phẩm.",
                },
                {
                  label: "Thanh toán an toàn",
                  msg: "Hỗ trợ VietQR, Thẻ quốc tế, Ví điện tử và COD kiểm hàng.",
                },
              ].map((policy) => (
                <li key={policy.label}>
                  <button
                    type="button"
                    onClick={() => showToast(policy.msg, "info")}
                    className="hover:text-primary transition-colors flex items-center gap-space-xs text-left"
                  >
                    <span className="material-symbols-outlined text-outline text-[14px]">
                      arrow_forward
                    </span>
                    <span>{policy.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Newsletter */}
          <div className="space-y-space-md">
            <h4 className="font-title-md text-title-md text-on-surface font-semibold">
              Đăng ký &amp; Kết nối
            </h4>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Đăng ký nhận bản tin thời trang để nhận ngay ưu đãi 10% cho đơn
              hàng đầu tiên (mã <strong className="text-primary">MINH10</strong>
              ).
            </p>
            <form
              onSubmit={handleSubscribe}
              className="flex items-center gap-space-xs"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Email của quý khách"
                className="w-full px-space-md py-2 bg-surface-container-lowest border border-outline-variant rounded font-body-sm text-body-sm text-on-surface focus:border-primary outline-none"
              />
              <button
                type="submit"
                className="px-space-md py-2 bg-primary text-on-primary font-label-md text-label-md rounded hover:bg-primary-container transition-colors whitespace-nowrap"
              >
                Gửi
              </button>
            </form>
            <div className="flex items-center gap-space-md pt-space-xs text-on-surface-variant">
              <button
                type="button"
                aria-label="Facebook"
                onClick={() =>
                  showToast("Kết nối cộng đồng K&M Fashion trên Facebook.", "info")
                }
                className="p-space-xs hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">
                  public
                </span>
              </button>
              <button
                type="button"
                aria-label="Instagram"
                onClick={() =>
                  showToast(
                    "Theo dõi @kmfashion.atelier trên Instagram.",
                    "info"
                  )
                }
                className="p-space-xs hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">
                  photo_camera
                </span>
              </button>
              <button
                type="button"
                aria-label="TikTok"
                onClick={() =>
                  showToast("Khám phá video hậu trường Atelier K&M.", "info")
                }
                className="p-space-xs hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">
                  play_circle
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-space-xl pt-space-md border-t border-outline-variant/30 flex flex-col md:flex-row items-center justify-between gap-space-sm font-caption text-caption text-outline">
          <p>© 2025 K&amp;M Fashion. All rights reserved.</p>
          <p className="tracking-wider uppercase">
            Phong cách thanh lịch &amp; Thời thượng hiện đại
          </p>
        </div>
      </div>
    </footer>
  );
};
