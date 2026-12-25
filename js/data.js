// ===== Dữ liệu game: nguyên liệu, khách, chương, cốt truyện =====

const ING = {
  pate:   { name: 'Pate',        price: 3 },
  bo:     { name: 'Bơ',          price: 2 },
  cha:    { name: 'Chả lụa',     price: 5 },
  xiumai: { name: 'Xíu mại',     price: 6 },
  thit:   { name: 'Thịt nướng',  price: 7, grill: true },
  trung:  { name: 'Trứng ốp la', price: 5, grill: true },
  duaLeo: { name: 'Dưa leo',     price: 1 },
  doChua: { name: 'Đồ chua',     price: 1 },
  ngo:    { name: 'Ngò',         price: 1 },
  hanh:   { name: 'Hành lá',     price: 1 },
  ot:     { name: 'Ớt',          price: 1 },
  xiDau:  { name: 'Xì dầu',      price: 1 }
};
// Thứ tự xếp lớp khi vẽ và khi hiển thị đơn
const ING_ORDER = ['pate', 'bo', 'cha', 'xiumai', 'thit', 'trung', 'duaLeo', 'doChua', 'ngo', 'hanh', 'ot', 'xiDau'];
// Ô nguyên liệu trên quầy (thịt, trứng lấy từ bếp)
const COUNTER_ING = ['pate', 'bo', 'cha', 'xiumai', 'duaLeo', 'doChua', 'ngo', 'hanh', 'ot', 'xiDau'];
const CAT = {
  fill: ['cha', 'xiumai', 'thit', 'trung'],
  extra: ['duaLeo', 'doChua', 'ngo', 'hanh', 'ot', 'xiDau']
};
// Chương mở khóa nguyên liệu
const UNLOCK = { pate: 1, cha: 1, duaLeo: 1, doChua: 1, ngo: 1, bo: 2, ot: 2, thit: 3, xiDau: 4, hanh: 5, xiumai: 6, trung: 8 };

// ===== Quầy nước (mở từ chương 4) =====
const DRINK = {
  tra:  { name: 'Trà đá',        short: 'Trà đá',   price: 3, time: 1.2 },
  mia:  { name: 'Nước mía',      short: 'Nước mía', price: 5, time: 3 },
  cafe: { name: 'Cà phê sữa đá', short: 'Cà phê',   price: 7, time: 5 }
};
const DRINK_KEYS = ['tra', 'mia', 'cafe'];

// Trang chợ đồ cũ xuất hiện trong chương 11
const REMARKET_URL = 'https://remarketvn.work/';

// Đợt SALE trên ReMarket: lúc sinh viên chuyển trọ, đồ cũ được pass lại giá rẻ
const SALE_REASONS = [
  'Đầu kỳ mới: sinh viên chuyển trọ, pass lại đồ cũ giá rẻ',
  'Cuối kỳ: sinh viên dọn phòng về quê, thanh lý gấp',
  'Mùa tốt nghiệp: dọn ký túc xá, đồ còn tốt bán rẻ',
  'Hết hợp đồng thuê: cả dãy trọ chuyển đi, thanh lý đồ bếp',
  'Nghỉ hè: sinh viên gửi bán đồ trước khi về quê',
  'Tân sinh viên nhập học: đàn anh đàn chị pass đồ lại'
];
const SALE_OFFS = [0.3, 0.4, 0.5];
const SALE_DAYS = 3;          // số ngày bán đợt sale kéo dài
const SALE_CHANCE = 0.1;      // khả năng mở sale sau mỗi ngày
const SALE_MAX_WAIT = 9;      // quá số ngày này chưa có sale thì chắc chắn có
const DRINK_UNLOCK = 4;
const DRINK_CHANCE = 0.4;
// Loại khách nào hay gọi nước gì
const DRINK_PREF = {
  hocsinh: { tra: 3, mia: 4, cafe: 0 },
  tho:     { tra: 5, mia: 2, cafe: 2 },
  voi:     { tra: 1, mia: 1, cafe: 5 },
  tay:     { tra: 1, mia: 4, cafe: 3 },
  quen:    { tra: 3, mia: 2, cafe: 3 }
};

const CTYPES = {
  thuong:  { name: 'Khách',        patience: 1.0,  tip: 1.0, qty: 1 },
  hocsinh: { name: 'Học sinh',     patience: 0.75, tip: 0.7, qty: 1 },
  tho:     { name: 'Thợ hồ',       patience: 1.35, tip: 1.0, qty: 2 },
  voi:     { name: 'Khách vội',    patience: 0.55, tip: 2.0, qty: 1 },
  quen:    { name: 'Khách quen',   patience: 1.6,  tip: 1.5, qty: 1 },
  kieng:   { name: 'Khách kỹ tính', patience: 1.0, tip: 1.4, qty: 1, strict: true },
  tay:     { name: 'Du khách',     patience: 1.15, tip: 2.2, qty: 1, hidden: true },
  tet:     { name: 'Đơn Tết',      patience: 2.0,  tip: 1.5, qty: 3 },
  bian:    { name: 'Khách bí ẩn',  patience: 0.95, tip: 3.0, qty: 1, hidden: true, strict: true }
};

// Ngoại hình nhân vật trong truyện
const PORTRAITS = {
  'Đức':          { skin: '#f1c9a0', hairCol: '#1d1a19', hair: 'short', shirt: '#2f7fc1', apron: true, seed: 1 },
  'Ngoại':       { skin: '#e9bf98', hairCol: '#c9c4bd', hair: 'bun', shirt: '#7a3d8a', glasses: true, seed: 2 },
  'Tèo':         { skin: '#d9a06e', hairCol: '#1d1a19', hair: 'spiky', shirt: '#f2c14e', hat: 'cap', seed: 3 },
  'Ông Hoàng':   { skin: '#efc39b', hairCol: '#4a4a4a', hair: 'slick', shirt: '#222222', tie: true, mustache: true, seed: 4 },
  'Cô Sáu':      { skin: '#e0ac82', hairCol: '#2b211c', hair: 'long', shirt: '#3c9a5f', hat: 'nonla', seed: 5 },
  'Chú Bảy':     { skin: '#c68863', hairCol: '#1d1a19', hair: 'short', shirt: '#5c677d', hat: 'helmet', vest: true, mustache: true, seed: 6 },
  'Vy':          { skin: '#f5d2b0', hairCol: '#5a3825', hair: 'long', shirt: '#ef6f9a', seed: 7 },
  'Khách bí ẩn': { skin: '#e8b98f', hairCol: '#1d1a19', hair: 'short', shirt: '#1b1b1b', hat: 'fedora', sunglasses: true, seed: 8 }
};

// ===== 13 chương, mỗi chương 4 ngày =====
const CH = [
  {
    name: 'Đầu hẻm', theme: 'hem', types: { thuong: 1 },
    desc: 'Chiếc xe bánh mì bốn mươi năm tuổi của ngoại, ở đầu một con hẻm nhỏ.',
    tip: 'Bấm THÙNG BÁNH MÌ, chờ bánh giòn, đưa lên THỚT, thêm nguyên liệu theo đơn rồi bấm vào KHÁCH để giao.',
    days: ['Ngày đầu tiên', 'Khách quen của ngoại', 'Sáng chủ nhật', 'Cả hẻm xếp hàng'],
    intro: [
      ['', 'Sài Gòn, một buổi sáng đầu mùa khô.'],
      ['Đức', 'Ngoại ơi! Con về rồi nè. Con nghỉ việc ở công ty rồi...'],
      ['Ngoại', 'Về là tốt. Lưng ngoại dạo này đau quá, đứng bán không nổi nữa.', 'sad'],
      ['Ngoại', 'Chiếc xe này ngoại đẩy bốn mươi năm. Con giữ nó giùm ngoại nghen?'],
      ['Đức', 'Con... con chưa làm ổ bánh mì nào hết á ngoại.', 'sad'],
      ['Ngoại', 'Dễ mà. Nướng bánh cho giòn, phết pate, kẹp chả, thêm rau. Khách gọi gì đưa nấy.'],
      ['Tèo', 'Anh Đức! Em là Tèo nhà kế bên. Em phụ anh rao hàng nha, trả công em một ổ là được!']
    ],
    outro: [
      ['Tèo', 'Bốn ngày bán sạch bách! Người trong hẻm khen anh làm y chang ngoại.'],
      ['Ngoại', 'Được đó con. Mà trong hẻm ít người. Giờ tan trường mới đông nghen.'],
      ['Đức', 'Vậy mai mình đẩy xe ra cổng trường!'],
      ['Tèo', 'Anh Đức, có tiền dành dụm rồi thì lên ReMarket săn đồ cũ về nâng cấp xe nè. Lò, bếp, quạt, cái gì cũng có người pass lại.'],
      ['Đức', 'ReMarket hả? Cái chợ đồ cũ mà bạn anh ở Hòa Lạc hay xài. Rẻ mà còn tốt, để anh lên coi thử!']
    ]
  },
  {
    name: 'Cổng trường', theme: 'school', types: { thuong: 2, hocsinh: 5 },
    desc: 'Học sinh ùa ra khi trống đánh. Tụi nhỏ lẹ lắm, chờ lâu là đi liền.',
    tip: 'Học sinh ít kiên nhẫn. Món mới: BƠ và ỚT.',
    days: ['Giờ tan trường', 'Thi cuối kỳ', 'Hội thao', 'Lễ bế giảng'],
    intro: [
      ['', 'Cổng trường THCS Hoa Sen, mười một giờ trưa.'],
      ['Tèo', 'Trống đánh là tụi học sinh ùa ra như ong vỡ tổ đó anh!'],
      ['Đức', 'Mình có thêm bơ với ớt rồi. Nhìn kỹ đơn từng đứa nha.'],
      ['Tèo', 'Đứa nào chờ lâu là chạy qua quán chè bên kia liền á!']
    ],
    outro: [
      ['Tèo', 'Tụi nhỏ đặt tên xe mình là "xe bánh mì thần tốc" luôn!'],
      ['', 'Một người đàn ông đội nón bảo hộ đứng nhìn từ xa...'],
      ['Chú Bảy', 'Cậu nhỏ, tôi là Bảy, cai công trình đầu đường. Anh em thợ tôi ba chục người, cậu lo nổi bữa sáng không?'],
      ['Đức', 'Dạ nổi chứ chú!']
    ]
  },
  {
    name: 'Công trường', theme: 'site', types: { thuong: 2, tho: 4, hocsinh: 1 },
    desc: 'Anh em thợ hồ làm nặng, mỗi người mua hai ổ một lần.',
    tip: 'Thợ hồ mua 2 ổ. Món mới: THỊT NƯỚNG. Bấm khay thịt để nướng, chín nâu thì bấm vào để kẹp vào bánh.',
    days: ['Ca sáng', 'Đổ bê tông', 'Tăng ca', 'Ngày cất nóc'],
    intro: [
      ['Ngoại', 'Thợ hồ làm nặng, phải có thịt nướng mới đủ sức. Đây, công thức ướp thịt của ngoại.'],
      ['Ngoại', 'Nhớ canh lửa. Lấy ra sớm thì sống, để lâu thì cháy khét.'],
      ['Chú Bảy', 'Mỗi anh em mua hai ổ một lần đó nghen. Làm cho kịp!']
    ],
    outro: [
      ['Chú Bảy', 'Ngon! Từ mai tôi giới thiệu cho mấy công trình khác.'],
      ['Tèo', 'Anh Đức ơi, chợ sáng mới cho thuê sạp đầu chợ kìa. Mình ra đó đi!']
    ]
  },
  {
    name: 'Chợ sáng', theme: 'market', types: { thuong: 4, hocsinh: 1, tho: 1, quen: 1 },
    desc: 'Sạp đầu chợ đông đúc, và một đối thủ đáng gờm xuất hiện.',
    tip: 'Mới: XÌ DẦU và QUẦY NƯỚC. Khách gọi nước thì bấm máy để pha, xong bấm vào khách để giao. Ngày 4 là THÁCH ĐẤU!',
    days: ['Sạp đầu chợ', 'Phiên chợ rằm', 'Sáng mưa phùn', 'Thách đấu Hoàng Gia'],
    challenge: [4],
    intro: [
      ['Cô Sáu', 'Cô Sáu bán nước mía kế bên nè. Thêm chút xì dầu, khách chợ này mê lắm con.'],
      ['Cô Sáu', 'Mà bán bánh mì không có nước, khách nghẹn sao con? Cô gửi con cái máy ép mía với bình trà đá nè.'],
      ['Cô Sáu', 'Cà phê sữa đá thì pha phin, chờ nó nhỏ giọt xong mới đưa khách nghen.'],
      ['Đức', 'Dạ, con cảm ơn cô Sáu! Từ nay xe mình có quầy nước rồi.'],
      ['Ông Hoàng', 'Chào cậu. Tôi là Hoàng, chủ chuỗi Bánh Mì Hoàng Gia. Mười hai chi nhánh.'],
      ['Ông Hoàng', 'Sạp đầu chợ này tôi để mắt lâu rồi. Cuối tuần ai bán được nhiều hơn thì giữ sạp. Chịu không?'],
      ['Đức', 'Chịu!'],
      ['Tèo', '(thì thầm) Ổng có máy nướng tự động đó anh...', 'sad']
    ],
    outro: [
      ['Ông Hoàng', 'Hừm... cậu thắng. Nhưng chủ chợ vừa cho tôi thuê nguyên dãy sạp rồi. Cậu vẫn phải dời đi.'],
      ['Đức', 'Sao kỳ vậy?!', 'angry'],
      ['Ông Hoàng', 'Kinh doanh mà cậu. Chào nhé.'],
      ['Tèo', 'Không sao anh! Bến xe còn đông gấp mấy lần chợ!']
    ]
  },
  {
    name: 'Bến xe', theme: 'bus', types: { thuong: 3, voi: 4, tho: 1 },
    desc: 'Bốn giờ sáng ở bến xe liên tỉnh. Khách gấp, nhưng boa đậm.',
    tip: 'Khách vội chờ rất ít nhưng boa gấp đôi. Món mới: HÀNH LÁ.',
    days: ['Chuyến xe sớm', 'Xe về miền Tây', 'Cuối tuần đông khách', 'Kỳ nghỉ lễ'],
    intro: [
      ['', 'Bến xe liên tỉnh, bốn giờ sáng.'],
      ['Tèo', 'Khách ở đây gấp lắm, xe sắp chạy là bỏ đi liền. Nhưng họ boa đậm!'],
      ['Đức', 'Thêm hành lá cho thơm. Lẹ tay nào!']
    ],
    outro: [
      ['', 'Mây đen kéo tới. Mùa mưa về.'],
      ['Tèo', 'Mưa vầy ai mà ra đường mua bánh mì anh...', 'sad']
    ]
  },
  {
    name: 'Mùa mưa', theme: 'rain', types: { quen: 5, thuong: 2 }, rain: true,
    desc: 'Mưa dầm cả tuần. Khách vắng, phải giữ cho được từng người khách quen.',
    tip: 'Trời mưa: KHÔNG để quá 3 khách bỏ đi. Món mới: XÍU MẠI.',
    days: ['Mưa dầm', 'Nước ngập', 'Mưa giông', 'Ngày nắng lên'],
    intro: [
      ['Cô Sáu', 'Mùa mưa vắng khách, phải giữ khách quen con à. Mất một người là mất cả mùa.'],
      ['Cô Sáu', 'Cô chỉ con làm xíu mại. Trời mưa ăn với bánh mì nóng là hết sẩy.'],
      ['Đức', 'Dạ! Con sẽ không để khách quen nào về tay không.']
    ],
    outro: [
      ['', 'Điện thoại reo lúc nửa đêm...'],
      ['Tèo', 'Anh Đức! Ngoại té trong nhà tắm, đang đi cấp cứu!', 'sad']
    ]
  },
  {
    name: 'Cổng bệnh viện', theme: 'hospital', types: { kieng: 4, thuong: 2, voi: 1 },
    desc: 'Bán trước cổng bệnh viện để ngày nào cũng ghé thăm ngoại.',
    tip: 'Khách KỸ TÍNH sẽ bỏ đi ngay nếu bạn đưa sai món. Nhìn đơn thật kỹ!',
    days: ['Giờ thăm bệnh', 'Ca trực đêm', 'Phòng khám đông', 'Ngày ngoại xuất viện'],
    intro: [
      ['Ngoại', 'Ngoại không sao. Bác sĩ bắt nằm theo dõi vài tuần thôi.'],
      ['Đức', 'Con sẽ đẩy xe tới cổng bệnh viện bán, ngày nào cũng vô thăm ngoại.'],
      ['Ngoại', 'Người nhà bệnh nhân khó tính lắm, người kiêng cái này, người kiêng cái kia. Đưa sai là họ đi luôn.'],
      ['Ngoại', 'Nhìn đơn thật kỹ nghe con.']
    ],
    outro: [
      ['Ngoại', 'Bác sĩ cho ngoại về rồi! Mấy bà chung phòng ai cũng khen bánh mì của cháu tui.'],
      ['Tèo', 'Chợ đêm mới mở bên bờ sông nè anh. Nghe nói Hoàng Gia cũng có xe ở đó...']
    ]
  },
  {
    name: 'Chợ đêm', theme: 'night', types: { thuong: 3, hocsinh: 2, voi: 2, quen: 1 },
    desc: 'Đèn lồng giăng kín lối đi ven sông. Đêm đông khách nhất từ trước tới giờ.',
    tip: 'Món mới: TRỨNG ỐP LA (chiên trên bếp). Ngày 4 là THÁCH ĐẤU!',
    days: ['Đêm khai trương', 'Đêm nhạc sống', 'Đêm trăng rằm', 'Đại chiến chợ đêm'],
    challenge: [4],
    intro: [
      ['', 'Chợ đêm ven sông, đèn lồng giăng kín lối đi.'],
      ['Ông Hoàng', 'Lại gặp cậu. Xe tải ẩm thực của tôi có cả trứng ốp la đó.'],
      ['Ngoại', 'Hồi xưa xe mình cũng có trứng ốp la. Lòng đỏ còn lòng đào là ngon nhất.'],
      ['Đức', 'Tối thứ bảy này, mình thi thêm một lần nữa nhé chú Hoàng.']
    ],
    outro: [
      ['Ông Hoàng', '...Ổ bánh mì này. Mùi pate này... sao giống hệt...'],
      ['Ông Hoàng', 'Không có gì. Cậu khá lắm.'],
      ['Vy', 'Xin chào! Mình là Vy, làm kênh review ẩm thực. Cho mình quay một clip về xe của bạn nha?']
    ]
  },
  {
    name: 'Phố du lịch', theme: 'tourist', types: { tay: 5, thuong: 2, voi: 1 },
    desc: 'Clip của Vy nổi tiếng. Du khách khắp nơi tìm tới tận xe.',
    tip: 'Du khách chỉ cho xem đơn vài giây. Rê chuột lên khách để xem lại đơn.',
    days: ['Clip triệu view', 'Đoàn khách đầu tiên', 'Phố đèn lồng', 'Mùa du lịch'],
    intro: [
      ['', 'Clip của Vy đạt một triệu lượt xem chỉ sau hai ngày.'],
      ['Vy', 'Khách du lịch tìm tới tận nơi luôn! Mà họ không nói tiếng Việt đâu nha.'],
      ['Đức', 'Họ chỉ vào hình một chút rồi thôi... Mình phải nhớ thật nhanh.'],
      ['Tèo', 'Rê chuột vô người khách là thấy lại đơn đó anh!']
    ],
    outro: [
      ['Vy', 'À... mình chưa nói. Mình là con gái ông Hoàng.'],
      ['Vy', 'Ba mình hay nhắc một bà bán bánh mì ngày xưa. Mình nghĩ... đó là ngoại của bạn.'],
      ['Đức', 'Ngoại của mình?'],
      ['Tèo', 'Thôi, chuyện đó để sau! Sắp Tết rồi, đơn đặt bánh dồn dập kìa!']
    ]
  },
  {
    name: 'Tết', theme: 'tet', types: { tet: 3, thuong: 3, quen: 2 },
    desc: 'Mai vàng nở rộ. Ai cũng mua bánh mì mang về quê ăn Tết.',
    tip: 'Đơn Tết: 3 ổ một lần, khách chịu chờ lâu hơn.',
    days: ['Hai mươi lăm Tết', 'Hai mươi bảy Tết', 'Hai mươi chín Tết', 'Chiều ba mươi'],
    intro: [
      ['', 'Hai mươi lăm Tết. Mai vàng nở rộ khắp phố.'],
      ['Ngoại', 'Tết ai cũng mua bánh mì mang về quê. Mua ba ổ một lần đó.'],
      ['Đức', 'Năm nay ngoại ngồi nghỉ, để con lo.']
    ],
    outro: [
      ['', 'Đêm giao thừa. Pháo hoa rực sáng.'],
      ['Ngoại', 'Ngoại hãnh diện về con lắm, Đức.'],
      ['', 'RẦM! Một chiếc xe tải lùi đụng thẳng vào xe bánh mì đang đậu ngoài hẻm.'],
      ['Tèo', 'Xe... xe bánh mì của ngoại...', 'sad']
    ]
  },
  {
    name: 'Sa sút', theme: 'broken', types: { thuong: 4, quen: 2, voi: 1 }, broken: true,
    desc: 'Chiếc xe móp méo. Lò chỉ còn một ngăn, bếp chỉ còn một chỗ.',
    tip: 'Xe hỏng: lò và bếp chỉ còn 1 ngăn. Không dùng được đồ nâng cấp.',
    days: ['Một ngăn lò', 'Gom từng đồng', 'Khách quen trở lại', 'Sửa xong xe'],
    intro: [
      ['Đức', 'Lò chỉ còn một ngăn, bếp than chỉ còn một chỗ...', 'sad'],
      ['Ông Hoàng', 'Tôi nghe chuyện rồi. Bán công thức cho tôi đi. Tôi trả gấp mười lần giá chiếc xe.'],
      ['Đức', 'Cảm ơn chú. Nhưng xe này là của ngoại. Con sẽ tự sửa.'],
      ['Tèo', 'Một ngăn lò cũng bán được! Em phụ anh!'],
      ['Tèo', 'Lò mới đắt lắm anh. Mình lên ReMarket săn lò cũ như mấy lần trước đi!'],
      ['Đức', 'Ừ, đồ nâng cấp của xe mình toàn mua trên ReMarket mà. Tối nay anh lên săn liền.'],
      ['', 'Dán trên vách xe giờ có thêm một tờ giấy: "Săn lò nướng cũ trên ReMarket. Gom đủ tiền là mua!"']
    ],
    outro: [
      ['', 'Từng ổ, từng ổ một. Tiền dành dụm cuối cùng cũng đủ mua cái lò nướng cũ Đức săn được trên ReMarket.'],
      ['Tèo', 'Lò cũ mà nướng giòn y chang lò mới! Còn cái bếp than móp, mình đăng lên ReMarket bán lại luôn anh.'],
      ['Đức', 'Đồ còn xài được thì để người khác xài tiếp. Ngoại cũng hay nói vậy.'],
      ['Vy', 'Ban tổ chức Lễ hội ẩm thực thành phố mời xe của bạn. Ba mình cũng tham gia.'],
      ['Vy', 'Lần này là trận cuối. Người thắng được vinh danh "Bánh mì ngon nhất thành phố".']
    ]
  },
  {
    name: 'Lễ hội ẩm thực', theme: 'festival', types: { thuong: 2, hocsinh: 1, tho: 1, voi: 2, kieng: 2, tay: 2, quen: 1 },
    desc: 'Hàng ngàn người đổ về lễ hội. Trận chung kết với Hoàng Gia.',
    tip: 'Đủ mọi loại khách. Ngày 3 và 4 đối đầu trực tiếp với Hoàng Gia.',
    days: ['Vòng loại', 'Tứ kết', 'Bán kết', 'Chung kết'],
    challenge: [3, 4],
    intro: [
      ['', 'Lễ hội ẩm thực thành phố. Hàng ngàn người đổ về.'],
      ['Ông Hoàng', 'Không còn đường lui nữa đâu, cậu Đức.'],
      ['Đức', 'Con không muốn thắng chú. Con chỉ muốn làm ổ bánh mì ngon như ngoại làm.'],
      ['Ngoại', '(ngồi hàng ghế khán giả) Cố lên con!']
    ],
    outro: [
      ['', 'Ban giám khảo công bố: xe bánh mì của ngoại chiến thắng!'],
      ['Ông Hoàng', '...', 'sad'],
      ['Ngoại', 'Hoàng. Lâu quá không gặp con.'],
      ['Ông Hoàng', 'Má Tư...', 'sad'],
      ['Đức', 'Hai người quen nhau hả?!']
    ]
  },
  {
    name: 'Công thức của ngoại', theme: 'home', types: { thuong: 2, voi: 1, kieng: 1, tay: 1, quen: 1, tet: 1, bian: 2 },
    desc: 'Trở về đầu hẻm, nơi mọi chuyện bắt đầu. Bí mật cuối cùng của chiếc xe.',
    tip: 'Khách bí ẩn giấu đơn và rất kỹ tính. Ngày cuối không được để quá 4 khách bỏ đi.',
    days: ['Khai trương lại', 'Hoàng phụ bếp', 'Khách bí ẩn', 'Ổ bánh mì cuối mùa'],
    finalMaxLost: 4,
    intro: [
      ['Ngoại', 'Bốn mươi năm trước, Hoàng là thằng nhỏ mồ côi phụ ngoại bán bánh mì ở đầu hẻm này.'],
      ['Ông Hoàng', 'Con bỏ đi mở tiệm riêng. Con cứ tưởng bí quyết là công thức pate. Làm hoài mà không ra mùi vị đó.', 'sad'],
      ['Ngoại', 'Bí quyết không nằm trong pate đâu. Là nhớ từng người khách, ai thích gì, ai kiêng gì, làm cho họ như làm cho người nhà.'],
      ['Đức', 'Vậy là... con biết công thức từ lâu rồi.'],
      ['Ông Hoàng', 'Cậu Đức, mấy ngày cuối này cho tôi phụ cậu một tay được không?'],
      ['', 'Nghe nói sắp có một vị khách bí ẩn ghé qua. Đó là nhà phê bình ẩm thực khó tính nhất nước.']
    ],
    outro: [
      ['', 'Ổ bánh mì cuối cùng của mùa được trao tận tay vị khách bí ẩn.'],
      ['Khách bí ẩn', '...Đây chính là hương vị tôi tìm suốt hai mươi năm.']
      // phần tiếp theo tùy hướng đi: xem ENDINGS trong branches.js
    ]
  }
];

// Nâng cấp mua bằng tiền dành dụm
const UPG = [
  { key: 'oven',  name: 'Lò nướng thêm ngăn',    desc: 'Pass lại từ tiệm bánh đóng cửa. Nướng nhiều ổ cùng lúc.',        max: 2, cost: [120, 350] },
  { key: 'grill', name: 'Bếp than inox lớn',     desc: 'Còn mới chín phần. Thêm chỗ nướng thịt, chiên trứng.',  max: 2, cost: [180, 420] },
  { key: 'speed', name: 'Than hoa (lô thanh lý)', desc: 'Bánh và thịt chín nhanh hơn 18%.',   max: 2, cost: [220, 500] },
  { key: 'fan',   name: 'Quạt máy và ghế nhựa',   desc: 'Đồ dọn nhà còn xài tốt. Khách chịu chờ lâu hơn 12%.',        max: 3, cost: [100, 260, 550] },
  { key: 'sign',  name: 'Bảng hiệu đèn LED',      desc: 'Pass lại từ quán cà phê đổi tên. Tiền boa tăng 25%.',                 max: 3, cost: [130, 320, 650] },
  { key: 'juice', name: 'Máy ép mía đời mới',     desc: 'Chủ cũ lên đời máy. Pha nước nhanh hơn 30%.',            max: 2, cost: [150, 350] }
];
