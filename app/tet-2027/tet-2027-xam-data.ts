import { EXTRA_XAM_STICKS_A } from "./tet-2027-xam-extra-a";
import { EXTRA_XAM_STICKS_B } from "./tet-2027-xam-extra-b";

export type XamCategory = "all" | "career" | "wealth" | "love" | "family";

export type XamRank = "THƯỢNG THƯỢNG" | "THƯỢNG CÁT" | "TRUNG CÁT" | "TRUNG BÌNH";

export interface Tet2027XamStick {
  id: number;
  code: string;
  rank: XamRank;
  title: string;
  category: Exclude<XamCategory, "all">;
  poem: [string, string, string, string];
  summary: string;
  career: string;
  wealth: string;
  familyLove: string;
  advice: string;
  luckyNumbers: string;
  luckyColor: string;
  luckyDirection: string;
}

export const XAM_CATEGORIES: ReadonlyArray<{
  id: XamCategory;
  label: string;
}> = [
  { id: "all", label: "Tổng quát" },
  { id: "career", label: "Công danh" },
  { id: "wealth", label: "Tài lộc" },
  { id: "family", label: "Gia đạo" },
  { id: "love", label: "Tình duyên" },
];

const BASE_XAM_STICKS: readonly Tet2027XamStick[] = [
  {
    id: 1,
    code: "01",
    rank: "THƯỢNG THƯỢNG",
    title: "Kim Dương Khai Thái",
    category: "career",
    poem: [
      "Xuân sang Đinh Mùi ánh dương soi,",
      "Mây tan trời rộng bước lên ngôi.",
      "Chí bền vững bước đường công nghiệp,",
      "Quý nhân nâng đỡ phúc đầy vơi.",
    ],
    summary:
      "Quẻ Đại Cát đầu năm Đinh Mùi: vận khí khai thông mạnh mẽ, những dự định ấp ủ lâu nay gặp đúng thời điểm để bứt phá.",
    career: "Có cơ hội thăng tiến rõ rệt hoặc nhận trọng trách mới, được cấp trên và đồng nghiệp tin cậy.",
    wealth: "Thu nhập chính ổn định và có thêm khoản thưởng hoặc lộc từ dự án mới.",
    familyLove: "Gia đình hòa thuận, người thân ủng hộ hết lòng trên từng bước đi.",
    advice: "Mạnh dạn khởi sự ngay trong quý I, giữ chữ tín sẽ gặp quý nhân phương Đông.",
    luckyNumbers: "01 · 08 · 27",
    luckyColor: "Đỏ son · Vàng kim",
    luckyDirection: "Đông Nam",
  },
  {
    id: 2,
    code: "02",
    rank: "THƯỢNG THƯỢNG",
    title: "Tài Nguyên Quảng Tiến",
    category: "wealth",
    poem: [
      "Lộc biếc đầu cành nở rộ hoa,",
      "Bốn phương tụ thủy chảy về nhà.",
      "Kinh doanh buôn bán đều hanh tiến,",
      "Một vốn bốn lời phúc chẳng xa.",
    ],
    summary:
      "Cung Tài Bạch sáng rực, dòng tiền lưu thông hanh thông, đặc biệt thuận lợi cho kinh doanh, đầu tư dài hạn và mở rộng nguồn thu.",
    career: "Các thương vụ hợp tác ký kết suôn sẻ, dễ gặp đối tác uy tín.",
    wealth: "Tài lộc vượng phát từ cả nguồn chính lẫn nguồn phụ, tiền bạc tích lũy vững vàng.",
    familyLove: "Tài chính dư dả giúp cả nhà an tâm, có tin vui về nhà cửa hoặc tài sản.",
    advice: "Biết chia sẻ lộc đầu năm và quản lý dòng tiền kỷ luật để giữ phúc lâu bền.",
    luckyNumbers: "06 · 18 · 68",
    luckyColor: "Vàng đồng · Xanh ngọc",
    luckyDirection: "Chính Nam",
  },
  {
    id: 3,
    code: "03",
    rank: "THƯỢNG CÁT",
    title: "Thuận Buồm Xuôi Gió",
    category: "career",
    poem: [
      "Cánh buồm căng gió vượt trùng khơi,",
      "Sóng lặng trời thanh đẹp ý người.",
      "Mưu sự tại nhân thành tại đức,",
      "Công danh rạng rỡ khắp muôn nơi.",
    ],
    summary:
      "Mọi việc tiến triển êm xuôi hơn dự tính; những vướng mắc của năm cũ dần được tháo gỡ nhẹ nhàng.",
    career: "Dự án quan trọng về đích đúng hạn, thích hợp để học thêm kỹ năng mới hoặc mở rộng chuyên môn.",
    wealth: "Tiền bạc đều đặn, không lo túng thiếu, cuối năm có khoản dư đáng kể.",
    familyLove: "Không khí gia đình ấm áp, có dịp đi du lịch hoặc sum họp đông đủ.",
    advice: "Giữ nhịp độ đều đặn, tránh nóng vội khi mọi thứ đang đi đúng quỹ đạo.",
    luckyNumbers: "03 · 12 · 39",
    luckyColor: "Xanh lam · Trắng bạc",
    luckyDirection: "Chính Đông",
  },
  {
    id: 4,
    code: "04",
    rank: "THƯỢNG THƯỢNG",
    title: "Hòa Khí Sinh Tài",
    category: "family",
    poem: [
      "Trong nhà trên dưới thuận hòa vui,",
      "Xuân ấm mai vàng nở thắm tươi.",
      "Phúc đức tổ tiên luôn che chở,",
      "Bình an khang thái trọn đời người.",
    ],
    summary:
      "Gia đạo an yên là nền tảng lớn nhất năm Đinh Mùi; nhà cửa có hỷ khí, sức khỏe các thành viên đều vượng.",
    career: "Nhờ hậu phương vững chắc nên công việc cũng theo đó mà hanh thông.",
    wealth: "Tài lộc đến từ sự đồng lòng của gia đình hoặc việc quản lý chi tiêu khéo léo.",
    familyLove: "Hóa giải hiểu lầm cũ, thêm gắn kết; nhà có thể đón tin vui cưới hỏi hoặc thêm thành viên.",
    advice: "Dành nhiều thời gian cho bữa cơm gia đình và chăm sóc sức khỏe người lớn tuổi.",
    luckyNumbers: "02 · 09 · 24",
    luckyColor: "Hồng đào · Vàng kem",
    luckyDirection: "Tây Nam",
  },
  {
    id: 5,
    code: "05",
    rank: "THƯỢNG CÁT",
    title: "Đào Hoa Tương Phùng",
    category: "love",
    poem: [
      "Gió xuân phe phẩy cánh hoa đào,",
      "Duyên thắm trời xe chẳng phụ nhau.",
      "Tri kỷ gặp gỡ lòng phơi phới,",
      "Trăm năm gắn bó nghĩa trước sau.",
    ],
    summary:
      "Vận nhân duyên nở rộ, dễ gặp người tâm đầu ý hợp hoặc hâm nóng tình cảm thêm sâu đậm.",
    career: "Giao tiếp khéo léo, được mọi người yêu mến và sẵn lòng hỗ trợ.",
    wealth: "Chi tiêu cho các dịp gặp gỡ tăng nhẹ nhưng hoàn toàn trong tầm kiểm soát.",
    familyLove: "Người độc thân dễ nên duyên qua bạn bè giới thiệu; người có đôi thêm thấu hiểu và bền chặt.",
    advice: "Mở lòng đón nhận cơ hội mới và lắng nghe chân thành để tình cảm thêm bền lâu.",
    luckyNumbers: "05 · 14 · 52",
    luckyColor: "Hồng phấn · Đỏ rượu",
    luckyDirection: "Chính Tây",
  },
  {
    id: 6,
    code: "06",
    rank: "THƯỢNG CÁT",
    title: "Nhật Xuất Đông Phương",
    category: "career",
    poem: [
      "Vầng dương ló rạng phía trời Đông,",
      "Xua hết sương mù rạng núi sông.",
      "Bền chí rèn tâm qua thử thách,",
      "Thành công gặt hái thỏa chờ mong.",
    ],
    summary:
      "Sau giai đoạn tích lũy thầm lặng, năm 2027 là lúc công sức của bạn được ghi nhận xứng đáng.",
    career: "Thích hợp thi cử, ứng tuyển vị trí mới, hoặc công bố sản phẩm/dự án tâm huyết.",
    wealth: "Tăng tiến rõ rệt từ giữa năm trở đi nhờ hiệu quả công việc cao.",
    familyLove: "Tình cảm ổn định, đôi bên cùng động viên nhau phát triển.",
    advice: "Tập trung vào một mục tiêu trọng tâm thay vì dàn trải quá nhiều việc cùng lúc.",
    luckyNumbers: "07 · 19 · 79",
    luckyColor: "Cam san hô · Vàng rực",
    luckyDirection: "Chính Đông",
  },
  {
    id: 7,
    code: "07",
    rank: "TRUNG CÁT",
    title: "Tích Tiểu Thành Đại",
    category: "wealth",
    poem: [
      "Kiến tha lâu cũng đầy dần tổ,",
      "Nước chảy êm đềm thấm đất sâu.",
      "Chậm rãi vun bồi từng bước nhỏ,",
      "Cuối năm nhìn lại phúc tràn kho.",
    ],
    summary:
      "Tài lộc không đến ồ ạt nhưng cực kỳ bền chắc; tích lũy từng bước sẽ tạo nên thành quả bất ngờ vào cuối năm.",
    career: "Làm chắc từng khâu, uy tín nghề nghiệp tăng đều theo thời gian.",
    wealth: "Phù hợp tiết kiệm, đầu tư an toàn; tránh chạy theo lợi nhuận nóng.",
    familyLove: "Cuộc sống êm đềm, ít sóng gió, tình cảm bền bỉ theo năm tháng.",
    advice: "Kiên trì với kế hoạch dài hạn, hạn chế mua sắm cảm tính.",
    luckyNumbers: "04 · 16 · 48",
    luckyColor: "Nâu đất · Vàng nhạt",
    luckyDirection: "Đông Bắc",
  },
  {
    id: 8,
    code: "08",
    rank: "THƯỢNG THƯỢNG",
    title: "Quý Nhân Phù Trợ",
    category: "career",
    poem: [
      "Đi đường gặp bạn hiền nâng bước,",
      "Lúc khó có người sẵn sẻ chia.",
      "Tâm sáng việc lành trời chẳng phụ,",
      "Danh thành lợi toại rạng mùa xuân.",
    ],
    summary:
      "Vận quý nhân đặc biệt mạnh: bất cứ khi nào cần lời khuyên hoặc nguồn lực, bạn đều gặp đúng người giúp đỡ.",
    career: "Mở rộng mối quan hệ chuyên môn mang lại cơ hội lớn bất ngờ.",
    wealth: "Có lộc từ hợp tác, giới thiệu khách hàng hoặc cơ hội đầu tư đáng tin cậy.",
    familyLove: "Bạn bè, họ hàng gắn bó; dễ gặp người dẫn đường sáng suốt.",
    advice: "Chủ động kết nối, giữ thái độ khiêm nhường và biết ơn những người đồng hành.",
    luckyNumbers: "08 · 28 · 88",
    luckyColor: "Vàng hoàng kim · Đỏ thẫm",
    luckyDirection: "Tây Bắc",
  },
  {
    id: 9,
    code: "09",
    rank: "TRUNG CÁT",
    title: "Xuân Thảo Phùng Vũ",
    category: "family",
    poem: [
      "Cỏ xuân gặp trận mưa đầu hạ,",
      "Xanh tốt đâm chồi khắp nẻo quê.",
      "Sức khỏe dồi dào tâm nhẹ nhõm,",
      "Niềm vui nho nhỏ nối nhau về.",
    ],
    summary:
      "Năng lượng tươi mới giúp tinh thần và thể chất hồi phục rõ rệt, cuộc sống nhiều niềm vui giản dị mà đáng quý.",
    career: "Môi trường làm việc dễ chịu, ít áp lực hơn năm trước.",
    wealth: "Đủ đầy, có thêm khoản nhỏ ngoài dự kiến vào các tháng mùa hạ.",
    familyLove: "Không khí trong nhà nhẹ nhàng, mọi thành viên đều khỏe mạnh, vui vẻ.",
    advice: "Duy trì thói quen vận động, ngủ đủ giấc để giữ phong độ tốt suốt năm.",
    luckyNumbers: "03 · 15 · 36",
    luckyColor: "Xanh lá mạ · Trắng ngà",
    luckyDirection: "Đông Nam",
  },
  {
    id: 10,
    code: "10",
    rank: "THƯỢNG CÁT",
    title: "Song Hỷ Lâm Môn",
    category: "love",
    poem: [
      "Chim khách đầu cành báo tin vui,",
      "Cửa nhà rộn rã tiếng cười tươi.",
      "Một năm hai việc đều viên mãn,",
      "Hạnh phúc đong đầy tỏa khắp nơi.",
    ],
    summary:
      "Hỷ khí gõ cửa: năm Đinh Mùi dễ đón song song tin vui về tình cảm lẫn công việc hoặc học hành.",
    career: "Hoàn thành cột mốc quan trọng, được khen thưởng hoặc công nhận rộng rãi.",
    wealth: "Có lộc bất ngờ từ dịp lễ tết hoặc công việc tay trái.",
    familyLove: "Tình cảm chín muồi, thuận lợi cho đính ước, cưới hỏi hoặc tân gia.",
    advice: "Trân trọng từng khoảnh khắc sum vầy và mạnh dạn bày tỏ tình cảm.",
    luckyNumbers: "10 · 22 · 66",
    luckyColor: "Đỏ son · Hồng sen",
    luckyDirection: "Chính Nam",
  },
  {
    id: 11,
    code: "11",
    rank: "TRUNG CÁT",
    title: "Ngọc Ẩn Trong Đá",
    category: "career",
    poem: [
      "Ngọc quý nằm sâu trong khối đá,",
      "Giũa mài bền bỉ tất thành châu.",
      "Đừng ngại đường xa thêm chút sức,",
      "Hào quang tỏa sáng chẳng bao lâu.",
    ],
    summary:
      "Tiềm năng của bạn rất lớn; chỉ cần thêm chút kiên nhẫn trau dồi và hoàn thiện chi tiết là sẽ tỏa sáng nổi bật.",
    career: "Nửa đầu năm tập trung chuẩn bị và rèn chuyên môn, nửa cuối năm gặt hái rõ rệt.",
    wealth: "Ổn định, càng về cuối năm càng khởi sắc.",
    familyLove: "Sự chân thành và kiên nhẫn giúp hóa giải mọi khoảng cách.",
    advice: "Đừng vội nản khi kết quả chưa đến ngay; giá trị thật luôn được đền đáp xứng đáng.",
    luckyNumbers: "11 · 25 · 57",
    luckyColor: "Trắng ngọc · Xanh dương đậm",
    luckyDirection: "Chính Bắc",
  },
  {
    id: 12,
    code: "12",
    rank: "THƯỢNG CÁT",
    title: "Kim Ngọc Mãn Đường",
    category: "wealth",
    poem: [
      "Vàng ngọc đầy nhà phúc tự sinh,",
      "Cần lao liêm khiết giữ lòng mình.",
      "Bốn mùa lộc đến như hoa nở,",
      "An khang thịnh vượng đón bình minh.",
    ],
    summary:
      "Vận tài chính sáng sủa nhờ năng lực thực chất và chữ tín vững vàng; càng minh bạch càng gặp lộc lớn.",
    career: "Công việc mang lại giá trị kinh tế cao, có thể mở rộng quy mô hoặc tăng thu nhập.",
    wealth: "Tài sản tích lũy tăng tốt, thích hợp lập quỹ dự phòng và kế hoạch lớn.",
    familyLove: "Đời sống gia đình sung túc, con cháu chăm ngoan.",
    advice: "Giữ lối sống cân bằng, tránh phô trương và luôn ưu tiên chất lượng bền vững.",
    luckyNumbers: "09 · 18 · 99",
    luckyColor: "Vàng ánh kim · Đỏ đô",
    luckyDirection: "Tây Nam",
  },
  {
    id: 13,
    code: "13",
    rank: "TRUNG BÌNH",
    title: "Tĩnh Tâm Thủ Thành",
    category: "family",
    poem: [
      "Giữa chốn ồn ào giữ tĩnh tâm,",
      "Một lời nhẫn nhịn bớt sai lầm.",
      "Chờ thời thuận gió rồi dương cánh,",
      "Bình an giữ vững phúc càng thâm.",
    ],
    summary:
      "Quẻ nhắc giữ sự điềm tĩnh và chắc chắn: không cần vội vàng thay đổi lớn, giữ vững nền tảng hiện tại chính là thắng lợi.",
    career: "Ưu tiên hoàn thiện công việc hiện tại, kiểm tra kỹ giấy tờ và cam kết.",
    wealth: "Giữ tiền an toàn, hạn chế cho vay hoặc đầu tư theo lời đồn.",
    familyLove: "Nhường nhịn một câu là cửa nhà yên ấm; tránh tranh luận khi đang mệt mỏi.",
    advice: "Lấy tĩnh chế động, dành thời gian nghỉ ngơi để ra quyết định sáng suốt.",
    luckyNumbers: "05 · 13 · 30",
    luckyColor: "Xanh rêu · Be ấm",
    luckyDirection: "Chính Bắc",
  },
  {
    id: 14,
    code: "14",
    rank: "THƯỢNG CÁT",
    title: "Hạc Lượn Trời Cao",
    category: "career",
    poem: [
      "Cánh hạc tung bay giữa chín tầng,",
      "Tầm nhìn rộng mở đón mùa xuân.",
      "Đi xa học hỏi thêm tri thức,",
      "Danh tiếng vang xa khắp xa gần.",
    ],
    summary:
      "Vận dịch chuyển và mở mang tầm nhìn cực tốt: đi công tác, học hỏi, hoặc bước ra vùng an toàn sẽ đem lại bước ngoặt đẹp.",
    career: "Thuận lợi cho các công việc kết nối xa, công nghệ, sáng tạo hoặc học tập nâng cao.",
    wealth: "Tiền bạc đến từ năng lực chuyên môn và sự linh hoạt nắm bắt xu hướng.",
    familyLove: "Dù bận rộn vẫn giữ được sự kết nối ấm áp với người thương.",
    advice: "Đừng ngại thử hướng đi mới mẻ — chân trời rộng đang chờ bạn khám phá.",
    luckyNumbers: "14 · 21 · 45",
    luckyColor: "Xanh thiên thanh · Bạc",
    luckyDirection: "Tây Bắc",
  },
  {
    id: 15,
    code: "15",
    rank: "TRUNG CÁT",
    title: "Nguyệt Viên Hoa Hảo",
    category: "love",
    poem: [
      "Trăng tròn soi sáng vườn hoa thắm,",
      "Gió mát đưa hương dịu cõi lòng.",
      "Chân tình gửi trao không toan tính,",
      "Bình yên hạnh phúc mãi bên trong.",
    ],
    summary:
      "Tình cảm hài hòa, trong sáng và chân thành; những hiểu lầm nhỏ đều tan biến khi đôi bên cởi mở trò chuyện.",
    career: "Hợp tác nhóm ăn ý, dễ tìm được cộng sự chung chí hướng.",
    wealth: "Cân bằng thu chi tốt, cuộc sống thoải mái không áp lực.",
    familyLove: "Trăng tròn hoa nở — biểu tượng của sự viên mãn, ấm êm trong tình yêu và hôn nhân.",
    advice: "Giữ sự tinh tế trong những điều nhỏ bé hằng ngày để tình cảm luôn tươi mới.",
    luckyNumbers: "15 · 20 · 50",
    luckyColor: "Vàng trăng · Xanh navy",
    luckyDirection: "Chính Tây",
  },
  {
    id: 16,
    code: "16",
    rank: "THƯỢNG CÁT",
    title: "Vạn Sự Khởi Sắc",
    category: "wealth",
    poem: [
      "Đông qua xuân tới ấm muôn nhà,",
      "Cây khô đâm lộc trổ đầy hoa.",
      "Việc cũ tưởng chừng như khép lại,",
      "Bất ngờ mở lối đẹp như mơ.",
    ],
    summary:
      "Bước chuyển mình tích cực: những kế hoạch từng tạm dừng nay có cơ hội hồi sinh và mang về kết quả ngọt ngào.",
    career: "Một lời đề nghị hoặc cơ hội cũ quay lại với điều kiện tốt hơn trước.",
    wealth: "Có thể thu hồi khoản tiền cũ hoặc mở ra nguồn thu mới từ kỹ năng sẵn có.",
    familyLove: "Gặp lại bạn cũ, người thân xa lâu ngày mang đến nhiều niềm vui.",
    advice: "Đừng đóng sập cánh cửa với những mối duyên lành cũ, hãy nhìn mọi việc bằng góc nhìn mới.",
    luckyNumbers: "06 · 16 · 61",
    luckyColor: "Xanh ngọc lục bảo · Vàng",
    luckyDirection: "Đông Nam",
  },
  {
    id: 17,
    code: "17",
    rank: "TRUNG BÌNH",
    title: "Khổ Tận Cam Lai",
    category: "career",
    poem: [
      "Đầu năm đôi chút việc cần lo,",
      "Bền lòng vượt dốc sẽ qua đò.",
      "Sau cơn mưa lớn trời thêm sáng,",
      "Ngọt lành đền đáp sức người cho.",
    ],
    summary:
      "Đầu năm có vài thử thách nhỏ để rèn bản lĩnh, nhưng từ giữa năm trở đi mọi thứ chuyển biến rất thuận lợi.",
    career: "Đừng ngại nhận việc khó — chính việc khó sẽ giúp bạn khẳng định vị thế.",
    wealth: "Nửa đầu năm chi tiêu có kế hoạch, nửa cuối năm thu hoạch rủng rỉnh.",
    familyLove: "Cùng nhau vượt qua khó khăn nhỏ khiến tình cảm càng thêm sâu sắc.",
    advice: "Giữ tinh thần lạc quan, chia nhỏ việc lớn để xử lý từng bước gọn gàng.",
    luckyNumbers: "07 · 17 · 37",
    luckyColor: "Vàng hổ phách · Trắng",
    luckyDirection: "Đông Bắc",
  },
  {
    id: 18,
    code: "18",
    rank: "THƯỢNG THƯỢNG",
    title: "Phúc Lộc Song Toàn",
    category: "family",
    poem: [
      "Phúc đầy như biển lộc như non,",
      "Sức khỏe dồi dào dạ sắt son.",
      "Tết Đinh Mùi đến tràn sinh khí,",
      "An khang thịnh vượng trọn vuông tròn.",
    ],
    summary:
      "Quẻ cát tường trọn vẹn cả Phúc lẫn Lộc: sức khỏe dồi dào, tâm trí an vui, công việc và tài chính đều viên mãn.",
    career: "Vị thế vững vàng, mọi kế hoạch lớn đều có nền tảng thuận lợi để triển khai.",
    wealth: "Lộc đến tự nhiên, cả chính tài lẫn phụ tài đều khởi sắc.",
    familyLove: "Gia đình sum vầy, nhiều tiếng cười và năng lượng tích cực suốt cả năm.",
    advice: "Làm thêm việc thiện, lan tỏa niềm vui để phúc khí năm Đinh Mùi càng nhân đôi.",
    luckyNumbers: "18 · 27 · 86",
    luckyColor: "Đỏ hoàng gia · Vàng kim",
    luckyDirection: "Chính Nam",
  },
];

export const TET_2027_XAM_STICKS: readonly Tet2027XamStick[] = [
  ...BASE_XAM_STICKS,
  ...EXTRA_XAM_STICKS_A,
  ...EXTRA_XAM_STICKS_B,
];

export function drawRandomXam(
  category: XamCategory,
  excludeId?: number | null,
): Tet2027XamStick {
  const pool =
    category === "all"
      ? TET_2027_XAM_STICKS
      : TET_2027_XAM_STICKS.filter((stick) => stick.category === category);
  const candidates =
    excludeId != null && pool.length > 1
      ? pool.filter((stick) => stick.id !== excludeId)
      : pool;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx] ?? TET_2027_XAM_STICKS[0];
}
