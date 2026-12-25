// ===== Lựa chọn rẽ nhánh, KPI, ngày thêm và 4 kết thúc =====
//
// Mỗi chương có một lựa chọn (CHOICES[chương - 1]). Mỗi phương án:
//   path  : hướng đi được cộng điểm ('home' | 'empire' | 'remarket' | 'quit')
//   pts   : số điểm cộng (mặc định 1)
//   kpi   : chỉ tiêu phụ của cả chương. Các loại:
//           { type: 'wrong', max }        giao sai không quá max ổ
//           { type: 'lost', max }         không để quá max khách bỏ đi
//           { type: 'served', frac }      bán đủ số ổ (tỉ lệ so với lượng khách dự kiến)
//           { type: 'stype', t, frac }    phục vụ xong đủ số khách loại t
//           { type: 'drinks', frac }      bán đủ số ly nước
//           { type: 'tips', frac }        tiền boa đạt tỉ lệ frac của mục tiêu
//   mods  : goalMul (mục tiêu), priceMul (giá bánh), tipMul, spawnMul (<1 là khách tới dày hơn),
//           patienceMul, durMul (độ dài ngày), boost {loại khách: trọng số cộng thêm},
//           ovenBonus, grillBonus (thêm ngăn lò/bếp), drinkChance
//   lines : lời thoại ngay sau khi chọn
//   bonus : (chỉ chương 4, 8, 12) ngày thứ 5 riêng của hướng đi này

const PATHS = {
  home:     { name: 'Xe của ngoại',    col: '#e9a23b', desc: 'Giữ chiếc xe nhỏ ở đầu hẻm, sống vì khách quen.' },
  empire:   { name: 'Đế chế bánh mì',  col: '#c0392b', desc: 'Bán thật nhiều, mở rộng, bắt tay với ông Hoàng.' },
  remarket: { name: 'ReMarket',        col: '#ff2e93', desc: 'Xe bánh mì kiêm góc đồ cũ cho sinh viên.' },
  quit:     { name: 'Buông tay',       col: '#6c757d', desc: 'Chọn con đường an toàn, rời xa chiếc xe.' }
};
const PATH_KEYS = ['home', 'empire', 'remarket', 'quit'];
const BONUS_CH = [4, 8, 12];      // chương có thêm ngày thứ 5
const FAILS_PER_QUIT = 8;         // cứ thua chừng này ngày thì hướng "Buông tay" được thêm 1 điểm

const CHOICES = [
  // 1. Đầu hẻm
  { q: 'Ngày đầu nhận xe. Đức muốn bán theo cách nào?', opts: [
    { path: 'home', label: 'Làm y chang công thức của ngoại', desc: 'Chậm mà chắc, giữ từng ổ bánh đúng vị.',
      kpi: { type: 'wrong', max: 1 },
      lines: [['Ngoại', 'Vậy là được rồi con. Khách nhớ mình vì ổ bánh lúc nào cũng y vậy.'], ['Đức', 'Con sẽ làm đúng từng ổ, ngoại yên tâm.']] },
    { path: 'empire', label: 'Bán từ sáng tới tối, càng nhiều càng tốt', desc: 'Khách tới dày hơn, mục tiêu doanh thu cao hơn.',
      mods: { goalMul: 1.0, spawnMul: 0.88 },
      lines: [['Đức', 'Xe này bán được gấp đôi nếu chịu khó. Con tính hết rồi ngoại.'], ['Ngoại', 'Ừ, mà đừng quên ăn uống nghe con.']] },
    { path: 'quit', label: 'Bán thử vài bữa, tối vẫn gửi CV đi làm lại', desc: 'Mục tiêu nhẹ hơn. Nhưng lòng Đức chưa ở đây.',
      mods: { goalMul: 0.85 },
      lines: [['', 'Đêm đó, Đức mở laptop, gửi CV cho ba công ty.'], ['Tèo', 'Anh Đức tính bỏ xe hả?'], ['Đức', 'Đâu có... anh chỉ dự phòng thôi.', 'sad']] }
  ]},
  // 2. Cổng trường
  { q: 'Học sinh đông nhưng ít tiền. Đức tính giá sao?', opts: [
    { path: 'home', label: 'Bán giá rẻ cho học sinh', desc: 'Giá bánh giảm 15%, học sinh kéo tới đông hơn.',
      kpi: { type: 'stype', t: 'hocsinh', frac: 0.5 }, mods: { priceMul: 0.85, goalMul: 0.85, boost: { hocsinh: 2 } },
      lines: [['Tèo', 'Rẻ vậy tụi nhỏ mê luôn anh!'], ['Đức', 'Hồi nhỏ ngoại cũng bán rẻ cho anh mà.']] },
    { path: 'remarket', label: 'Cho học sinh đổi sách vở cũ lấy bánh', desc: 'Sách cũ gom lại đăng lên ReMarket. Phụ huynh boa nhiều hơn.',
      kpi: { type: 'tips', frac: 0.12 }, mods: { tipMul: 1.4 },
      lines: [['Đức', 'Sách cũ của tụi nhỏ, anh đăng lên ReMarket cho đàn em khóa sau.'], ['Tèo', 'Vừa bán bánh vừa làm chợ đồ cũ luôn hả anh?']] },
    { path: 'empire', label: 'Tăng giá vì khách đông', desc: 'Giá bánh tăng 15%, mục tiêu cao hơn, khách kém kiên nhẫn hơn.',
      mods: { priceMul: 1.15, goalMul: 1.12, patienceMul: 0.9 },
      lines: [['Đức', 'Đông thì tăng giá. Kinh doanh mà.'], ['Tèo', 'Tụi nhỏ càm ràm quá trời đó anh...', 'sad']] }
  ]},
  // 3. Công trường
  { q: 'Chú Bảy có lời đề nghị cho Đức.', opts: [
    { path: 'home', label: 'Ướp thịt theo công thức ngoại, chậm mà ngon', desc: 'Không giao sai quá 2 ổ.',
      kpi: { type: 'wrong', max: 2 },
      lines: [['Ngoại', 'Thịt phải ướp từ tối hôm trước. Không có đường tắt đâu con.']] },
    { path: 'empire', label: 'Nhận hợp đồng giao bánh cho ba công trình', desc: 'Thợ hồ tới dồn dập. Mục tiêu doanh thu cao.',
      mods: { goalMul: 1.0, spawnMul: 0.88, boost: { tho: 2 } },
      lines: [['Chú Bảy', 'Ba công trình, chín chục anh em. Cậu kham nổi là tôi ký liền.'], ['Đức', 'Ký luôn chú!']] },
    { path: 'quit', label: 'Nhận lời làm kế toán công trình', desc: 'Chỉ bán buổi sáng. Ngày ngắn hơn, mục tiêu nhẹ hơn.',
      mods: { goalMul: 0.8, durMul: 0.85 },
      lines: [['Chú Bảy', 'Cậu học kinh tế mà đứng bán bánh mì chi cho phí. Qua làm kế toán cho tôi.'], ['Đức', 'Dạ... con làm buổi chiều, sáng vẫn bán.'], ['Ngoại', '...', 'sad']] }
  ]},
  // 4. Chợ sáng
  { q: 'Ông Hoàng thách đấu giành sạp đầu chợ. Đức chuẩn bị thế nào?', opts: [
    { path: 'home', label: 'Thi công bằng: giữ giá, giữ chất lượng', desc: 'Không để quá 3 khách bỏ đi.',
      kpi: { type: 'lost', max: 3 },
      lines: [['Đức', 'Con thi bằng ổ bánh của ngoại. Thua thì thôi.'], ['Cô Sáu', 'Vậy mới là cháu bà Tư.']],
      bonus: { name: 'Chợ chủ nhật của khách quen', desc: 'Khách quen kéo tới ủng hộ xe của ngoại.', types: { quen: 5, thuong: 2 }, kpi: { type: 'stype', t: 'quen', frac: 0.4 } } },
    { path: 'empire', label: 'Học cách của Hoàng: làm nhanh, bán thật nhiều', desc: 'Khách tới dày hơn. KPI: bán đủ số ổ.',
      kpi: { type: 'served', frac: 0.55 }, mods: { spawnMul: 0.9 },
      lines: [['Đức', 'Máy nướng của ổng nướng ba chục ổ một lúc. Mình phải nhanh hơn.'], ['Tèo', 'Em đứng rao, anh cứ làm!']],
      bonus: { name: 'Bữa trưa với ông Hoàng', desc: 'Ông Hoàng ghé xem Đức bán. Phải cho ông thấy doanh thu.', types: { thuong: 3, voi: 2, tho: 1 }, mods: { goalMul: 1.12 } } },
    { path: 'remarket', label: 'Săn thêm lò nướng cũ trên ReMarket', desc: 'Thêm 1 ngăn lò trong chương này. KPI: tiền boa.',
      kpi: { type: 'tips', frac: 0.1 }, mods: { ovenBonus: 1 },
      lines: [['Đức', 'Có người ở Hòa Lạc pass lại cái lò hai ngăn trên ReMarket, rẻ hơn nửa giá.'], ['Tèo', 'Lò cũ mà chạy ngon lành nè anh!']],
      bonus: { name: 'Ngày hội đồ cũ ở chợ', desc: 'Sinh viên kéo nhau đi chợ đồ cũ, ghé mua bánh và nước.', types: { hocsinh: 4, thuong: 2 }, kpi: { type: 'drinks', frac: 0.4 }, mods: { drinkChance: 0.6 } } }
  ]},
  // 5. Bến xe
  { q: 'Khách bến xe vội, đơn nhiều. Đức tính sao?', opts: [
    { path: 'home', label: 'Ghi sổ khách quen đi chuyến sớm', desc: 'Khách quen đông hơn, kiên nhẫn hơn. Không để quá 3 khách bỏ đi.',
      kpi: { type: 'lost', max: 3 }, mods: { patienceMul: 1.1, boost: { quen: 3 } },
      lines: [['Đức', 'Cô Năm đi chuyến bốn giờ, chú Tư đi chuyến năm giờ. Con ghi hết vô sổ rồi.'], ['Ngoại', 'Hồi xưa ngoại cũng có cuốn sổ y vậy.']] },
    { path: 'empire', label: 'Mở điểm bán thứ hai, thuê người đứng', desc: 'Mục tiêu doanh thu cao hơn hẳn.',
      mods: { goalMul: 1.05, spawnMul: 0.88 },
      lines: [['Đức', 'Một xe ở hẻm, một xe ở bến. Tèo coi giùm anh bên này.'], ['Tèo', 'Em mới mười bốn tuổi đó anh!']] },
    { path: 'quit', label: 'Chạy giao hàng ban đêm, ban ngày bán cho có', desc: 'Đức mệt, khách kém kiên nhẫn. Mục tiêu nhẹ hơn.',
      mods: { goalMul: 0.82, patienceMul: 0.9 },
      lines: [['', 'Đức chạy giao hàng tới hai giờ sáng, bốn giờ lại ra bến xe.'], ['Ngoại', 'Con ốm nhom rồi đó...', 'sad']] }
  ]},
  // 6. Mùa mưa
  { q: 'Mưa dầm cả tuần, khách vắng hoe.', opts: [
    { path: 'home', label: 'Mang bánh tới tận nhà khách quen', desc: 'KPI: phục vụ đủ số khách quen.',
      kpi: { type: 'stype', t: 'quen', frac: 0.55 },
      lines: [['Cô Sáu', 'Ai mà đội mưa đi giao từng ổ vậy trời. Y chang bà Tư hồi xưa.']] },
    { path: 'remarket', label: 'Gom áo mưa cũ trên ReMarket tặng khách', desc: 'Khách vui, boa nhiều hơn. KPI: tiền boa.',
      kpi: { type: 'tips', frac: 0.12 }, mods: { tipMul: 1.4 },
      lines: [['Đức', 'Mấy bạn sinh viên dọn trọ pass lại cả thùng áo mưa trên ReMarket. Mua bánh tặng một cái.'], ['Tèo', 'Khách cười tít mắt luôn anh!']] },
    { path: 'quit', label: 'Chỉ bán nửa buổi rồi về ngủ', desc: 'Ngày ngắn hơn, mục tiêu nhẹ hơn.',
      mods: { durMul: 0.8, goalMul: 0.8 },
      lines: [['Đức', 'Mưa vầy bán chi cho cực...', 'sad'], ['Tèo', 'Ngoại hồi xưa mưa bão vẫn bán đó anh.']] }
  ]},
  // 7. Cổng bệnh viện
  { q: 'Ngoại nằm viện, viện phí không nhỏ.', opts: [
    { path: 'home', label: 'Làm bánh đúng kiêng cho từng người bệnh', desc: 'Không được giao sai ổ nào.',
      kpi: { type: 'wrong', max: 0 },
      lines: [['Ngoại', 'Người bệnh ăn gì cũng phải kỹ. Con làm vậy là ngoại vui rồi.']] },
    { path: 'empire', label: 'Ký hợp đồng cung cấp bánh cho căng tin', desc: 'Khách tới dày hơn, mục tiêu doanh thu cao.',
      mods: { goalMul: 1.0, spawnMul: 0.9 },
      lines: [['Đức', 'Căng tin cần hai trăm ổ mỗi ngày. Con nhận!'], ['Ngoại', 'Đừng có làm quá sức nghe con.']] },
    { path: 'quit', pts: 2, label: 'Vay tiền ông Hoàng trả viện phí', desc: 'Mục tiêu nhẹ hơn. Nhưng món nợ sẽ đi theo chiếc xe.',
      mods: { goalMul: 0.8 },
      lines: [['Ông Hoàng', 'Tiền đây. Khi nào cậu trả không nổi thì mình nói chuyện về chiếc xe.'], ['Đức', '...Dạ.', 'sad']] }
  ]},
  // 8. Chợ đêm
  { q: 'Đại chiến chợ đêm với Hoàng Gia sắp tới.', opts: [
    { path: 'home', label: 'Mời cả hẻm ra chợ đêm ủng hộ', desc: 'Khách quen đông hơn. KPI: phục vụ đủ số khách quen.',
      kpi: { type: 'stype', t: 'quen', frac: 0.3 }, mods: { boost: { quen: 3 } },
      lines: [['Cô Sáu', 'Cả hẻm đi hết rồi đó con. Bán cho đàng hoàng nghen!']],
      bonus: { name: 'Đêm hẻm nhà', desc: 'Cả hẻm ngồi lại ăn bánh mì với Đức sau trận đấu.', types: { quen: 5, thuong: 1 }, kpi: { type: 'lost', max: 2 } } },
    { path: 'empire', label: 'Thuê thêm người, thêm bếp, chạy hết công suất', desc: 'Thêm 1 chỗ trên bếp than. Mục tiêu cao hơn.',
      mods: { grillBonus: 1, goalMul: 1.08 },
      lines: [['Đức', 'Thêm một bếp than, thêm hai người phụ. Đêm nay mình chạy hết công suất.'], ['Ông Hoàng', 'Khá lắm. Cậu bắt đầu giống tôi rồi đó.']],
      bonus: { name: 'Đêm của nhà đầu tư', desc: 'Một nhà đầu tư đứng xem. Doanh thu phải thật đẹp.', types: { thuong: 3, voi: 3 }, mods: { goalMul: 1.12 } } },
    { path: 'remarket', label: 'Dựng góc ký gửi đồ cũ cạnh xe', desc: 'Sinh viên ghé xem đồ, tiện mua bánh. KPI: phục vụ đủ số học sinh, sinh viên.',
      kpi: { type: 'stype', t: 'hocsinh', frac: 0.35 }, mods: { boost: { hocsinh: 3 } },
      lines: [['Đức', 'Góc này để sinh viên gửi đồ cũ, mình đăng lên ReMarket giùm.'], ['Vy', 'Ý hay nha! Mình quay clip luôn.']],
      bonus: { name: 'Chợ đêm đồ cũ', desc: 'Sinh viên mang đồ tới ký gửi, tiện mua bánh và nước.', types: { hocsinh: 5, thuong: 2 }, kpi: { type: 'drinks', frac: 0.4 }, mods: { drinkChance: 0.6 } } }
  ]},
  // 9. Phố du lịch
  { q: 'Du khách tìm tới nhờ clip của Vy.', opts: [
    { path: 'home', label: 'Kể chuyện chiếc xe của ngoại cho du khách', desc: 'Du khách cảm động, boa nhiều hơn. KPI: tiền boa.',
      kpi: { type: 'tips', frac: 0.14 }, mods: { tipMul: 1.4 },
      lines: [['Đức', 'This cart is forty years old. My grandma... ngoại con đó!'], ['Vy', 'Họ nghe mà rưng rưng luôn kìa.']] },
    { path: 'empire', label: 'Quay clip quảng cáo, nhận đặt bánh online', desc: 'Khách tới dày hơn, mục tiêu cao hơn.',
      mods: { goalMul: 1.0, spawnMul: 0.9 },
      lines: [['Vy', 'Một triệu view là một triệu khách tiềm năng. Mở đặt online đi Đức!'], ['Đức', 'Làm luôn!']] },
    { path: 'remarket', label: 'Bán kèm đồ lưu niệm cũ săn trên ReMarket', desc: 'KPI: phục vụ đủ số du khách.',
      kpi: { type: 'stype', t: 'tay', frac: 0.4 }, mods: { tipMul: 1.2 },
      lines: [['Đức', 'Nón lá, quạt giấy, máy ảnh phim cũ, toàn đồ sinh viên pass lại trên ReMarket.'], ['Tèo', 'Khách Tây mê mấy món này lắm anh!']] }
  ]},
  // 10. Tết
  { q: 'Tết tới, đơn dồn dập.', opts: [
    { path: 'home', label: 'Chiều ba mươi đóng xe về ăn Tết với ngoại', desc: 'Ngày ngắn hơn. Không để quá 3 khách bỏ đi.',
      kpi: { type: 'lost', max: 3 }, mods: { durMul: 0.85, goalMul: 0.9 },
      lines: [['Ngoại', 'Năm nay có cháu về ăn Tết, ngoại mừng lắm.']] },
    { path: 'empire', label: 'Bán xuyên Tết, nhận đơn của các công ty', desc: 'Khách tới dày hơn, mục tiêu cao hơn.',
      mods: { goalMul: 1.0, spawnMul: 0.9 },
      lines: [['Đức', 'Năm công ty đặt bánh tất niên. Tết này con không nghỉ.'], ['Ngoại', 'Ừ... ngoại để phần con nồi thịt kho.', 'sad']] },
    { path: 'quit', label: 'Về quê ăn Tết, tính chuyện nghỉ hẳn', desc: 'Mục tiêu nhẹ hơn. Đức đang chùn bước.',
      mods: { goalMul: 0.8 },
      lines: [['Đức', 'Ra Tết chắc con đi làm lại, ngoại à.', 'sad'], ['Ngoại', 'Con lớn rồi, con tự quyết.']] }
  ]},
  // 11. Sa sút
  { q: 'Chiếc xe bị tông hỏng. Đức làm gì?', opts: [
    { path: 'home', label: 'Tự sửa xe bằng đồ nghề của ngoại', desc: 'Không giao sai quá 1 ổ.',
      kpi: { type: 'wrong', max: 1 },
      lines: [['Ngoại', 'Cái búa này ông ngoại con để lại. Gõ chỗ này, chỗ này...'], ['Đức', 'Xe của ngoại, con tự sửa.']] },
    { path: 'empire', label: 'Vay vốn mua xe tải ẩm thực mới', desc: 'Thêm 1 ngăn lò và 1 chỗ bếp. Nhưng phải trả nợ: mục tiêu cao.',
      mods: { ovenBonus: 1, grillBonus: 1, goalMul: 1.2 },
      lines: [['Đức', 'Xe tải mới, lò mới, bếp mới. Trả góp ba năm.'], ['Tèo', 'Ngầu quá anh ơi!']] },
    { path: 'remarket', label: 'Săn đồ cũ trên ReMarket sửa xe', desc: 'Thêm 1 ngăn lò. KPI: tiền boa.',
      kpi: { type: 'tips', frac: 0.1 }, mods: { ovenBonus: 1 },
      lines: [['Đức', 'Bánh xe cũ, lò cũ, tấm kính cũ, toàn hàng pass lại trên ReMarket. Ráp vô là chạy.'], ['Tèo', 'Xe mình giờ là xe "tái chế" luôn rồi!']] },
    { path: 'quit', pts: 2, label: 'Nhận lời Hoàng: bán công thức, lấy tiền', desc: 'Mục tiêu nhẹ hơn. Nhưng xe không còn là của ngoại.',
      mods: { goalMul: 0.8 },
      lines: [['Ông Hoàng', 'Gấp mười lần giá chiếc xe. Hợp lý mà cậu.'], ['Đức', '...Con ký.', 'sad'], ['Tèo', 'Anh Đức...', 'sad']] }
  ]},
  // 12. Lễ hội ẩm thực
  { q: 'Lễ hội ẩm thực, trận chung kết. Đức chọn cách thi?', opts: [
    { path: 'home', label: 'Thi bằng công thức nguyên bản của ngoại', desc: 'Không giao sai quá 2 ổ.',
      kpi: { type: 'wrong', max: 2 },
      lines: [['Ngoại', 'Ổ bánh của mình không cần gì thêm đâu con.']],
      bonus: { name: 'Bữa cơm sau lễ hội', desc: 'Đức làm bánh mì đãi cả hẻm ăn mừng.', types: { quen: 5, thuong: 2 }, kpi: { type: 'stype', t: 'quen', frac: 0.35 } } },
    { path: 'empire', label: 'Đề nghị Hoàng sáp nhập sau lễ hội', desc: 'Mục tiêu cao hơn.',
      mods: { goalMul: 1.08 },
      lines: [['Đức', 'Chú Hoàng, thắng thua gì thì sau lễ hội mình nói chuyện hợp tác nha.'], ['Ông Hoàng', 'Cậu làm tôi bất ngờ đó.']],
      bonus: { name: 'Buổi ký hợp đồng', desc: 'Ký xong là bán thử ở gian hàng lớn nhất lễ hội.', types: { thuong: 3, voi: 2, tay: 2 }, mods: { goalMul: 1.12 } } },
    { path: 'remarket', label: 'Mở gian hàng chung với ReMarket', desc: 'Nhiều khách gọi nước. KPI: bán đủ số ly nước.',
      kpi: { type: 'drinks', frac: 0.35 }, mods: { drinkChance: 0.55 },
      lines: [['Vy', 'Gian hàng bánh mì kiêm chợ đồ cũ ReMarket! Ban tổ chức khen sáng tạo lắm.'], ['Đức', 'Mua bánh, uống nước, xem đồ cũ. Một công ba việc.']],
      bonus: { name: 'Ngày hội ReMarket', desc: 'Mùa chuyển trọ, sinh viên kéo tới gian hàng ReMarket.', types: { hocsinh: 5, tay: 1, thuong: 1 }, kpi: { type: 'stype', t: 'hocsinh', frac: 0.35 }, mods: { drinkChance: 0.6 } } }
  ]},
  // 13. Công thức của ngoại (lựa chọn cuối, mỗi phương án 2 điểm)
  { q: 'Chiếc xe sẽ đi về đâu?', opts: [
    { path: 'home', pts: 2, label: 'Ở lại đầu hẻm, giữ xe như ngoại', desc: 'Không giao sai quá 2 ổ.',
      kpi: { type: 'wrong', max: 2 },
      lines: [['Đức', 'Con ở lại, ngoại. Xe này đứng ở đầu hẻm thêm bốn mươi năm nữa.']] },
    { path: 'empire', pts: 2, label: 'Cùng ông Hoàng mở chuỗi Bánh Mì Ngoại Tư', desc: 'Mục tiêu cao hơn.',
      mods: { goalMul: 1.1 },
      lines: [['Ông Hoàng', 'Lấy tên Ngoại Tư cho chuỗi. Tôi lo vốn, cậu lo bánh.'], ['Đức', 'Chốt!']] },
    { path: 'remarket', pts: 2, label: 'Biến xe thành điểm bánh mì kiêm góc ReMarket', desc: 'Nhiều khách gọi nước. KPI: bán đủ số ly nước.',
      kpi: { type: 'drinks', frac: 0.3 }, mods: { drinkChance: 0.5 },
      lines: [['Đức', 'Sinh viên chuyển trọ thì ghé gửi đồ trên ReMarket, tiện mua ổ bánh.'], ['Vy', 'Mình lo truyền thông cho!']] },
    { path: 'quit', pts: 2, label: 'Trả xe cho ngoại, quay lại công ty', desc: 'Mục tiêu nhẹ hơn. Mấy ngày bán cuối cùng.',
      mods: { goalMul: 0.85 },
      lines: [['Đức', 'Công ty gọi con đi làm lại rồi, ngoại.', 'sad'], ['Ngoại', 'Vậy mấy ngày cuối, bán cho đàng hoàng nghe con.']] }
  ]}
];

// Lời kết riêng cho từng hướng (nối sau phần chung của truyện kết chương 13)
const ENDINGS = {
  home: {
    title: 'Xe của ngoại', mood: 'happy', theme: 'home',
    tagline: 'Mười năm sau, chiếc xe vẫn ở đầu hẻm. Khách quen giờ dắt theo cả con cháu.',
    lines: [
      ['Ngoại', 'Đức à, từ nay xe là của con.'],
      ['Đức', 'Con ở lại đầu hẻm, ngoại. Sáng nào con cũng nướng bánh cho cả hẻm.'],
      ['Tèo', 'Còn tiền công của em? Một ổ bánh mì đặc biệt nha!'],
      ['', 'Mười năm sau, chiếc xe vẫn ở đầu hẻm. Khách quen giờ dắt theo cả con cháu.']
    ]
  },
  empire: {
    title: 'Đế chế bánh mì', mood: 'happy', theme: 'hem',
    tagline: 'Bánh Mì Ngoại Tư có mặt ở mười hai tỉnh. Chiếc xe cũ đứng ở đầu hẻm làm bảng hiệu.',
    lines: [
      ['Ông Hoàng', 'Bánh Mì Ngoại Tư, ba mươi chi nhánh. Má Tư cắt băng khai trương nha.'],
      ['Ngoại', 'Đi xa cỡ nào cũng nhớ ổ bánh đầu tiên nghe con.'],
      ['Đức', 'Dạ. Chiếc xe đầu tiên con để ở đầu hẻm, không bán.'],
      ['', 'Ba năm sau, Bánh Mì Ngoại Tư có mặt ở mười hai tỉnh. Chiếc xe cũ vẫn đứng ở đầu hẻm làm bảng hiệu.']
    ]
  },
  remarket: {
    title: 'Xe bánh mì ReMarket', mood: 'happy', theme: 'home',
    tagline: 'Mỗi mùa chuyển trọ, góc ReMarket cạnh xe bánh mì lại thành chỗ hẹn quen của sinh viên.',
    lines: [
      ['Vy', 'Clip "Xe bánh mì kiêm chợ đồ cũ" lên xu hướng rồi Đức ơi!'],
      ['Đức', 'Sinh viên chuyển trọ thì ghé gửi đồ, tiện mua ổ bánh. Đồ còn xài được thì để người khác xài tiếp.'],
      ['Ngoại', 'Đúng là cháu ngoại.'],
      ['', 'Mỗi mùa chuyển trọ, góc ReMarket cạnh xe bánh mì lại thành chỗ hẹn quen của sinh viên.']
    ]
  },
  quit: {
    title: 'Buông tay', mood: 'sad', theme: 'hem',
    tagline: 'Chiếc xe phủ tấm bạt, đứng im ở đầu hẻm. Không ai bán bánh mì ở đó nữa.',
    lines: [
      ['Đức', 'Ngoại ơi, con xin lỗi. Con nhận lời công ty rồi.', 'sad'],
      ['Ngoại', 'Không sao con. Xe để đó, lúc nào mệt thì về.', 'sad'],
      ['', 'Chiếc xe được phủ tấm bạt, đứng im ở đầu hẻm.'],
      ['', 'Nhiều năm sau, có người ghé đầu hẻm hỏi mua ổ bánh mì. Không ai bán nữa.']
    ]
  }
};
