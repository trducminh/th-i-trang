// Nội dung trình bày của trang (banner, bộ sưu tập, lookbook).
// Thiết kế database web_thoi_trang_ai không có bảng cho phần này nên nội dung để ở đây;
// số liệu thật (số thiết kế, giá, ảnh sản phẩm) được bổ sung từ MySQL trong server/api.ts.
// Ảnh: ảnh chụp thật từ Unsplash (https://unsplash.com/license).

export const HERO_SLIDES = [
  {
    "id": "slide-1",
    "tag": "Bộ sưu tập 2025",
    "title": "TINH HOA\nTHỜI TRANG\nTHIẾT KẾ",
    "description": "Khám phá sự kết hợp hoàn mỹ giữa chất liệu tự nhiên cao cấp và kỹ thuật cắt may chuẩn xác trong từng đường nét.",
    "image": "https://images.unsplash.com/photo-1571513800374-df1bbe650e56?auto=format&fit=crop&w=1200&q=80",
    "primaryCta": "KHÁM PHÁ NGAY",
    "primaryTarget": "products",
    "secondaryCta": "Xem Lookbook"
  },
  {
    "id": "slide-2",
    "tag": "K&M Bespoke Atelier",
    "title": "NGHỆ THUẬT\nMAY ĐO\nTHỦ CÔNG",
    "description": "Từng đường kim mũi chỉ được thực hiện bởi đội ngũ nghệ nhân lành nghề, tôn vinh phom dáng thanh lịch và khí chất riêng biệt.",
    "image": "https://images.unsplash.com/photo-1787505136296-1e8f0750e5ff?auto=format&fit=crop&w=1200&q=80",
    "primaryCta": "ĐẶT LỊCH TƯ VẤN",
    "primaryTarget": "collections",
    "secondaryCta": "Xem Lookbook"
  },
  {
    "id": "slide-3",
    "tag": "Sustainable Fabrics",
    "title": "CHẤT LIỆU\nTỰ NHIÊN\nBỀN VỮNG",
    "description": "Tuyển chọn gắt gao từ lụa tơ tằm Bảo Lộc, vải linen thô Pháp và len lông cừu Ý thân thiện với làn da và môi trường.",
    "image": "https://images.unsplash.com/photo-1764298493197-a1c1cce57800?auto=format&fit=crop&w=1200&q=80",
    "primaryCta": "XEM BỘ SƯU TẬP",
    "primaryTarget": "new-arrivals",
    "secondaryCta": "Xem Lookbook"
  }
];

/** designCount được đếm từ san_pham.bo_suu_tap */
export const COLLECTIONS = [
  {
    "id": "col-ss25",
    "category": "ss25",
    "seasonBadge": "Xuân Hè 2025",
    "tagLeft": "Mùa mới",
    "dateLabel": "03/2025",
    "title": "Urban Botanical",
    "description": "Linen mộc dệt thưa mềm mại phối cùng quần suông ống rộng thanh lịch, đậm chất Á Đông.",
    "fabricNote": "100% Linen dệt mộc",
    "shortCode": "SS25",
    "paletteLabel": "Xanh rêu • Be cát",
    "swatches": [
      "#2F5D50",
      "#D8D2C4",
      "#FFFFFF"
    ],
    "badgeColorClass": "bg-primary text-on-primary",
    "image": "https://images.unsplash.com/photo-1747396206869-75ea57b325ce?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "id": "col-fw24",
    "category": "fw24",
    "seasonBadge": "Thu Đông 2024",
    "tagLeft": "Di Sản May Đo",
    "dateLabel": "10/2024",
    "title": "Timeless Heritage",
    "description": "Tailoring kinh điển với len lông cừu Ý Super 120s Wool, blazer 6 khuy định hình khí chất.",
    "fabricNote": "Italian Virgin Wool",
    "shortCode": "Heritage",
    "paletteLabel": "Than xám • Camel",
    "swatches": [
      "#35322D",
      "#8C7662",
      "#E5BFA1"
    ],
    "badgeColorClass": "bg-secondary text-on-secondary",
    "image": "https://images.unsplash.com/photo-1618333453296-9e35280fd6b1?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "id": "col-evening",
    "category": "evening",
    "seasonBadge": "Atelier Evening",
    "tagLeft": "Silk Dạ Tiệc",
    "dateLabel": "Giới hạn",
    "title": "Silk & Sensuality",
    "description": "Đường cắt xéo vải bias-cut mềm mượt, lụa cát dệt tay 19-momme bắt sáng tự nhiên.",
    "fabricNote": "Lụa Bảo Lộc 100%",
    "shortCode": "Silk",
    "paletteLabel": "Champagne • Ngọc bích",
    "swatches": [
      "#E5C592",
      "#204F42",
      "#F5ECE1"
    ],
    "badgeColorClass": "bg-tertiary-container text-on-primary",
    "image": "https://images.unsplash.com/photo-1568252542512-9fe8fe9c87bb?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "id": "col-capsule",
    "category": "capsule",
    "seasonBadge": "Capsule",
    "tagLeft": "Tủ Đồ Tối Giản",
    "dateLabel": "Bền vững",
    "title": "Modern Monochrome",
    "description": "Tối ưu hóa đến 40 công thức phối đồ công sở, đứng phom và chất liệu chống nhăn.",
    "fabricNote": "Twill Cotton & Crepe",
    "shortCode": "Capsule",
    "paletteLabel": "Đen Onyx • Xám",
    "swatches": [
      "#181C1B",
      "#717975",
      "#FFFFFF"
    ],
    "badgeColorClass": "bg-inverse-surface text-inverse-on-surface",
    "image": "https://images.unsplash.com/photo-1609369350331-4f12b446d487?auto=format&fit=crop&w=1200&q=80"
  }
];

/** price, image lấy từ san_pham; salePrice = tổng giá giảm 10% */
export const LOOK_SETS = [
  {
    "id": "look-0",
    "navLabel": "Set 01: Smart Linen",
    "badgeLabel": "Phối Đồ Mẫu 01",
    "badgeClass": "bg-primary-fixed/40 text-on-primary-fixed-variant",
    "occasion": "Dành cho: Họp đối tác & Cafe cuối tuần",
    "title": "Smart Casual Linen Suite",
    "description": "Sự hòa trộn tinh tế giữa tính chỉn chu của áo blazer ve nhọn và độ rơi buông rủ êm ái từ quần ống suông be cát, tôn vinh thần thái tự tin, thanh tao.",
    "mainImage": "https://images.unsplash.com/photo-1604904612715-47bf9d9bc670?auto=format&fit=crop&w=1200&q=80",
    "lookTag": "Chạm điểm tag để xem chi tiết món đồ",
    "items": [
      {
        "id": "set0-item1",
        "productId": "P01",
        "indexLabel": "01. Áo Blazer Linen Xanh Rêu Mộc",
        "name": "Áo Blazer Linen Xanh Rêu Mộc",
        "spec": "Linen Pháp dệt sợi kép • Phom suông hiện đại",
        "sizeNote": "Size: S / M / L",
        "hotspotStyle": {
          "top": "28%",
          "left": "45%"
        }
      },
      {
        "id": "set0-item2",
        "productId": "P07",
        "indexLabel": "02. Áo Hai Dây Lụa Cát Ivory",
        "name": "Áo Hai Dây Lụa Cát Ivory",
        "spec": "Lụa tơ tằm Bảo Lộc • Viền may giấu chỉ",
        "sizeNote": "Size: S / M / L",
        "hotspotStyle": {
          "top": "42%",
          "left": "48%"
        }
      },
      {
        "id": "set0-item3",
        "productId": "P03",
        "indexLabel": "03. Quần Suông Cạp Cao Be Cát",
        "name": "Quần Suông Cạp Cao Be Cát",
        "spec": "Linen kết hợp Viscose mềm • Rủ dáng tôn chân dài",
        "sizeNote": "Size: S / M / L / XL",
        "hotspotStyle": {
          "bottom": "30%",
          "left": "52%"
        }
      }
    ]
  },
  {
    "id": "look-1",
    "navLabel": "Set 02: Executive Chic",
    "badgeLabel": "Phối Đồ Mẫu 02",
    "badgeClass": "bg-secondary-fixed text-on-secondary-fixed",
    "occasion": "Dành cho: Lãnh đạo & Sự kiện tài chính",
    "title": "Executive Chic Sartorial",
    "description": "Sức mạnh của phom dáng vai vuông nhẹ nhàng kết hợp cùng ve áo xếch cổ điển. Đẳng cấp may đo cao cấp định hình sự tự tin tuyệt đối.",
    "mainImage": "https://images.unsplash.com/photo-1616065297556-f05bc00c9a3e?auto=format&fit=crop&w=1200&q=80",
    "lookTag": "Look 02 • Executive Sartorial",
    "items": [
      {
        "id": "set1-item1",
        "productId": "P12",
        "indexLabel": "Áo Blazer Wool Than Ý 6 Khuy",
        "name": "Áo Blazer Wool Than Ý 6 Khuy",
        "spec": "100% Super 120s Wool • Đệm vai lông lạc đà",
        "sizeNote": "Size: S / M / L",
        "hotspotStyle": {
          "top": "30%",
          "left": "46%"
        }
      },
      {
        "id": "set1-item2",
        "productId": "P03",
        "indexLabel": "Quần Tây Xếp Ly Cạp Cao Đồng Bộ",
        "name": "Quần Tây Xếp Ly Cạp Cao Đồng Bộ",
        "spec": "Form đứng chuẩn dáng • Lót lụa habutai",
        "sizeNote": "Size: S / M / L",
        "hotspotStyle": {
          "bottom": "28%",
          "left": "50%"
        }
      }
    ]
  },
  {
    "id": "look-2",
    "navLabel": "Set 03: Sunset Cocktail",
    "badgeLabel": "Phối Đồ Mẫu 03",
    "badgeClass": "bg-tertiary-fixed text-on-tertiary-fixed",
    "occasion": "Dành cho: Tiệc tối thân mật & Rượu vang",
    "title": "Sunset Cocktail Ensemble",
    "description": "Chiếc đầm lụa cổ yếm xanh lục ngọc phối cùng khăn choàng dệt kim cashmere mỏng manh, mang đến vẻ quyến rũ tự nhiên và sang trọng.",
    "mainImage": "https://images.unsplash.com/photo-1777894851675-c787ecde9acb?auto=format&fit=crop&w=1200&q=80",
    "lookTag": "Look 03 • Sunset Cocktail",
    "items": [
      {
        "id": "set2-item1",
        "productId": "P02",
        "indexLabel": "Đầm Lụa Midi Cổ Yếm Xanh Ngọc",
        "name": "Đầm Lụa Midi Cổ Yếm Xanh Ngọc",
        "spec": "Lụa Satin 19-momme • Hở lưng nhẹ nhàng",
        "sizeNote": "Size: XS / S / M / L",
        "hotspotStyle": {
          "top": "36%",
          "left": "48%"
        }
      },
      {
        "id": "set2-item2",
        "productId": "P09",
        "indexLabel": "Khăn Choàng Cashmere Mỏng Ivory",
        "name": "Khăn Choàng Cashmere Mỏng Ivory",
        "spec": "Cashmere Mông Cổ dệt thưa mềm như mây",
        "sizeNote": "Standard",
        "hotspotStyle": {
          "top": "55%",
          "left": "44%"
        }
      }
    ]
  }
];
