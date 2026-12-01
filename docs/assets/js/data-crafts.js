/* Dữ liệu nghề thủ công. Trang 2, 2.1, 2.2 đọc từ đây.
   Trường dùng chung: id, name, group, province, duration, priceFrom, rating, img, thumb (ảnh tròn 76px), href. */
(function () {
  const D = (window.CN_DATA = window.CN_DATA || {});
  D.crafts = [
    { id: 'gom-do', name: 'Gốm đỏ Mang Thít', short: 'Gốm', group: 'thu-cong', province: 'Vĩnh Long', duration: '2 giờ', priceFrom: 180000, rating: '4,9 (214)', img: 'assets/img/8f25858610.webp', thumb: 'assets/img/2c4390e556.webp', href: 'nghe-gom-do.html', alt: 'Chum gốm đỏ lớn xếp dưới mái lò' },
    { id: 'det-chieu', name: 'Dệt chiếu Định Yên', short: 'Dệt chiếu', group: 'thu-cong', province: 'Đồng Tháp', duration: '2 giờ', priceFrom: 120000, rating: '4,8 (156)', img: 'assets/img/c9445b8852.webp', thumb: 'assets/img/4e4c6e169e.webp', alt: 'Bà cụ dệt chiếu cói bên khung gỗ' },
    { id: 'lua-tan-chau', name: 'Lụa Tân Châu', short: 'Lụa', group: 'thu-cong', province: 'An Giang', duration: '3 giờ', priceFrom: 250000, rating: '4,8 (98)', img: 'assets/img/8c14100c20.webp', thumb: 'assets/img/9df7846517.webp', alt: 'Khung dệt lụa đen Tân Châu' },
    { id: 'keo-dua', name: 'Kẹo dừa Bến Tre', short: 'Kẹo dừa', group: 'banh-keo', province: 'Vĩnh Long', duration: '1,5 giờ', priceFrom: 90000, rating: '4,9 (342)', img: 'assets/img/13fb636102.webp', thumb: 'assets/img/49d7532c2f.webp', alt: 'Tay cắt thanh kẹo dừa trên bàn gỗ' },
    { id: 'banh-pia', name: 'Bánh pía Sóc Trăng', short: 'Bánh pía', group: 'banh-keo', province: 'Cần Thơ', duration: '2 giờ', priceFrom: 150000, rating: '4,7 (87)', img: 'assets/img/390549b028.webp', thumb: 'assets/img/734148f923.webp', alt: 'Mâm bánh pía vàng vừa nướng' },
    { id: 'banh-trang', name: 'Bánh tráng Mỹ Lồng', short: 'Bánh tráng', group: 'banh-keo', province: 'Vĩnh Long', duration: '1,5 giờ', priceFrom: 80000, rating: '4,8 (121)', img: 'assets/img/1e515d15a5.webp', thumb: 'assets/img/74f2fc0446.webp', alt: 'Bánh tráng phơi kín giàn tre' },
    { id: 'lang-hoa', name: 'Làng hoa Sa Đéc', short: 'Làng hoa', group: 'ven-song', province: 'Đồng Tháp', duration: '3 giờ', priceFrom: 200000, rating: '4,9 (88)', img: 'assets/img/21d340adb1.webp', thumb: 'assets/img/df63166f35.webp', href: 'lang-hoa-sa-dec.html', alt: 'Xuồng chở hoa trên kênh Sa Đéc' },
    { id: 'don-ca', name: 'Đờn ca tài tử', short: 'Đờn ca tài tử', group: 'nghe-thuat', province: 'Cần Thơ', duration: '2 giờ', priceFrom: 120000, rating: '4,8 (40)', img: 'assets/img/1ce7ba2a33.webp', thumb: 'assets/img/1612371dc6.webp', alt: 'Nghệ nhân đờn kìm bên bến sông' },
    { id: 'gach-ngoi', name: 'Gạch, ngói Mang Thít', short: 'Gạch, ngói', group: 'ven-song', province: 'Vĩnh Long', duration: '1 giờ', priceFrom: 0, rating: '4,8 (64)', img: 'assets/img/baed8c2c98.webp', thumb: 'assets/img/f5d65349c6.webp', alt: 'Dãy lò gạch hình vòm bên sông' },
  ];
  D.findCraft = id => D.crafts.find(c => c.id === id) || null;
  D.provinces = [
    { id: 'vinh-long', name: 'Vĩnh Long', crafts: 'Gốm đỏ, kẹo dừa, bánh tráng', count: '9 nơi', time: '2–3 giờ' },
    { id: 'dong-thap', name: 'Đồng Tháp', crafts: 'Dệt chiếu, làng hoa Sa Đéc', count: '6 nơi', time: '3 giờ' },
    { id: 'can-tho', name: 'Cần Thơ', crafts: 'Bánh pía, bánh tráng', count: '5 nơi', time: '3,5 giờ' },
    { id: 'an-giang', name: 'An Giang', crafts: 'Lụa Tân Châu, đường thốt nốt', count: '4 nơi', time: '5 giờ' },
  ];
})();
