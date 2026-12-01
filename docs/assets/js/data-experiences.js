/* Dữ liệu trải nghiệm (buổi làm thử). Ngày theo lịch 2026: Thứ Bảy 5/12, Chủ nhật 6/12, Thứ Bảy 12/12, Chủ nhật 13/12.
   Trường dùng chung: id, title, craft (id nghề), province, place, duration, groupMax, price (0 = miễn phí), img, sessions[{date, time, seats}].
   Trang 1.1 đọc thêm: host, hostRole, gallery, includes, excludes, steps, address... (thêm khi cần, giữ nguyên các trường trên). */
(function () {
  const D = (window.CN_DATA = window.CN_DATA || {});
  D.experiences = [
    {
      id: 'gom-mang-thit', title: 'Nặn gốm cùng nghệ nhân lò Mang Thít', craft: 'gom-do', province: 'Vĩnh Long', place: 'Mang Thít, Vĩnh Long',
      duration: '2 giờ', groupMax: 8, price: 180000, img: 'assets/img/494fe32426.webp', alt: 'Hàng chậu gốm đỏ phơi trước lò ở Mang Thít',
      host: 'Ông Nguyễn Văn Tâm', rating: '4,9', reviews: 214,
      sessions: [
        { date: '2026-12-05', time: '7:30', end: '9:30', seats: 4 },
        { date: '2026-12-05', time: '14:00', end: '16:00', seats: 6 },
        { date: '2026-12-06', time: '7:30', end: '9:30', seats: 6 },
        { date: '2026-12-12', time: '7:30', end: '9:30', seats: 8 },
        { date: '2026-12-13', time: '7:30', end: '9:30', seats: 5 },
      ],
    },
    {
      id: 'det-chieu-dinh-yen', title: 'Dệt chiếu cói với thợ Định Yên', craft: 'det-chieu', province: 'Đồng Tháp', place: 'Định Yên, Đồng Tháp',
      duration: '2 giờ', groupMax: 6, price: 120000, img: 'assets/img/97241d1d18.webp', alt: 'Thợ dệt chiếu cói bên khung dệt ở Định Yên',
      host: 'Cô Út Hằng', rating: '4,8', reviews: 156,
      sessions: [
        { date: '2026-12-05', time: '14:00', end: '16:00', seats: 6 },
        { date: '2026-12-06', time: '8:00', end: '10:00', seats: 4 },
        { date: '2026-12-13', time: '14:00', end: '16:00', seats: 6 },
      ],
    },
    {
      id: 'banh-trang-my-long', title: 'Tráng bánh tráng ở lò Mỹ Lồng', craft: 'banh-trang', province: 'Vĩnh Long', place: 'Mỹ Lồng, Vĩnh Long',
      duration: '1,5 giờ', groupMax: 10, price: 80000, img: 'assets/img/b2ddf140f1.webp', alt: 'Bánh tráng phơi trên giàn tre ở Mỹ Lồng',
      host: 'Chú Bảy Lồng', rating: '4,8', reviews: 121,
      sessions: [
        { date: '2026-12-05', time: '6:30', end: '8:00', seats: 2 },
        { date: '2026-12-06', time: '6:30', end: '8:00', seats: 5 },
        { date: '2026-12-12', time: '6:30', end: '8:00', seats: 10 },
      ],
    },
    {
      id: 'xuong-hoa-sa-dec', title: 'Chèo xuồng dạo làng hoa Sa Đéc', craft: 'lang-hoa', province: 'Đồng Tháp', place: 'Sa Đéc, Đồng Tháp',
      duration: '3 giờ', groupMax: 8, price: 200000, img: 'assets/img/21d340adb1.webp', alt: 'Xuồng chở hoa trên kênh ở làng hoa Sa Đéc',
      host: 'Anh Tư Sa Đéc', rating: '4,9', reviews: 88,
      sessions: [
        { date: '2026-12-05', time: '6:00', end: '9:00', seats: 8 },
        { date: '2026-12-12', time: '6:00', end: '9:00', seats: 8 },
      ],
    },
    {
      id: 'keo-dua-co-sau', title: 'Gói kẹo dừa với cô Sáu', craft: 'keo-dua', province: 'Vĩnh Long', place: 'Mỏ Cày, Vĩnh Long',
      duration: '1,5 giờ', groupMax: 10, price: 90000, img: 'assets/img/13fb636102.webp', alt: 'Kẹo dừa vừa cắt, gói trong giấy',
      host: 'Cô Sáu', rating: '4,9', reviews: 342,
      sessions: [
        { date: '2026-12-05', time: '13:30', end: '15:00', seats: 5 },
        { date: '2026-12-06', time: '13:30', end: '15:00', seats: 7 },
        { date: '2026-12-12', time: '13:30', end: '15:00', seats: 10 },
      ],
    },
    {
      id: 'lua-tan-chau', title: 'Nhuộm lụa Tân Châu bằng trái mặc nưa', craft: 'lua-tan-chau', province: 'An Giang', place: 'Tân Châu, An Giang',
      duration: '3 giờ', groupMax: 6, price: 250000, img: 'assets/img/8c14100c20.webp', alt: 'Cuộn lụa đen Tân Châu bóng dưới nắng',
      host: 'Bà Năm Lụa', rating: '4,8', reviews: 98,
      sessions: [
        { date: '2026-12-06', time: '8:00', end: '11:00', seats: 3 },
        { date: '2026-12-13', time: '8:00', end: '11:00', seats: 6 },
      ],
    },
    {
      id: 'banh-pia-vung-thom', title: 'Làm bánh pía ở lò Vũng Thơm', craft: 'banh-pia', province: 'Cần Thơ', place: 'Vũng Thơm, Cần Thơ',
      duration: '2 giờ', groupMax: 8, price: 150000, img: 'assets/img/390549b028.webp', alt: 'Bánh pía vừa ra lò, vỏ ngàn lớp',
      host: 'Chị Mỹ Vũng Thơm', rating: '4,7', reviews: 87,
      sessions: [
        { date: '2026-12-12', time: '9:00', end: '11:00', seats: 6 },
        { date: '2026-12-13', time: '9:00', end: '11:00', seats: 6 },
      ],
    },
    {
      id: 'lo-gach-hoang-hon', title: 'Xem lò gạch bên sông lúc hoàng hôn', craft: 'gach-ngoi', province: 'Vĩnh Long', place: 'Mang Thít, Vĩnh Long',
      duration: '1 giờ', groupMax: 12, price: 0, img: 'assets/img/baed8c2c98.webp', alt: 'Dãy lò gạch hình vòm bên sông Cổ Chiên',
      host: 'Hợp tác xã gạch gốm Mang Thít', rating: '4,8', reviews: 64,
      sessions: [
        { date: '2026-12-05', time: '17:00', end: '18:00', seats: 12 },
        { date: '2026-12-06', time: '17:00', end: '18:00', seats: 12 },
      ],
    },
  ];
  D.findExperience = id => D.experiences.find(x => x.id === id) || null;
})();
