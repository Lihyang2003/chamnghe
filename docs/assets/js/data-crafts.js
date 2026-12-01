/* Dữ liệu nghề thủ công. Trang 0 (lưới 6 nghề đầu), thanh tìm kiếm, trang 2, 2.1, 2.2 đọc từ đây.
   Trường dùng chung: id, name, short, group, province, duration, priceFrom (0 = miễn phí), rating, img, thumb (ảnh tròn 76px), href, alt.
   Thêm: status ('try' có nơi làm thử | 'visit' chỉ tham quan | 'free' đi tự do), canTry (= status === 'try').
   Thứ tự trong mảng = thứ tự hiển thị mặc định trong từng nhóm. 6 nghề đầu là 6 nghề ở trang chủ, giữ nguyên thứ tự. */
(function () {
  const D = (window.CN_DATA = window.CN_DATA || {});
  D.crafts = [
    { id: 'gom-do', name: 'Gốm đỏ Mang Thít', short: 'Gốm', group: 'thu-cong', province: 'Vĩnh Long', duration: '2 giờ', priceFrom: 180000, rating: '4,9 (214)', img: 'assets/img/8f25858610.webp', thumb: 'assets/img/2c4390e556.webp', href: 'nghe-gom-do.html', alt: 'Chum gốm đỏ lớn xếp dưới mái lò', status: 'try' },
    { id: 'det-chieu', name: 'Dệt chiếu Định Yên', short: 'Dệt chiếu', group: 'thu-cong', province: 'Đồng Tháp', duration: '2 giờ', priceFrom: 120000, rating: '4,8 (156)', img: 'assets/img/c9445b8852.webp', thumb: 'assets/img/4e4c6e169e.webp', href: 'trai-nghiem.html?nghe=det-chieu', alt: 'Bà cụ dệt chiếu cói bên khung gỗ', status: 'try' },
    { id: 'lua-tan-chau', name: 'Lụa Tân Châu', short: 'Lụa', group: 'thu-cong', province: 'An Giang', duration: '3 giờ', priceFrom: 250000, rating: '4,8 (98)', img: 'assets/img/8c14100c20.webp', thumb: 'assets/img/9df7846517.webp', href: 'trai-nghiem.html?nghe=lua-tan-chau', alt: 'Khung dệt lụa đen Tân Châu', status: 'try' },
    { id: 'keo-dua', name: 'Kẹo dừa Bến Tre', short: 'Kẹo dừa', group: 'banh-keo', province: 'Vĩnh Long', duration: '1,5 giờ', priceFrom: 90000, rating: '4,9 (342)', img: 'assets/img/13fb636102.webp', thumb: 'assets/img/49d7532c2f.webp', href: 'trai-nghiem.html?nghe=keo-dua', alt: 'Tay cắt thanh kẹo dừa trên bàn gỗ', status: 'try' },
    { id: 'banh-pia', name: 'Bánh pía Sóc Trăng', short: 'Bánh pía', group: 'banh-keo', province: 'Cần Thơ', duration: '2 giờ', priceFrom: 150000, rating: '4,7 (87)', img: 'assets/img/390549b028.webp', thumb: 'assets/img/734148f923.webp', href: 'trai-nghiem.html?nghe=banh-pia', alt: 'Mâm bánh pía vàng vừa nướng', status: 'try' },
    { id: 'banh-trang', name: 'Bánh tráng Mỹ Lồng', short: 'Bánh tráng', group: 'banh-keo', province: 'Vĩnh Long', duration: '1,5 giờ', priceFrom: 80000, rating: '4,8 (121)', img: 'assets/img/1e515d15a5.webp', thumb: 'assets/img/74f2fc0446.webp', href: 'trai-nghiem.html?nghe=banh-trang', alt: 'Bánh tráng phơi kín giàn tre', status: 'try' },
    { id: 'lang-hoa', name: 'Làng hoa Sa Đéc', short: 'Làng hoa', group: 'ven-song', province: 'Đồng Tháp', duration: '3 giờ', priceFrom: 200000, rating: '4,8 (133)', img: 'assets/img/21d340adb1.webp', thumb: 'assets/img/df63166f35.webp', href: 'lang-hoa-sa-dec.html', alt: 'Xuồng chở hoa trên kênh Sa Đéc', status: 'try' },
    { id: 'don-ca', name: 'Đờn ca tài tử', short: 'Đờn ca tài tử', group: 'nghe-thuat', province: 'Cần Thơ', duration: '1,5 giờ', priceFrom: 100000, rating: '4,9 (64)', img: 'assets/img/1ce7ba2a33.webp', thumb: 'assets/img/1612371dc6.webp', href: 'trai-nghiem.html?nghe=don-ca', alt: 'Nghệ nhân đờn kìm bên bến sông', status: 'try' },
    { id: 'gach-ngoi', name: 'Gạch, ngói Mang Thít', short: 'Gạch, ngói', group: 'thu-cong', province: 'Vĩnh Long', duration: '1 giờ', priceFrom: 0, rating: '4,6 (35)', img: 'assets/img/26dcf0c7a1.webp', thumb: 'assets/img/f5d65349c6.webp', href: 'trai-nghiem.html?nghe=gach-ngoi', alt: 'Gạch và ngói đỏ xếp phơi trên sân lò', status: 'visit' },
    { id: 'chau-canh', name: 'Chậu cảnh gốm đỏ', short: 'Chậu cảnh', group: 'thu-cong', province: 'Vĩnh Long', duration: '2 giờ', priceFrom: 160000, rating: '4,8 (73)', img: 'assets/img/494fe32426.webp', thumb: 'assets/img/494fe32426.webp', href: 'trai-nghiem.html?nghe=chau-canh', alt: 'Những chồng chậu cảnh gốm đỏ phơi trong sân lò', status: 'try' },
    { id: 'det-lac', name: 'Phơi và dệt lác', short: 'Dệt lác', group: 'thu-cong', province: 'Đồng Tháp', duration: '1,5 giờ', priceFrom: 80000, rating: '4,7 (40)', img: 'assets/img/bd1da3ea7d.webp', thumb: 'assets/img/bd1da3ea7d.webp', href: 'trai-nghiem.html?nghe=det-lac', alt: 'Người phụ nữ giơ bó lác nhuộm xanh giữa sân phơi', status: 'try' },
    { id: 'tu-lieu-don-ca', name: 'Ảnh và tư liệu đờn ca xưa', short: 'Tư liệu đờn ca', group: 'nghe-thuat', province: 'Cần Thơ', duration: '45 phút', priceFrom: 0, rating: '4,6 (22)', img: 'assets/img/fbb7f3a36e.webp', thumb: 'assets/img/fbb7f3a36e.webp', href: 'trai-nghiem.html?nghe=tu-lieu-don-ca', alt: 'Ảnh xưa một ban nhạc tài tử ngồi cùng nhạc cụ', status: 'visit' },
    { id: 'lo-gach-co-chien', name: 'Lò gạch ven sông Cổ Chiên', short: 'Lò gạch', group: 'ven-song', province: 'Vĩnh Long', duration: '1 giờ', priceFrom: 0, rating: '4,7 (58)', img: 'assets/img/26dcf0c7a1.webp', thumb: 'assets/img/f5d65349c6.webp', href: 'trai-nghiem.html?nghe=lo-gach-co-chien', alt: 'Sân phơi gạch, ngói cạnh lò ven sông Cổ Chiên', status: 'free' },
    { id: 'dong-lac', name: 'Đồng lác Định Yên', short: 'Đồng lác', group: 'ven-song', province: 'Đồng Tháp', duration: '1 giờ', priceFrom: 50000, rating: '4,6 (31)', img: 'assets/img/bd1da3ea7d.webp', thumb: 'assets/img/bd1da3ea7d.webp', href: 'trai-nghiem.html?nghe=dong-lac', alt: 'Sợi lác nhuộm đỏ phơi kín sân ở Định Yên', status: 'try' },
  ];
  D.crafts.forEach(c => { c.canTry = c.status === 'try'; });
  D.findCraft = id => D.crafts.find(c => c.id === id) || null;

  D.provinces = [
    { id: 'vinh-long', name: 'Vĩnh Long', crafts: 'Gốm đỏ, kẹo dừa, bánh tráng', count: '9 nơi', time: '2–3 giờ' },
    { id: 'dong-thap', name: 'Đồng Tháp', crafts: 'Dệt chiếu, làng hoa Sa Đéc', count: '6 nơi', time: '3 giờ' },
    { id: 'can-tho', name: 'Cần Thơ', crafts: 'Bánh pía, bánh tráng', count: '5 nơi', time: '3,5 giờ' },
    { id: 'an-giang', name: 'An Giang', crafts: 'Lụa Tân Châu, đường thốt nốt', count: '4 nơi', time: '5 giờ' },
  ];
  D.provinceId = name => { const p = D.provinces.find(p => p.name === name); return p ? p.id : ''; };

  /* Nhóm nghề (trang 2, 2.1). lead: câu mở đầu ở trang nhóm (sau số nghề). unit: đơn vị đếm trên thẻ nhóm. */
  D.craftGroups = [
    { id: 'thu-cong', name: 'Thủ công', desc: 'Gốm, chiếu, lụa, đan lác. Phần lớn có nơi cho khách làm thử.', lead: 'nghề làm bằng tay từ đất, cói, tơ và lác.', examples: 'Gốm, chiếu, lụa, đan lác', unit: 'nghề', cover: 'assets/img/c9445b8852.webp' },
    { id: 'banh-keo', name: 'Bánh kẹo dân gian', desc: 'Làm xong trong một buổi, ăn được ngay tại chỗ.', examples: 'Kẹo dừa, bánh pía, bánh tráng', unit: 'nghề', cover: 'assets/img/1e515d15a5.webp' },
    { id: 'nghe-thuat', name: 'Nghệ thuật truyền thống', desc: 'Nghe và học vài câu, không cần biết nhạc trước.', examples: 'Đờn ca tài tử, hát bội', unit: 'nghề', cover: 'assets/img/fbb7f3a36e.webp' },
    { id: 'ven-song', name: 'Làng ven sông', desc: 'Đi xuồng, đi bộ, xem người trong làng làm việc.', examples: 'Làng hoa, làng lò gạch', unit: 'làng', cover: 'assets/img/21d340adb1.webp' },
  ];
  D.findCraftGroup = id => D.craftGroups.find(g => g.id === id) || null;
  D.craftStatus = { try: 'Có nơi làm thử', visit: 'Chỉ tham quan', free: 'Đi tự do' };

  /* Thẻ nghề có nhãn trạng thái và giá "Miễn phí" (cùng class với CN.render.craftCard). Gọi sau khi site.js đã chạy. */
  D.renderCraft = function (c) {
    const CN = window.CN, esc = CN.escapeHtml;
    const st = c.status || 'try';
    const price = c.priceFrom ? '<span class="price"><b>Từ ' + CN.money(c.priceFrom) + '</b><small>/người</small></span>' : '<span class="price"><b>Miễn phí</b></span>';
    return '<article class="card-craft" data-status="' + st + '">' +
      '<div class="media">' +
        '<img src="' + c.img + '" alt="' + esc(c.alt || c.name) + '" loading="lazy" width="842" height="600">' +
        '<span class="media__tl badge badge--' + st + '"><span class="i i-check"></span>' + (D.craftStatus[st] || '') + '</span>' +
        '<button class="media__tr save-btn" type="button" data-save="craft:' + c.id + '" data-save-label="' + esc(c.name) + '" aria-pressed="false"><span class="i i-heart"></span></button>' +
      '</div>' +
      '<div class="card-exp__body">' +
        '<h3 class="card-craft__name"><a class="card-craft__link" href="' + (c.href || 'trai-nghiem.html?nghe=' + c.id) + '">' + esc(c.name) + '</a></h3>' +
        '<p class="card-craft__meta"><span><span class="i i-pin"></span>' + esc(c.province) + '</span><span><span class="i i-clock"></span>' + esc(c.duration) + '</span></p>' +
        '<div class="card-craft__foot">' + price +
        (c.rating ? '<span class="rating"><span class="i i-star"></span>' + esc(c.rating) + '</span>' : '') + '</div>' +
      '</div></article>';
  };
})();
