export type HaiLocTier = "KIM LỘC" | "ĐẠI LỘC" | "CÁT LỘC";

export type HaiLocCategory = "Tài Lộc" | "Công Danh" | "Bình An" | "Gia Đạo";

export interface Tet2027HaiLocItem {
  id: number;
  calligraphy: string;
  title: string;
  tier: HaiLocTier;
  category: HaiLocCategory;
  luckyAmount: string;
  couplet: [string, string];
  message: string;
  luckyAction: string;
}

export const TREE_ENVELOPE_SEALS = [
  "PHÚC",
  "LỘC",
  "THỌ",
  "TÀI",
  "AN",
  "PHÁT",
  "CÁT",
  "VƯỢNG",
  "XUÂN",
] as const;

export const TET_2027_HAI_LOC_ITEMS: readonly Tet2027HaiLocItem[] = [
  // KIM LỘC (Hiếm — đặc biệt)
  {
    id: 1,
    calligraphy: "PHÚC",
    title: "Kim Lộc Đại Phú Quý",
    tier: "KIM LỘC",
    category: "Tài Lộc",
    luckyAmount: "999.999đ",
    couplet: [
      "Đinh Mùi khai vận rạng non sông,",
      "Phú quý vinh hoa tụ một lòng.",
    ],
    message:
      "Lộc vàng hiếm có đầu năm! Năm 2027 mở ra nhiều cơ hội bứt phá mạnh mẽ, nguồn lực dồi dào, làm việc lớn dễ gặp quý nhân nâng đỡ.",
    luckyAction: "Gửi một lời chúc chân thành tới người bạn trân quý nhất hôm nay.",
  },
  {
    id: 2,
    calligraphy: "LỘC",
    title: "Kim Lộc Vạn Sự Như Ý",
    tier: "KIM LỘC",
    category: "Công Danh",
    luckyAmount: "888.888đ",
    couplet: [
      "Xuân sang muôn dặm nở hoa vàng,",
      "Sự nghiệp hanh thông bước vẻ vang.",
    ],
    message:
      "Cát khí hội tụ rực rỡ: mọi kế hoạch ấp ủ bấy lâu đều có thời cơ chín muồi để triển khai và gặt hái thành quả xứng đáng.",
    luckyAction: "Viết xuống 1 mục tiêu quan trọng nhất của năm 2027 để khai bút đầu xuân.",
  },
  {
    id: 3,
    calligraphy: "CÁT",
    title: "Đinh Mùi Đại Cát Tường",
    tier: "KIM LỘC",
    category: "Gia Đạo",
    luckyAmount: "686.868đ",
    couplet: [
      "Trong nhà hòa thuận tựa mùa xuân,",
      "Ngoài ngõ bình an đón phúc phần.",
    ],
    message:
      "Phúc đức viên mãn, gia đạo ấm êm, sức khỏe bền bỉ và tinh thần luôn nhẹ nhàng, sáng suốt trước mọi biến động.",
    luckyAction: "Dành thời gian sum vầy, uống trà hoặc chụp một tấm ảnh kỷ niệm cùng gia đình.",
  },

  // ĐẠI LỘC
  {
    id: 4,
    calligraphy: "TÀI",
    title: "Tấn Tài Tấn Lộc",
    tier: "ĐẠI LỘC",
    category: "Tài Lộc",
    luckyAmount: "688.000đ",
    couplet: [
      "Tài nguyên cuồn cuộn chảy về kho,",
      "Lộc biếc đâm chồi chẳng ngại lo.",
    ],
    message:
      "Tài vận khởi sắc ngay từ những tháng đầu năm, có thêm nguồn thu mới hoặc cơ hội hợp tác sinh lời bền vững.",
    luckyAction: "Sắp xếp lại góc làm việc gọn gàng để đón luồng sinh khí mới.",
  },
  {
    id: 5,
    calligraphy: "PHÁT",
    title: "Khai Xuân Đại Phát",
    tier: "ĐẠI LỘC",
    category: "Tài Lộc",
    luckyAmount: "568.000đ",
    couplet: [
      "Đầu năm mở cửa đón thần tài,",
      "Buôn may bán đắt lộc nối dài.",
    ],
    message:
      "Mọi giao dịch, dự án và kế hoạch tài chính trong năm Đinh Mùi đều hanh thông, tiến độ trôi chảy hơn mong đợi.",
    luckyAction: "Giữ một tờ tiền mới hoặc bao lì xì đỏ trong ví để lấy vía may mắn.",
  },
  {
    id: 6,
    calligraphy: "ĐẠT",
    title: "Mã Đáo Thành Công",
    tier: "ĐẠI LỘC",
    category: "Công Danh",
    luckyAmount: "202.700đ",
    couplet: [
      "Vững chí bền gan vượt dặm dài,",
      "Tin vui thắng lợi rạng tương lai.",
    ],
    message:
      "Những nỗ lực âm thầm của bạn sẽ được ghi nhận xứng đáng. Năm 2027 là năm của sự thăng tiến và khẳng định bản lĩnh.",
    luckyAction: "Chủ động kết nối lại với một đồng nghiệp hoặc đối tác cũ đầu năm.",
  },
  {
    id: 7,
    calligraphy: "VƯỢNG",
    title: "Hưng Vượng Bền Lâu",
    tier: "ĐẠI LỘC",
    category: "Tài Lộc",
    luckyAmount: "388.000đ",
    couplet: [
      "Gốc rễ vững vàng cây trổ lộc,",
      "Tâm sáng việc lành phúc tự sang.",
    ],
    message:
      "Dòng tiền ổn định, tích lũy tăng dần theo từng quý. Càng kiên trì với nền tảng vững chắc, thành quả càng rực rỡ.",
    luckyAction: "Lập một khoản tiết kiệm nhỏ mang tên “Quỹ Lộc Xuân 2027”.",
  },
  {
    id: 8,
    calligraphy: "HƯNG",
    title: "Quý Nhân Phù Trợ",
    tier: "ĐẠI LỘC",
    category: "Công Danh",
    luckyAmount: "268.000đ",
    couplet: [
      "Đi đâu cũng gặp bạn hiền hòa,",
      "Việc khó hóa êm chẳng ngại xa.",
    ],
    message:
      "Nhân duyên công việc thuận lợi, dễ gặp người chỉ dẫn đúng lúc giúp tháo gỡ vướng mắc và mở ra hướng đi mới.",
    luckyAction: "Gửi lời cảm ơn đến người đã giúp đỡ bạn trong năm qua.",
  },
  {
    id: 9,
    calligraphy: "THỌ",
    title: "An Khang Trường Thọ",
    tier: "ĐẠI LỘC",
    category: "Bình An",
    luckyAmount: "369.000đ",
    couplet: [
      "Thân tâm khỏe mạnh tựa tùng bách,",
      "Ngày tháng an nhiên rạng nụ cười.",
    ],
    message:
      "Sức khỏe dồi dào, năng lượng tích cực tràn đầy. Giữ nhịp sống điều độ sẽ giúp bạn làm việc hiệu quả suốt cả năm.",
    luckyAction: "Bắt đầu ngày mới bằng 10 phút hít thở sâu hoặc đi dạo nắng sớm.",
  },
  {
    id: 10,
    calligraphy: "HỶ",
    title: "Song Hỷ Lâm Môn",
    tier: "ĐẠI LỘC",
    category: "Gia Đạo",
    luckyAmount: "288.000đ",
    couplet: [
      "Tin vui nối tiếp đến bên thềm,",
      "Ấm áp sum vầy trọn nghĩa tình.",
    ],
    message:
      "Năm mới đón nhiều niềm vui bất ngờ trong gia đình và các mối quan hệ thân thiết, tình cảm ngày càng gắn bó.",
    luckyAction: "Chia sẻ một kỷ niệm vui ngày Tết với người thân hoặc bạn bè.",
  },

  // CÁT LỘC
  {
    id: 11,
    calligraphy: "AN",
    title: "Tâm An Vạn Sự An",
    tier: "CÁT LỘC",
    category: "Bình An",
    luckyAmount: "168.000đ",
    couplet: [
      "Giữ lòng bình thản giữa dòng đời,",
      "Mây tan nắng ấm tự tìm tới.",
    ],
    message:
      "Sự bình tĩnh và sáng suốt là chiếc chìa khóa vàng giúp bạn biến thử thách thành cơ hội trong năm Đinh Mùi.",
    luckyAction: "Thưởng thức một tách trà ấm và tạm gác âu lo sang một bên.",
  },
  {
    id: 12,
    calligraphy: "XUÂN",
    title: "Xuân Mới Rạng Rỡ",
    tier: "CÁT LỘC",
    category: "Bình An",
    luckyAmount: "188.000đ",
    couplet: [
      "Hoa mai khoe sắc đón bình minh,",
      "Năm mới tươi vui rạng ánh tình.",
    ],
    message:
      "Một khởi đầu tươi mới đầy hứng khởi, mang lại cảm hứng sáng tạo và nhiều trải nghiệm đáng nhớ suốt bốn mùa.",
    luckyAction: "Trang trí thêm một sắc vàng hoặc đỏ tươi cho không gian sống.",
  },
  {
    id: 13,
    calligraphy: "TRÍ",
    title: "Trí Tuệ Khai Thông",
    tier: "CÁT LỘC",
    category: "Công Danh",
    luckyAmount: "179.000đ",
    couplet: [
      "Học rộng hiểu sâu đường thêm mở,",
      "Sáng ý hay lời việc chóng thành.",
    ],
    message:
      "Đầu óc minh mẫn, học nhanh hiểu sâu. Rất thích hợp để trau dồi kỹ năng mới, thi cử hoặc triển khai ý tưởng sáng tạo.",
    luckyAction: "Đọc vài trang sách hay hoặc ghi lại một ý tưởng mới nảy ra hôm nay.",
  },
  {
    id: 14,
    calligraphy: "TƯỜNG",
    title: "Cát Tường Như Ý",
    tier: "CÁT LỘC",
    category: "Gia Đạo",
    luckyAmount: "186.000đ",
    couplet: [
      "Gió xuân nhẹ thổi đưa hương lành,",
      "Mọi sự êm đềm đẹp ý xanh.",
    ],
    message:
      "Cuộc sống hài hòa, ít sóng gió. Những điều tưởng chừng nhỏ bé lại mang đến niềm vui lớn và may mắn bất ngờ.",
    luckyAction: "Nở một nụ cười thật tươi và nói lời dễ nghe với mọi người xung quanh.",
  },
  {
    id: 15,
    calligraphy: "HÒA",
    title: "Gia Hòa Vạn Sự Hưng",
    tier: "CÁT LỘC",
    category: "Gia Đạo",
    luckyAmount: "199.000đ",
    couplet: [
      "Trên dưới thuận hòa nhà thêm ấm,",
      "Đồng lòng góp sức lộc thêm dày.",
    ],
    message:
      "Sự đồng thuận và thấu hiểu trong gia đình chính là hậu phương vững chắc giúp mọi thành viên cùng tiến xa trong năm 2027.",
    luckyAction: "Dành một lời khen hoặc cử chỉ quan tâm nhỏ cho người thân trong nhà.",
  },
  {
    id: 16,
    calligraphy: "THUẬN",
    title: "Thuận Buồm Xuôi Gió",
    tier: "CÁT LỘC",
    category: "Công Danh",
    luckyAmount: "166.000đ",
    couplet: [
      "Cánh buồm căng gió vượt trùng khơi,",
      "Bến đỗ thành công đã rạng ngời.",
    ],
    message:
      "Các chuyến đi xa, kế hoạch đổi mới hoặc dự án dài hạn đều gặp thiên thời địa lợi, ít gặp trở ngại.",
    luckyAction: "Lên lịch cho một chuyến đi hoặc kế hoạch trải nghiệm mới trong năm nay.",
  },
  {
    id: 17,
    calligraphy: "MINH",
    title: "Tiền Đồ Sáng Lạn",
    tier: "CÁT LỘC",
    category: "Công Danh",
    luckyAmount: "228.000đ",
    couplet: [
      "Ánh dương soi tỏ bước chân đi,",
      "Vững tin phía trước chẳng ngại chi.",
    ],
    message:
      "Con đường phía trước ngày càng rõ ràng, quyết định đưa ra đầu năm mang lại giá trị tích cực lâu dài.",
    luckyAction: "Ưu tiên hoàn thành một việc nhỏ còn dang dở để mở lối hanh thông.",
  },
  {
    id: 18,
    calligraphy: "DUYÊN",
    title: "Thiện Duyên Hội Ngộ",
    tier: "CÁT LỘC",
    category: "Gia Đạo",
    luckyAmount: "158.000đ",
    couplet: [
      "Hữu duyên gặp gỡ kết tâm giao,",
      "Tình thân nghĩa đẹp mãi dạt dào.",
    ],
    message:
      "Năm mới mở rộng vòng kết nối tích cực, dễ gặp người đồng điệu về tư duy, công việc lẫn tình cảm.",
    luckyAction: "Mở lòng đón nhận một lời mời gặp gỡ hoặc trò chuyện đầu xuân.",
  },
];

export function pickRandomHaiLoc(excludeId?: number | null): Tet2027HaiLocItem {
  // Weighted slightly toward CÁT LỘC & ĐẠI LỘC while keeping KIM LỘC exciting (~18% chance)
  const pool = TET_2027_HAI_LOC_ITEMS.filter((item) => item.id !== excludeId);
  const roll = Math.random();
  let targetTier: HaiLocTier = "CÁT LỘC";
  if (roll < 0.18) {
    targetTier = "KIM LỘC";
  } else if (roll < 0.62) {
    targetTier = "ĐẠI LỘC";
  }
  const tierPool = pool.filter((item) => item.tier === targetTier);
  const finalPool = tierPool.length > 0 ? tierPool : pool;
  return finalPool[Math.floor(Math.random() * finalPool.length)] ?? TET_2027_HAI_LOC_ITEMS[0];
}
