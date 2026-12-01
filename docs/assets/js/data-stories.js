/* Dữ liệu câu chuyện (bài viết). Trang 5 (cau-chuyen), 5.1 (bai-viet), 5.2 (nguoi-giu-nghe) và ô tìm kiếm đọc từ đây.
   Trường: id, title, category (id nhóm), categoryName, province (id tỉnh), provinceName, readMinutes, date (YYYY-MM-DD),
   img, alt, excerpt, href, featured (bài nổi bật đầu trang Câu chuyện), artisan (id người giữ nghề nếu có).
   CN_DATA.storyCategories: các nhóm lọc. CN_DATA.storyCardHtml(story, opts): HTML thẻ bài viết dùng chung (cần CSS .card-story ở p-cau-chuyen.css). */
(function () {
  const D = (window.CN_DATA = window.CN_DATA || {});
  D.storyCategories = [
    { id: 'nguoi-giu-nghe', name: 'Người giữ nghề' },
    { id: 'ghi-chep', name: 'Ghi chép chuyến đi' },
    { id: 'tu-lieu', name: 'Tư liệu nghề' },
  ];
  const CAT = { 'nguoi-giu-nghe': 'Người giữ nghề', 'ghi-chep': 'Ghi chép chuyến đi', 'tu-lieu': 'Tư liệu nghề' };
  const PN = { 'vinh-long': 'Vĩnh Long', 'dong-thap': 'Đồng Tháp', 'can-tho': 'Cần Thơ', 'an-giang': 'An Giang' };
  const S = o => Object.assign({ href: 'bai-viet.html', categoryName: CAT[o.category], provinceName: PN[o.province], featured: false }, o);
  D.stories = [
    S({ id: '40-nam-giu-lua-mang-thit', title: '40 năm giữ lửa lò gốm ở Mang Thít', category: 'nguoi-giu-nghe', province: 'vinh-long', readMinutes: 8, date: '2026-11-12',
      img: 'assets/img/526f055a26.webp', alt: 'Ông Tâm đứng trong lòng lò gốm hình vòm, tay chỉ lên mái lò',
      excerpt: 'Ông Tâm bắt đầu phụ lò năm 18 tuổi. Giờ lò của ông là một trong số ít lò còn đốt trấu theo kiểu cũ ở xã Mỹ An.',
      featured: true, artisan: 'ong-tam' }),
    S({ id: 'soi-lac-dinh-yen', title: 'Sợi lác phơi đỏ sân nhà ở Định Yên', category: 'ghi-chep', province: 'dong-thap', readMinutes: 6, date: '2026-11-03',
      img: 'assets/img/bd1da3ea7d.webp', alt: 'Người phụ nữ đứng giữa những bó lác nhuộm xanh, đỏ phơi trên sân',
      excerpt: 'Mùa nắng ở Định Yên, sân nhà nào cũng phơi kín lác nhuộm để kịp dệt chiếu.' }),
    S({ id: 'tieng-don-kim-ben-song', title: 'Tiếng đờn kìm bên bến sông', category: 'nguoi-giu-nghe', province: 'can-tho', readMinutes: 4, date: '2026-10-28',
      img: 'assets/img/1ce7ba2a33.webp', alt: 'Nghệ nhân đờn kìm bên bến sông lúc hoàng hôn',
      excerpt: 'Chiều cuối tuần, nhóm đờn ca tài tử ngồi đờn bên bến sông, ai ghé cũng được nghe.' }),
    S({ id: 'trang-banh-my-long', title: 'Một buổi sáng tráng bánh ở Mỹ Lồng', category: 'ghi-chep', province: 'vinh-long', readMinutes: 5, date: '2026-10-20',
      img: 'assets/img/b2ddf140f1.webp', alt: 'Chồng bánh tráng vừa phơi khô trên mâm',
      excerpt: 'Lò bánh tráng nhóm lửa từ trước khi trời sáng. Đến giữa buổi, giàn tre đã phơi kín bánh.' }),
    S({ id: 'lua-tan-chau-mac-nua', title: 'Vì sao lụa Tân Châu nhuộm bằng trái mặc nưa', category: 'tu-lieu', province: 'an-giang', readMinutes: 7, date: '2026-10-14',
      img: 'assets/img/8c14100c20.webp', alt: 'Khung dệt gỗ với tấm lụa đen Tân Châu',
      excerpt: 'Trái mặc nưa giã nát, ngâm, nhuộm rồi phơi nhiều lần mới ra màu đen bóng của lụa Tân Châu.' }),
    S({ id: 'co-sau-keo-dua', title: 'Cô Sáu và chảo kẹo dừa mỗi sáng', category: 'nguoi-giu-nghe', province: 'vinh-long', readMinutes: 6, date: '2026-10-07',
      img: 'assets/img/13fb636102.webp', alt: 'Tay cô Sáu gói từng viên kẹo dừa trên bàn gỗ',
      excerpt: 'Mỗi sáng cô Sáu nấu kẹo, rồi cùng mấy chị trong xóm cắt và gói bằng tay.' }),
    S({ id: 'sa-dec-truoc-tet', title: 'Làng hoa Sa Đéc những ngày trước Tết', category: 'ghi-chep', province: 'dong-thap', readMinutes: 5, date: '2026-09-30',
      img: 'assets/img/21d340adb1.webp', alt: 'Xuồng chở chậu cúc vàng trên kênh Sa Đéc',
      excerpt: 'Những tuần trước Tết, nhà vườn đặt chậu hoa lên giàn tre bắc ngang kênh để tưới và chở bằng xuồng.' }),
    S({ id: 'me-gom-bao-lau', title: 'Một mẻ gốm mất bao lâu?', category: 'tu-lieu', province: 'vinh-long', readMinutes: 4, date: '2026-10-02',
      img: 'assets/img/baed8c2c98.webp', alt: 'Dãy lò gốm đỏ hình vòm bên sông Cổ Chiên',
      excerpt: 'Từ lúc nhồi đất đến lúc mở lò, một mẻ chậu ở Mang Thít đi qua những bước nào.', artisan: 'ong-tam' }),
  ];
  D.findStory = id => D.stories.find(s => s.id === id) || null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dmy = s => { const [y, m, d] = String(s).split('-'); return d + '/' + m + '/' + y; };
  /* opts.date: false để ẩn ngày (khối "Đọc tiếp"), opts.tag: thẻ tiêu đề (mặc định h3) */
  D.storyCardHtml = (s, opts) => {
    opts = opts || {};
    const h = opts.tag || 'h3';
    const meta = s.readMinutes + ' phút đọc' + (opts.date === false ? '' : ' · ' + dmy(s.date));
    return '<article class="card-story" data-cat="' + s.category + '">' +
      '<div class="card-story__media"><img src="' + s.img + '" alt="' + esc(s.alt || '') + '" width="842" height="520" loading="lazy"></div>' +
      '<p class="card-story__cat">' + esc(s.categoryName) + '</p>' +
      '<' + h + ' class="card-story__title"><a href="' + s.href + '">' + esc(s.title) + '</a></' + h + '>' +
      '<p class="card-story__meta">' + meta + '</p>' +
      '</article>';
  };
})();
