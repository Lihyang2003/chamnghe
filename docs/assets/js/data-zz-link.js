/* Nối dữ liệu sau khi mọi file data-*.js đã nạp (tên bắt đầu "zz" để nạp cuối):
   - mỗi trải nghiệm thuộc một làng (village); mỗi làng có exps = các trải nghiệm của nó, hosts = số trải nghiệm
     (18 làng, 48 nơi nhận khách = 48 trải nghiệm);
   - trải nghiệm chưa có "nearby" thì lấy 3 buổi gần nhất cùng tỉnh;
   - vài làng đổi sang ảnh minh hoạ đúng nghề (ảnh wm-* từ Wikimedia Commons, nguồn ở nguon-anh.html). */
(function () {
  const D = window.CN_DATA || {};
  if (!D.experiences || !D.places) return;
  const VMAP = {
    'gom-mang-thit': 'lang-gom-mang-thit', 'lo-gach-hoang-hon': 'lang-gom-mang-thit', 'thuyen-lo-gom': 'lang-gom-mang-thit',
    'det-chieu-dinh-yen': 'lang-chieu-dinh-yen', 'banh-trang-my-long': 'lang-banh-trang-my-long', 'xuong-hoa-sa-dec': 'lang-hoa-sa-dec',
    'keo-dua-co-sau': 'lang-keo-dua-mo-cay', 'lua-tan-chau': 'lang-lua-tan-chau', 'banh-pia-vung-thom': 'lang-banh-pia-vung-thom',
    'banh-pia-sau-rieng': 'lang-hu-tieu-cai-rang',
  };
  D.experiences.forEach(x => { if (!x.village) x.village = VMAP[x.id] || null; });

  const PHOTO = {
    'lang-nem-lai-vung': ['assets/img/wm-f112123055.webp', 'Quýt hồng chín trên cành ở Lai Vung'],
    'lang-thot-not-tri-ton': ['assets/img/wm-f3498666.webp', 'Những bánh đường thốt nốt vàng nhạt'],
    'lang-hu-tieu-cai-rang': ['assets/img/wm-f32445368.webp', 'Ghe xuồng buôn bán trên chợ nổi Cái Răng'],
    'lang-tho-cam-van-giao': ['assets/img/wm-f178779871.webp', 'Khung dệt thổ cẩm căng những sợi màu'],
    'lang-bot-sa-dec': ['assets/img/1e515d15a5.webp', 'Bánh bột gạo phơi trên giàn tre'],
  };
  const CRAFT = { 'lang-banh-phong-son-doc': 'banh-phong-son-doc', 'lang-nem-lai-vung': 'nem-lai-vung', 'lang-bot-sa-dec': 'bot-sa-dec', 'lang-hu-tieu-cai-rang': 'hu-tieu-cai-rang', 'lang-tho-cam-van-giao': 'tho-cam-van-giao', 'lang-thot-not-tri-ton': 'duong-thot-not', 'lang-chieu-ca-hom': 'chieu-ca-hom', 'lang-banh-trang-thuan-hung': 'banh-trang-thuan-hung' };

  D.places.forEach(p => {
    const ex = D.experiences.filter(x => x.village === p.id);
    if (ex.length) { p.exps = ex.map(x => x.id); p.hosts = ex.length; p.tryable = p.tryable || ex.some(x => x.price > 0); }
    if (CRAFT[p.id]) p.craftId = CRAFT[p.id];
    if (PHOTO[p.id]) { p.img = p.thumb = PHOTO[p.id][0]; p.alt = PHOTO[p.id][1]; }
  });

  const pos = id => { const p = D.places.find(q => q.id === id); return p ? [p.x, p.y] : null; };
  D.experiences.forEach(x => {
    if (x.nearby && x.nearby.length) return;
    const a = pos(x.village);
    x.nearby = D.experiences
      .filter(y => y.id !== x.id && y.provinceId === x.provinceId)
      .map(y => { const b = pos(y.village); return { y, d: a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 99 }; })
      .sort((m, n) => m.d - n.d || (m.y.price ? 0 : 1) - (n.y.price ? 0 : 1))
      .slice(0, 3)
      .map(({ y, d }) => ({ id: y.id, dist: y.village === x.village ? 'cùng làng' : 'cách ' + Math.max(10, Math.round(d * 1.6 / 5) * 5) + ' phút' }));
  });
})();
