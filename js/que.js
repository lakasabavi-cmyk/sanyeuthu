/* ============================================================
   que.js — REO QUẺ: quẻ ngày cá nhân (v1.91)
   ★ Lịch pháp: thư viện lunar-javascript của 6tail (MIT) tại
     js/vendor/lunar.js — giữ nguyên thuật toán, chỉ nạp gói
     ngôn ngữ tiếng Việt qua LunarUtil.setMessages('vi').
   ★ Cung mệnh (Bát trạch) tính từ năm sinh âm lịch + giới tính.
   ★ Kết luận ngày: ngũ hành ngày sinh/khắc nhật chủ, xung/hợp
     tuổi, trực, hoàng đạo/hắc đạo, nghi kỵ → Cát / Bình / Hung.
   ============================================================ */
(function(){
'use strict';
if(typeof I18n==='undefined'||typeof Lunar==='undefined')return;

/* ===== GÓI TIẾNG VIỆT CHO lunar-javascript (803 khóa) ===== */
var VI={
'tg.jia':'Giáp','tg.yi':'Ất','tg.bing':'Bính','tg.ding':'Đinh','tg.wu':'Mậu','tg.ji':'Kỷ','tg.geng':'Canh','tg.xin':'Tân','tg.ren':'Nhâm','tg.gui':'Quý',
'dz.zi':'Tý','dz.chou':'Sửu','dz.yin':'Dần','dz.mao':'Mão','dz.chen':'Thìn','dz.si':'Tỵ','dz.wu':'Ngọ','dz.wei':'Mùi','dz.shen':'Thân','dz.you':'Dậu','dz.xu':'Tuất','dz.hai':'Hợi',
'zx.jian':'Kiến','zx.chu':'Trừ','zx.man':'Mãn','zx.ping':'Bình','zx.ding':'Định','zx.zhi':'Chấp','zx.po':'Phá','zx.wei':'Nguy','zx.cheng':'Thành','zx.shou':'Thu','zx.kai':'Khai','zx.bi':'Bế',
'sx.rat':'Chuột','sx.ox':'Trâu','sx.tiger':'Hổ','sx.rabbit':'Mèo','sx.dragon':'Rồng','sx.snake':'Rắn','sx.horse':'Ngựa','sx.goat':'Dê','sx.monkey':'Khỉ','sx.rooster':'Gà','sx.dog':'Chó','sx.pig':'Lợn',
'dw.long':'Long','dw.niu':'Ngưu','dw.gou':'Cẩu','dw.yang':'Dương','dw.tu':'Thố','dw.shu':'Thử','dw.ji':'Kê','dw.ma':'Mã','dw.hu':'Hổ','dw.zhu':'Trư','dw.hou':'Hầu','dw.she':'Xà','dw.huLi':'Hồ','dw.yan':'Yến','dw.bao':'Báo','dw.yuan':'Viên','dw.yin':'Dẫn','dw.lu':'Lộc','dw.wu':'Ô','dw.jiao':'Giao','dw.lang':'Lang','dw.fu':'Phúc','dw.zhang':'Chương','dw.xu':'Tuất','dw.xie':'Giải','dw.han':'Hãn','dw.he':'Hạp','dw.zhi':'Trĩ',
'wx.jin':'Kim','wx.mu':'Mộc','wx.shui':'Thủy','wx.huo':'Hỏa','wx.tu':'Thổ','wx.ri':'Nhật','wx.yue':'Nguyệt',
'n.zero':'0','n.one':'1','n.two':'2','n.three':'3','n.four':'4','n.five':'5','n.six':'6','n.seven':'7','n.eight':'8','n.nine':'9','n.ten':'10','n.eleven':'11','n.twelve':'12',
'd.one':'Mùng 1','d.two':'Mùng 2','d.three':'Mùng 3','d.four':'Mùng 4','d.five':'Mùng 5','d.six':'Mùng 6','d.seven':'Mùng 7','d.eight':'Mùng 8','d.nine':'Mùng 9','d.ten':'Mùng 10','d.eleven':'11','d.twelve':'12','d.thirteen':'13','d.fourteen':'14','d.fifteen':'15','d.sixteen':'16','d.seventeen':'17','d.eighteen':'18','d.nighteen':'19','d.twenty':'20','d.twentyOne':'21','d.twentyTwo':'22','d.twentyThree':'23','d.twentyFour':'24','d.twentyFive':'25','d.twentySix':'26','d.twentySeven':'27','d.twentyEight':'28','d.twentyNine':'29','d.thirty':'30',
'm.one':'Giêng','m.two':'Hai','m.three':'Ba','m.four':'Tư','m.five':'Năm','m.six':'Sáu','m.seven':'Bảy','m.eight':'Tám','m.nine':'Chín','m.ten':'Mười','m.eleven':'Mười một','m.twelve':'Chạp',
'w.sun':'Chủ nhật','w.mon':'Thứ hai','w.tues':'Thứ ba','w.wed':'Thứ tư','w.thur':'Thứ năm','w.fri':'Thứ sáu','w.sat':'Thứ bảy',
'xz.aries':'Bạch Dương','xz.taurus':'Kim Ngưu','xz.gemini':'Song Tử','xz.cancer':'Cự Giải','xz.leo':'Sư Tử','xz.virgo':'Xử Nữ','xz.libra':'Thiên Bình','xz.scorpio':'Thiên Yết','xz.sagittarius':'Nhân Mã','xz.capricornus':'Ma Kết','xz.aquarius':'Bảo Bình','xz.pisces':'Song Ngư',
'bg.qian':'Càn','bg.kun':'Khôn','bg.zhen':'Chấn','bg.xun':'Tốn','bg.kan':'Khảm','bg.li':'Ly','bg.gen':'Cấn','bg.dui':'Đoài',
'ps.center':'Trung','ps.dong':'Đông','ps.nan':'Nam','ps.xi':'Tây','ps.bei':'Bắc','ps.zhong':'Trung cung','ps.zhengDong':'Chính Đông','ps.zhengNan':'Chính Nam','ps.zhengXi':'Chính Tây','ps.zhengBei':'Chính Bắc','ps.dongBei':'Đông Bắc','ps.dongNan':'Đông Nam','ps.xiBei':'Tây Bắc','ps.xiNan':'Tây Nam','ps.wai':'Ngoài','ps.fangNei':'Trong phòng',
'jq.dongZhi':'Đông Chí','jq.xiaoHan':'Tiểu Hàn','jq.daHan':'Đại Hàn','jq.liChun':'Lập Xuân','jq.yuShui':'Vũ Thủy','jq.jingZhe':'Kinh Trập','jq.chunFen':'Xuân Phân','jq.qingMing':'Thanh Minh','jq.guYu':'Cốc Vũ','jq.liXia':'Lập Hạ','jq.xiaoMan':'Tiểu Mãn','jq.mangZhong':'Mang Chủng','jq.xiaZhi':'Hạ Chí','jq.xiaoShu':'Tiểu Thử','jq.daShu':'Đại Thử','jq.liQiu':'Lập Thu','jq.chuShu':'Xử Thử','jq.baiLu':'Bạch Lộ','jq.qiuFen':'Thu Phân','jq.hanLu':'Hàn Lộ','jq.shuangJiang':'Sương Giáng','jq.liDong':'Lập Đông','jq.xiaoXue':'Tiểu Tuyết','jq.daXue':'Đại Tuyết',
'ss.biJian':'Tỷ Kiên','ss.jieCai':'Kiếp Tài','ss.shiShen':'Thực Thần','ss.shangGuan':'Thương Quan','ss.pianCai':'Thiên Tài','ss.zhengCai':'Chính Tài','ss.qiSha':'Thất Sát','ss.zhengGuan':'Chính Quan','ss.pianYin':'Thiên Ấn','ss.zhengYin':'Chính Ấn',
's.none':'Không','s.huangDao':'Hoàng đạo','s.heiDao':'Hắc đạo','s.goodLuck':'Cát','s.badLuck':'Hung','s.yin':'Âm','s.yang':'Dương','s.white':'Trắng','s.black':'Đen','s.blue':'Xanh biếc','s.green':'Xanh lục','s.yellow':'Vàng','s.red':'Đỏ','s.purple':'Tím',
'jr.chuXi':'Tất niên','jr.chunJie':'Tết Nguyên đán','jr.yuanXiao':'Tết Nguyên tiêu','jr.longTou':'Tết Long đầu','jr.duanWu':'Tết Đoan ngọ','jr.qiXi':'Thất tịch','jr.zhongQiu':'Tết Trung thu','jr.chongYang':'Tết Trùng dương','jr.laBa':'Tết Lạp bát','jr.yuanDan':'Tết Dương lịch','jr.qingRen':'Lễ Tình nhân','jr.fuNv':'Quốc tế Phụ nữ','jr.zhiShu':'Tết trồng cây','jr.xiaoFei':'Ngày Quyền người tiêu dùng','jr.wuYi':'Quốc tế Lao động','jr.qingNian':'Ngày Thanh niên','jr.erTong':'Quốc tế Thiếu nhi','jr.yuRen':'Ngày Cá tháng Tư','jr.jianDang':'Ngày thành lập Đảng','jr.jianJun':'Ngày thành lập Quân đội','jr.jiaoShi':'Ngày Nhà giáo','jr.guoQing':'Quốc khánh','jr.wanShengYe':'Đêm Halloween','jr.wanSheng':'Halloween','jr.pingAn':'Đêm Giáng sinh','jr.shengDan':'Giáng sinh',
'ds.changSheng':'Trường Sinh','ds.muYu':'Mộc Dục','ds.guanDai':'Quan Đới','ds.linGuan':'Lâm Quan','ds.diWang':'Đế Vượng','ds.shuai':'Suy','ds.bing':'Bệnh','ds.si':'Tử','ds.mu':'Mộ','ds.jue':'Tuyệt','ds.tai':'Thai','ds.yang':'Dưỡng',
'ts.zhan':'Chiếm','ts.hu':'Hộ','ts.win':'Song','ts.fang':'Phòng','ts.chuang':'Giường','ts.lu':'Lò','ts.zao':'Bếp','ts.dui':'Cối','ts.mo':'Cối xay','ts.xi':'Ổ','ts.chu':'Bếp núc','ts.ce':'Nhà vệ sinh','ts.cang':'Kho','ts.cangKu':'Kho tàng','ts.daMen':'Cổng lớn','ts.men':'Cửa','ts.tang':'Sảnh',
'ly.xianSheng':'Tiên Thắng','ly.xianFu':'Tiên Phụ','ly.youYin':'Hữu Dẫn','ly.foMie':'Phật Diệt','ly.daAn':'Đại An','ly.chiKou':'Xích Khẩu',
'xx.bi':'Tất','xx.yi':'Dực','xx.ji':'Cơ','xx.kui':'Khuê','xx.gui':'Quỷ','xx.di':'Đê','xx.xu':'Hư','xx.wei':'Nguy','xx.zi':'Chủy','xx.zhen':'Chẩn','xx.dou':'Đẩu','xx.lou':'Lâu','xx.liu':'Liễu','xx.fang':'Phòng','xx.xin':'Tâm','xx.shi':'Thất','xx.can':'Sâm','xx.jiao':'Giác','xx.niu':'Ngưu','xx.vei':'Vị','xx.xing':'Tinh','xx.zhang':'Trương','xx.tail':'Vĩ','xx.qiang':'Bích','xx.jing':'Tỉnh','xx.kang':'Cang','xx.nv':'Nữ','xx.mao':'Mão',
'sz.chun':'Xuân','sz.xia':'Hạ','sz.qiu':'Thu','sz.dong':'Đông',
'od.first':'Mạnh','od.second':'Trọng','od.third':'Quý',
'yx.shuo':'Sóc','yx.jiShuo':'Ký Sóc','yx.eMeiXin':'Nga Mi Tân','yx.eMei':'Nga Mi','yx.xi':'Tịch','yx.shangXian':'Thượng Huyền','yx.jiuYe':'Cửu Dạ','yx.night':'Tiêu','yx.jianYingTu':'Tiệm Doanh Đột','yx.xiaoWang':'Tiểu Vọng','yx.wang':'Vọng','yx.jiWang':'Ký Vọng','yx.liDai':'Lập Đãi','yx.juDai':'Cư Đãi','yx.qinDai':'Tẩm Đãi','yx.gengDai':'Canh Đãi','yx.jianKuiTu':'Tiệm Khuy Đột','yx.xiaXian':'Hạ Huyền','yx.youMing':'Hữu Minh','yx.eMeiCan':'Nga Mi Tàn','yx.can':'Tàn','yx.xiao':'Hiểu','yx.hui':'Hối',
'ny.sangZhe':'Tang Đố','ny.baiLa':'Bạch Lạp','ny.yangLiu':'Dương Liễu','ny.jinBo':'Kim Bạc','ny.haiZhong':'Hải Trung','ny.daHai':'Đại Hải','ny.shaZhong':'Sa Trung','ny.luZhong':'Lô Trung','ny.shanXia':'Sơn Hạ','ny.daLin':'Đại Lâm','ny.pingDi':'Bình Địa','ny.luPang':'Lộ Bàng','ny.biShang':'Bích Thượng','ny.jianFeng':'Kiếm Phong','ny.shanTou':'Sơn Đầu','ny.fuDeng':'Phúc Đăng','ny.jianXia':'Giản Hạ','ny.tianHe':'Thiên Hà','ny.chengTou':'Thành Đầu','ny.daYi':'Đại Dịch','ny.chaiChuan':'Thoa Xuyến','ny.quanZhong':'Tuyền Trung','ny.daXi':'Đại Khê','ny.wuShang':'Ốc Thượng','ny.piLi':'Tích Lịch','ny.tianShang':'Thiên Thượng','ny.songBo':'Tùng Bách','ny.shiLiu':'Thạch Lựu','ny.changLiu':'Trường Lưu'
};
/* Lục thập hoa giáp: ghép can + chi */
(function(){
var G=['jia','yi','bing','ding','wu','ji','geng','xin','ren','gui'];
var Z=['zi','chou','yin','mao','chen','si','wu','wei','shen','you','xu','hai'];
var GN=['Giáp','Ất','Bính','Đinh','Mậu','Kỷ','Canh','Tân','Nhâm','Quý'];
var ZN=['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
for(var i=0;i<60;i++){var k='jz.'+G[i%10]+Z[i%12].charAt(0).toUpperCase()+Z[i%12].slice(1);VI[k]=GN[i%10]+' '+ZN[i%12];}
})();
/* Nghi / Kỵ (141 việc) */
var YJ={
'yj.jiSi':'Tế tự','yj.qiFu':'Cầu phúc','yj.qiuSi':'Cầu tự','yj.kaiGuang':'Khai quang','yj.suHui':'Tô vẽ tượng','yj.qiJiao':'Tề tiếu','yj.zhaiJiao':'Trai tiếu','yj.muYu':'Tắm gội','yj.chouShen':'Tạ thần','yj.zaoMiao':'Dựng miếu','yj.siZhao':'Tế Táo','yj.fenXiang':'Đốt hương','yj.xieTu':'Tạ thổ','yj.chuHuo':'Xuất hỏa','yj.diaoKe':'Điêu khắc','yj.jiaQu':'Cưới gả','yj.DingHun':'Đính hôn','yj.naCai':'Nạp thái','yj.wenMing':'Vấn danh','yj.naXu':'Nhận rể','yj.guiNing':'Về nhà mẹ','yj.anChuang':'An sàng','yj.heZhang':'Hợp trướng','yj.guanJi':'Lễ trưởng thành','yj.dingMeng':'Kết minh','yj.jinRenKou':'Đón người vào nhà','yj.caiYi':'Cắt may','yj.wanMian':'Cạo mặt','yj.kaiRong':'Khai dung','yj.xiuFen':'Sửa mộ','yj.qiZuan':'Khai quật mộ','yj.poTu':'Phá thổ','yj.anZang':'An táng','yj.liBei':'Dựng bia','yj.chengFu':'Mặc tang phục','yj.chuFu':'Bỏ tang phục','yj.kaiShengFen':'Đào mộ sống','yj.heShouMu':'Đóng quan tài','yj.ruLian':'Nhập liệm','yj.yiJiu':'Di quan','yj.puDu':'Phổ độ','yj.ruZhai':'Nhập trạch','yj.anXiang':'An hương','yj.anMen':'Lắp cửa','yj.xiuZao':'Tu tạo','yj.qiJi':'Khởi nền','yj.dongTu':'Động thổ','yj.shangLiang':'Thượng lương','yj.shuZhu':'Dựng cột','yj.kaiJing':'Đào giếng ao','yj.zuoBei':'Đắp đập xả nước','yj.chaiXie':'Tháo dỡ','yj.poWu':'Phá nhà','yj.huaiYuan':'Phá tường','yj.buYuan':'Vá tường','yj.faMuZuoLiang':'Đốn cây làm xà','yj.zuoZhao':'Làm bếp','yj.jieChu':'Giải trừ','yj.kaiZhuYan':'Đục lỗ cột','yj.chuanPing':'Làm vách ngăn','yj.gaiWuHeJi':'Lợp nhà hợp nóc','yj.kaiCe':'Đào nhà vệ sinh','yj.zaoCang':'Dựng kho','yj.saiXue':'Lấp huyệt','yj.pingZhi':'San đường','yj.zaoQiao':'Xây cầu','yj.zuoCe':'Làm nhà vệ sinh','yj.zhuDi':'Đắp đê','yj.kaiChi':'Đào ao','yj.faMu':'Đốn cây','yj.kaiQu':'Đào kênh','yj.jueJing':'Đào giếng','yj.saoShe':'Quét nhà','yj.fangShui':'Xả nước','yj.zaoWu':'Dựng nhà','yj.heJi':'Hợp nóc','yj.zaoChuChou':'Dựng chuồng','yj.xiuMen':'Sửa cửa','yj.dingSang':'Định chân cột','yj.zuoLiang':'Làm xà','yj.xiuShi':'Sửa tường','yj.jiaMa':'Dựng giàn','yj.kaiShi':'Khai trương','yj.guaBian':'Treo biển','yj.naChai':'Thu tiền','yj.qiuCai':'Cầu tài','yj.kaiCang':'Mở kho','yj.maiChe':'Mua xe','yj.zhiChan':'Mua sắm tài sản','yj.guYong':'Thuê người','yj.chuHuoCai':'Xuất hàng thu tiền','yj.anJiXie':'Lắp máy móc','yj.zaoCheQi':'Chế tạo xe','yj.jingLuo':'Dệt vải','yj.yunNiang':'Ủ rượu','yj.zuoRan':'Nhuộm vải','yj.guZhu':'Đúc kim loại','yj.zaoChuan':'Đóng thuyền','yj.geMi':'Lấy mật','yj.zaiZhong':'Trồng trọt','yj.quYu':'Đánh cá','yj.jieWang':'Đan lưới','yj.muYang':'Chăn nuôi','yj.anDuiWei':'Lắp cối xay','yj.xiYi':'Học nghề','yj.ruXue':'Nhập học','yj.liFa':'Cắt tóc','yj.tanBing':'Thăm bệnh','yj.jianGui':'Gặp quý nhân','yj.chengChuan':'Đi thuyền','yj.duShui':'Qua sông','yj.zhenJiu':'Châm cứu','yj.chuXing':'Xuất hành','yj.yiXi':'Chuyển nhà','yj.fenJu':'Tách hộ','yj.TiTou':'Cạo đầu','yj.zhengShou':'Cắt móng tay chân','yj.naChu':'Nhận nuôi gia súc','yj.buZhuo':'Săn bắt','yj.tianLie':'Săn bắn','yj.jiaoNiuMa':'Thuần trâu ngựa','yj.huiQinYou':'Họp mặt thân hữu','yj.fuRen':'Nhậm chức','yj.qiuYi':'Khám bệnh','yj.zhiBing':'Chữa bệnh','yj.ciSong':'Kiện tụng','yj.qiJiDongTu':'Khởi nền động thổ','yj.poWuHuaiYuan':'Phá nhà phá tường','yj.gaiWu':'Lợp nhà','yj.zaoCangKu':'Dựng kho tàng','yj.liQuanJiaoYi':'Ký kết giao dịch','yj.jiaoYi':'Giao dịch','yj.liQuan':'Ký khế ước','yj.anJi':'Lắp máy','yj.huiYou':'Gặp bạn','yj.qiuYiLiaoBing':'Khám chữa bệnh','yj.zhuShi':'Mọi việc đều kỵ','yj.yuShi':'Việc khác đừng làm','yj.xingSang':'Đưa tang','yj.duanYi':'Diệt kiến','yj.guiXiu':'Về tổ'
};
/* Thần sát (152) */
var SN={
'sn.qingLong':'Thanh Long','sn.baiHu':'Bạch Hổ','sn.zhuQue':'Chu Tước','sn.xuanWu':'Huyền Vũ','sn.mingTang':'Minh Đường','sn.tianXing':'Thiên Hình','sn.tianDe':'Thiên Đức','sn.jinKui':'Kim Quỹ','sn.yuTang':'Ngọc Đường','sn.siMing':'Tư Mệnh','sn.tianLao':'Thiên Lao','sn.gouChen':'Câu Trần','sn.tianEn':'Thiên Ân','sn.muCang':'Mẫu Thương','sn.shiYang':'Thời Dương','sn.shengQi':'Sinh Khí','sn.yiHou':'Ích Hậu','sn.zaiSha':'Tai Sát','sn.tianHuo':'Thiên Hỏa','sn.siJi':'Tứ Kỵ','sn.baLong':'Bát Long','sn.fuRi':'Phục Nhật','sn.xuShi':'Tục Thế','sn.yueSha':'Nguyệt Sát','sn.yueXu':'Nguyệt Hư','sn.xueZhi':'Huyết Chi','sn.tianZei':'Thiên Tặc','sn.wuXu':'Ngũ Hư','sn.tuFu':'Thổ Phù','sn.guiJi':'Quy Kỵ','sn.xueJi':'Huyết Kỵ','sn.yueDe':'Nguyệt Đức','sn.yueEn':'Nguyệt Ân','sn.siXiang':'Tứ Tướng','sn.wangRi':'Vương Nhật','sn.tianCang':'Thiên Thương','sn.buJiang':'Bất Tướng','sn.wuHe':'Ngũ Hợp','sn.mingFeiDui':'Minh Phệ Đối','sn.yueJian':'Nguyệt Kiến','sn.xiaoShi':'Tiểu Thời','sn.tuHu':'Thổ Phủ','sn.wangWang':'Vãng Vong','sn.yaoAn':'Yếu An','sn.siShen':'Tử Thần','sn.tianMa':'Thiên Mã','sn.jiuHu':'Cửu Hổ','sn.qiNiao':'Thất Điểu','sn.liuShe':'Lục Xà','sn.guanRi':'Quan Nhật','sn.jiQi':'Cát Kỳ','sn.yuYu':'Ngọc Vũ','sn.daShi':'Đại Thời','sn.daBai':'Đại Bại','sn.xianChi':'Hàm Trì','sn.shouRi':'Thủ Nhật','sn.tianWu':'Thiên Vu','sn.fuDe':'Phúc Đức','sn.liuYi':'Lục Nghi','sn.jinTang':'Kim Đường','sn.yanDui':'Yếm Đối','sn.zhaoYao':'Chiêu Dao','sn.jiuKong':'Cửu Không','sn.jiuKan':'Cửu Khảm','sn.jiuJiao':'Cửu Tiêu','sn.xiangRi':'Tướng Nhật','sn.baoGuang':'Bảo Quang','sn.tianGang':'Thiên Cương','sn.yueXing':'Nguyệt Hình','sn.yueHai':'Nguyệt Hại','sn.youHuo':'Du Họa','sn.chongRi':'Trùng Nhật','sn.shiDe':'Thời Đức','sn.minRi':'Dân Nhật','sn.sanHe':'Tam Hợp','sn.linRi':'Lâm Nhật','sn.shiYin':'Thời Âm','sn.mingFei':'Minh Phệ','sn.siQi':'Tử Khí','sn.diNang':'Địa Nang','sn.yueDeHe':'Nguyệt Đức Hợp','sn.jingAn':'Kính An','sn.puHu':'Phổ Hộ','sn.jieShen':'Giải Thần','sn.xiaoHao':'Tiểu Hao','sn.tianDeHe':'Thiên Đức Hợp','sn.yueKong':'Nguyệt Không','sn.yiMa':'Dịch Mã','sn.tianHou':'Thiên Hậu','sn.chuShen':'Trừ Thần','sn.yuePo':'Nguyệt Phá','sn.daHao':'Đại Hao','sn.wuLi':'Ngũ Ly','sn.yinDe':'Âm Đức','sn.fuSheng':'Phúc Sinh','sn.tianLi':'Thiên Lại','sn.zhiSi':'Trí Tử','sn.yuanWu':'Nguyên Vũ','sn.yangDe':'Dương Đức','sn.tianXi':'Thiên Hỷ','sn.tianYi':'Thiên Y','sn.yueYan':'Nguyệt Yếm','sn.diHuo':'Địa Hỏa','sn.fourHit':'Tứ Kích','sn.daSha':'Đại Sát','sn.daHui':'Đại Hội','sn.tianYuan':'Thiên Nguyện','sn.liuHe':'Lục Hợp','sn.wuFu':'Ngũ Phú','sn.shengXin':'Thánh Tâm','sn.heKui':'Hà Khôi','sn.jieSha':'Kiếp Sát','sn.siQiong':'Tứ Cùng','sn.chuShuiLong':'Xúc Thủy Long','sn.baFeng':'Bát Phong','sn.tianShe':'Thiên Xá','sn.wuMu':'Ngũ Mộ','sn.baZhuan':'Bát Chuyên','sn.yinCuo':'Âm Thác','sn.siHao':'Tứ Hao','sn.yangCuo':'Dương Thác','sn.siFei':'Tứ Phế','sn.sanYin':'Tam Âm','sn.xiaoHui':'Tiểu Hội','sn.yinDaoChongYang':'Âm Đạo Xung Dương','sn.danYin':'Đơn Âm','sn.guChen':'Cô Thần','sn.yinWei':'Âm Vị','sn.xingHen':'Hành Ngận','sn.liaoLi':'Liễu Lệ','sn.jueYin':'Tuyệt Âm','sn.chunYang':'Thuần Dương','sn.suiBo':'Tuế Bạc','sn.yinYangJiaoPo':'Âm Dương Giao Phá','sn.yinYangJuCuo':'Âm Dương Câu Thác','sn.yinYangJiChong':'Âm Dương Kích Xung','sn.zhuZhen':'Trục Trận','sn.yangCuoYinChong':'Dương Thác Âm Xung','sn.qiFu':'Thất Phù','sn.tianGou':'Thiên Cẩu','sn.chengRi':'Thành Nhật','sn.tianFu':'Thiên Phù','sn.guYang':'Cô Dương','sn.jueYang':'Tuyệt Dương','sn.chunYin':'Thuần Âm','sn.yinShen':'Âm Thần','sn.jieChu':'Giải Trừ','sn.yangPoYinChong':'Dương Phá Âm Xung','sn.sanSang':'Tam Tang','sn.guiKu':'Quỷ Khốc','sn.daTui':'Đại Thoái','sn.siLi':'Tứ Ly'
};
/* 72 hậu (75) */
var H={
'h.first':'Sơ hậu','h.second':'Nhị hậu','h.third':'Tam hậu','h.qiuYinJie':'Giun đất kết','h.miJiao':'Sừng nai rụng','h.shuiQuan':'Suối nước động','h.yanBei':'Nhạn bay bắc','h.queShi':'Chim khách làm tổ','h.zhiShi':'Chim trĩ kêu','h.jiShi':'Gà ấp trứng','h.zhengNiao':'Chim ưng săn mồi','h.shuiZe':'Mặt nước đóng băng','h.dongFeng':'Gió đông tan băng','h.zheChongShiZhen':'Sâu ngủ đông cựa mình','h.yuZhi':'Cá đội băng bơi ngược','h.taJi':'Rái cá tế cá','h.houYan':'Nhạn về bắc','h.caoMuMengDong':'Cỏ cây nảy mầm','h.taoShi':'Hoa đào nở','h.cangGeng':'Chim vàng anh hót','h.yingHua':'Ưng hóa thành cu','h.xuanNiaoZhi':'Én bay về','h.leiNai':'Sấm vang','h.shiDian':'Chớp lóe','h.tongShi':'Hoa đồng nở','h.tianShu':'Chuột đồng hóa chim','h.hongShi':'Cầu vồng hiện','h.pingShi':'Bèo sinh','h.mingJiu':'Chim cu vỗ cánh','h.daiSheng':'Chim đầu rìu đậu dâu','h.louGuo':'Dế mèn kêu','h.qiuYinChu':'Giun đất bò ra','h.wangGua':'Dưa vương mọc','h.kuCai':'Rau đắng trổ hoa','h.miCao':'Cỏ mi chết','h.maiQiu':'Lúa mì chín','h.tangLang':'Bọ ngựa sinh','h.juShi':'Chim bá lao kêu','h.fanShe':'Chim bách thiệt im tiếng','h.luJia':'Sừng hươu rụng','h.tiaoShi':'Ve kêu','h.banXia':'Bán hạ sinh','h.wenFeng':'Gió ấm đến','h.xiShuai':'Dế mèn nép vách','h.yingShi':'Ưng săn mồi','h.fuCao':'Cỏ mục hóa đom đóm','h.tuRun':'Đất ẩm nóng','h.daYu':'Mưa lớn đúng kỳ','h.liangFeng':'Gió mát đến','h.baiLu':'Sương trắng xuống','h.hanChan':'Ve lạnh kêu','h.yingNai':'Ưng tế chim','h.tianDi':'Trời đất nghiêm lạnh','h.heNai':'Lúa chín','h.hongYanLai':'Nhạn trời bay đến','h.xuanNiaoGui':'Én bay về nam','h.qunNiao':'Chim tích trữ thức ăn','h.leiShi':'Sấm ngừng','h.zheChongPiHu':'Sâu ngủ đông bịt hang','h.shuiShiHe':'Nước bắt đầu cạn','h.hongYanLaiBin':'Nhạn trời đến làm khách','h.queRu':'Chim sẻ xuống nước hóa sò','h.juYou':'Cúc nở hoa vàng','h.caiNai':'Sài tế thú','h.caoMuHuangLuo':'Cỏ cây vàng rụng','h.zheChongXianFu':'Sâu ngủ đông cúi mình','h.shuiShiBing':'Nước bắt đầu đóng băng','h.diShi':'Đất bắt đầu đóng băng','h.zhiRu':'Chim trĩ xuống nước hóa thuồng luồng','h.hongCang':'Cầu vồng ẩn','h.tianQi':'Khí trời bay lên khí đất giáng xuống','h.biSe':'Khép kín thành đông','h.heDan':'Chim hạc đản không kêu','h.huShi':'Hổ giao phối','h.liTing':'Cỏ lệ đĩnh mọc'
};
for(var k1 in YJ)VI[k1]=YJ[k1];
for(var k2 in SN)VI[k2]=SN[k2];
for(var k3 in H)VI[k3]=H[k3];
/* Bảng dịch Trung→Việt cho nghi kỵ/thần sát: thư viện tra bảng bằng can chi tiếng Trung,
   bật tiếng Việt thì getDayYi/getDayJiShen... trả rỗng — lấy kết quả gốc ở 'chs' rồi dịch. */
var QLANG=(typeof window!=='undefined'&&window.I18N_LANG==='en')?'en':'vi';
var CN2VI={};
(function(){for(var k in VI){if(k.indexOf('yj.')===0||k.indexOf('sn.')===0){var zh=I18n.getMessage(k);if(zh)CN2VI[zh]=VI[k];}}CN2VI['无']='Không';})();
/* ===== BẢN TIẾNG ANH (v1.99): thư viện giữ 'vi' để tính toán, lớp hiển thị dịch sang Anh.
   Nghi kỵ: bảng Anh thu từ gói 'en' của thư viện, đã sửa các câu thô; thần sát: dịch nghĩa riêng
   (gói 'en' của thư viện trả chữ Hán cho 141/152 sao). Logic chấm điểm khóa theo chữ Hán gốc. ===== */
var YJ_EN={"祭祀":"Sacrifice","祈福":"Praying for blessings","求嗣":"Praying for children","开光":"Consecration","塑绘":"Painting statues","齐醮":"Altar rites","斋醮":"Taoist fasting rites","沐浴":"Bathing","酬神":"Thanking the gods","造庙":"Building a temple","祀灶":"Worshipping the Kitchen God","焚香":"Burning incense","谢土":"Thanking the Earth God","出火":"Removing the fire spirit","雕刻":"Carving","嫁娶":"Marriage","订婚":"Engagement","纳采":"Betrothal gifts","问名":"Asking the bride's name","纳婿":"Taking a son-in-law","归宁":"Bride visiting her parents","安床":"Setting the marriage bed","合帐":"Joining the bed curtains","冠笄":"Coming-of-age ceremony","订盟":"Making alliances","进人口":"Adding household members","裁衣":"Dressmaking","挽面":"Facial threading","开容":"First facial shaving","修坟":"Repairing graves","启钻":"Opening the grave","破土":"Breaking ground for burial","安葬":"Burial","立碑":"Erecting tombstones","成服":"Putting on mourning clothes","除服":"Removing mourning clothes","开生坟":"Digging a grave","合寿木":"Making the coffin","入殓":"Placing the body in the coffin","移柩":"Moving the coffin","普渡":"Universal salvation rites","入宅":"Moving into a new home","安香":"Installing the incense altar","安门":"Installing doors","修造":"Renovation","起基":"Laying the foundation","动土":"Breaking ground","上梁":"Raising the roof beam","竖柱":"Erecting pillars","开井开池":"Digging wells and ponds","作陂放水":"Building dikes and releasing water","拆卸":"Demolition","破屋":"Tearing down the house","坏垣":"Demolishing walls","补垣":"Repairing walls","伐木做梁":"Felling timber for beams","作灶":"Building a stove","解除":"Removing misfortune","开柱眼":"Cutting pillar mortises","穿屏扇架":"Fitting door frames","盖屋合脊":"Roofing the house","开厕":"Digging a latrine","造仓":"Building a storehouse","塞穴":"Sealing burrows","平治道涂":"Paving roads","造桥":"Building bridges","作厕":"Building a latrine","筑堤":"Building dikes","开池":"Digging ponds","伐木":"Felling timber","开渠":"Digging canals","掘井":"Digging wells","扫舍":"Sweeping the house","放水":"Draining water","造屋":"Building a house","合脊":"Closing the roof ridge","造畜稠":"Building livestock pens","修门":"Repair door","定磉":"Setting foundation stones","作梁":"Making beams","修饰垣墙":"Plastering walls","架马":"Erecting scaffolding","开市":"Opening a business","挂匾":"Hanging a signboard","纳财":"Receiving wealth","求财":"Seeking wealth","开仓":"Opening the storehouse","买车":"Buying a vehicle","置产":"Buying property","雇佣":"Hiring staff","出货财":"Shipping goods","安机械":"Installing machinery","造车器":"Building vehicles","经络":"Setting up looms","酝酿":"Brewing wine","作染":"Dyeing cloth","鼓铸":"Casting metal","造船":"Build boat","割蜜":"Harvesting honey","栽种":"Planting","取渔":"Fishing","结网":"Weaving nets","牧养":"Raising livestock","安碓磑":"Installing a millstone","习艺":"Learning a craft","入学":"Starting school","理发":"Haircut","探病":"Visiting the sick","见贵":"Meeting dignitaries","乘船":"Taking a boat","渡水":"Crossing water","针灸":"Acupuncture","出行":"Travel","移徙":"Relocating","分居":"Splitting the household","剃头":"Shaving the head","整手足甲":"Trimming nails","纳畜":"Acquiring livestock","捕捉":"Catching animals","畋猎":"Hunting","教牛马":"Training horses and oxen","会亲友":"Meeting family and friends","赴任":"Taking up a post","求医":"Seeking medical care","治病":"Treating illness","词讼":"Lawsuits","起基动土":"Laying foundations and breaking ground","破屋坏垣":"Demolishing house and walls","盖屋":"Roofing","造仓库":"Building storehouses","立券交易":"Signing contracts and trading","交易":"Trading","立券":"Signing contracts","安机":"Installing machinery","会友":"Meeting friends","求医疗病":"Seeking medical treatment","诸事不宜":"All activities unfavorable","馀事勿取":"Avoid all other activities","行丧":"Funeral procession","断蚁":"Blocking ant holes","归岫":"Returning to the nest"};
var SN_EN={"Thanh Long":"Azure Dragon","Bạch Hổ":"White Tiger","Chu Tước":"Vermilion Bird","Huyền Vũ":"Black Tortoise","Minh Đường":"Bright Hall","Thiên Hình":"Heavenly Punishment","Thiên Đức":"Heavenly Virtue","Kim Quỹ":"Gold Chest","Ngọc Đường":"Jade Hall","Tư Mệnh":"Director of Fate","Thiên Lao":"Heavenly Prison","Câu Trần":"Gou Chen","Thiên Ân":"Heavenly Grace","Mẫu Thương":"Mother Storehouse","Thời Dương":"Seasonal Yang","Sinh Khí":"Vitality","Ích Hậu":"Benefiting Descendants","Tai Sát":"Calamity Sha","Thiên Hỏa":"Heavenly Fire","Tứ Kỵ":"Four Taboos","Bát Long":"Eight Dragons","Phục Nhật":"Hidden Day","Tục Thế":"Continuing Lineage","Nguyệt Sát":"Monthly Sha","Nguyệt Hư":"Monthly Void","Huyết Chi":"Blood Branch","Thiên Tặc":"Heavenly Thief","Ngũ Hư":"Five Voids","Thổ Phù":"Earth Talisman","Quy Kỵ":"Return Taboo","Huyết Kỵ":"Blood Taboo","Nguyệt Đức":"Monthly Virtue","Nguyệt Ân":"Monthly Grace","Tứ Tướng":"Four Phases","Vương Nhật":"Royal Day","Thiên Thương":"Heavenly Storehouse","Bất Tướng":"No General","Ngũ Hợp":"Five Harmonies","Minh Phệ Đối":"Bright Bite Confrontation","Nguyệt Kiến":"Monthly Establishment","Tiểu Thời":"Minor Season","Thổ Phủ":"Earth Palace","Vãng Vong":"Wandering Void","Yếu An":"Essential Peace","Tử Thần":"Death Spirit","Thiên Mã":"Heavenly Horse","Cửu Hổ":"Nine Tigers","Thất Điểu":"Seven Birds","Lục Xà":"Six Snakes","Quan Nhật":"Official Day","Cát Kỳ":"Lucky Period","Ngọc Vũ":"Jade Canopy","Đại Thời":"Major Season","Đại Bại":"Great Defeat","Hàm Trì":"Salt Pool","Thủ Nhật":"Guard Day","Thiên Vu":"Heavenly Shaman","Phúc Đức":"Fortune Virtue","Lục Nghi":"Six Rites","Kim Đường":"Gold Hall","Yếm Đối":"Aversion Confrontation","Chiêu Dao":"Beckoning Shake","Cửu Không":"Nine Voids","Cửu Khảm":"Nine Pits","Cửu Tiêu":"Nine Heavens","Tướng Nhật":"General Day","Bảo Quang":"Precious Light","Thiên Cương":"Heavenly Gang","Nguyệt Hình":"Monthly Punishment","Nguyệt Hại":"Monthly Harm","Du Họa":"Wandering Calamity","Trùng Nhật":"Repeated Day","Thời Đức":"Seasonal Virtue","Dân Nhật":"People Day","Tam Hợp":"Three Harmonies","Lâm Nhật":"Approaching Day","Thời Âm":"Seasonal Yin","Minh Phệ":"Bright Bite","Tử Khí":"Death Qi","Địa Nang":"Earth Pouch","Nguyệt Đức Hợp":"Monthly Virtue Union","Kính An":"Respectful Peace","Phổ Hộ":"Universal Protection","Giải Thần":"Deliverance Spirit","Tiểu Hao":"Minor Loss","Thiên Đức Hợp":"Heavenly Virtue Union","Nguyệt Không":"Monthly Emptiness","Dịch Mã":"Post Horse","Thiên Hậu":"Heavenly Empress","Trừ Thần":"Removal Spirit","Nguyệt Phá":"Monthly Break","Đại Hao":"Major Loss","Ngũ Ly":"Five Separations","Âm Đức":"Hidden Virtue","Phúc Sinh":"Fortune Birth","Thiên Lại":"Heavenly Leper","Trí Tử":"Causes Death","Nguyên Vũ":"Primal Warrior","Dương Đức":"Yang Virtue","Thiên Hỷ":"Heavenly Joy","Thiên Y":"Heavenly Healer","Nguyệt Yếm":"Monthly Aversion","Địa Hỏa":"Earthly Fire","Tứ Kích":"Four Strikes","Đại Sát":"Great Sha","Đại Hội":"Great Assembly","Thiên Nguyện":"Heavenly Vow","Lục Hợp":"Six Harmonies","Ngũ Phú":"Five Wealths","Thánh Tâm":"Sacred Heart","Hà Khôi":"River Chief","Kiếp Sát":"Robbery Sha","Tứ Cùng":"Four Extremes","Xúc Thủy Long":"Water-touching Dragon","Bát Phong":"Eight Winds","Thiên Xá":"Heavenly Pardon","Ngũ Mộ":"Five Tombs","Bát Chuyên":"Eight Specials","Âm Thác":"Yin Error","Tứ Hao":"Four Losses","Dương Thác":"Yang Error","Tứ Phế":"Four Wastes","Tam Âm":"Three Yins","Tiểu Hội":"Minor Assembly","Âm Đạo Xung Dương":"Yin Path Clashes Yang","Đơn Âm":"Solitary Yin","Cô Thần":"Solitary Spirit","Âm Vị":"Yin Position","Hành Ngận":"Action Hindrance","Liễu Lệ":"Willow Tears","Tuyệt Âm":"Extinct Yin","Thuần Dương":"Pure Yang","Tuế Bạc":"Year Thinness","Âm Dương Giao Phá":"Yin-Yang Mutual Break","Âm Dương Câu Thác":"Yin-Yang Entanglement","Âm Dương Kích Xung":"Yin-Yang Strike Clash","Trục Trận":"Chasing Formation","Dương Thác Âm Xung":"Yang Error Yin Clash","Thất Phù":"Seven Talismans","Thiên Cẩu":"Heavenly Dog","Thành Nhật":"Completion Day","Thiên Phù":"Heavenly Talisman","Cô Dương":"Solitary Yang","Tuyệt Dương":"Extinct Yang","Thuần Âm":"Pure Yin","Âm Thần":"Yin Spirit","Giải Trừ":"Deliverance","Dương Phá Âm Xung":"Yang Break Yin Clash","Tam Tang":"Three Mournings","Quỷ Khốc":"Ghost Wailing","Đại Thoái":"Great Retreat","Tứ Ly":"Four Separations"};
var CN2EN={};
(function(){for(var zh in YJ_EN)CN2EN[zh]=YJ_EN[zh];for(var k in VI){if(k.indexOf('sn.')===0){var z=I18n.getMessage(k);if(z&&SN_EN[VI[k]])CN2EN[z]=SN_EN[VI[k]];}}CN2EN['无']='None';})();
function zhCall(fn){I18n.setLanguage('chs');try{return fn();}finally{I18n.setLanguage('vi');}}
function trList(list){var M=QLANG==='en'?CN2EN:CN2VI;var out=[];for(var i=0;i<list.length;i++)out.push(M[list[i]]||list[i]);return out;}
function dayYi(lu){return trList(zhCall(function(){return lu.getDayYi();}));}
function dayJi(lu){return trList(zhCall(function(){return lu.getDayJi();}));}
function dayJiShen(lu){return trList(zhCall(function(){return lu.getDayJiShen();}));}
function dayXiongSha(lu){return trList(zhCall(function(){return lu.getDayXiongSha();}));}
function timeYi(t){return trList(zhCall(function(){return t.getYi();}));}
function timeJi(t){return trList(zhCall(function(){return t.getJi();}));}
function zhCollect(lu){ /* một lần chuyển ngôn ngữ lấy hết nghi kỵ ngày + giờ; raw = chữ Hán gốc để khóa logic */
  return zhCall(function(){
    var ryi=lu.getDayYi(),rji=lu.getDayJi();
    var out={yi:trList(ryi),ji:trList(rji),jiShen:trList(lu.getDayJiShen()),xiongSha:trList(lu.getDayXiongSha()),times:[],raw:{yi:ryi,ji:rji,times:[]}};
    var ts=lu.getTimes();
    for(var i=0;i<ts.length;i++){var ty=ts[i].getYi(),tj=ts[i].getJi();out.times.push({yi:trList(ty),ji:trList(tj)});out.raw.times.push({yi:ty,ji:tj});}
    return out;
  });
}

/* ===== NẠP ÂM NGŨ HÀNH (60 hoa giáp) ===== */
var NAYIN=[['Hải Trung Kim','Kim'],['Lô Trung Hỏa','Hỏa'],['Đại Lâm Mộc','Mộc'],['Lộ Bàng Thổ','Thổ'],['Kiếm Phong Kim','Kim'],['Sơn Đầu Hỏa','Hỏa'],['Giản Hạ Thủy','Thủy'],['Thành Đầu Thổ','Thổ'],['Bạch Lạp Kim','Kim'],['Dương Liễu Mộc','Mộc'],['Tuyền Trung Thủy','Thủy'],['Ốc Thượng Thổ','Thổ'],['Tích Lịch Hỏa','Hỏa'],['Tùng Bách Mộc','Mộc'],['Trường Lưu Thủy','Thủy'],['Sa Trung Kim','Kim'],['Sơn Hạ Hỏa','Hỏa'],['Bình Địa Mộc','Mộc'],['Bích Thượng Thổ','Thổ'],['Kim Bạch Kim','Kim'],['Phúc Đăng Hỏa','Hỏa'],['Thiên Hà Thủy','Thủy'],['Đại Dịch Thổ','Thổ'],['Thoa Xuyến Kim','Kim'],['Tang Đố Mộc','Mộc'],['Đại Khê Thủy','Thủy'],['Sa Trung Thổ','Thổ'],['Thiên Thượng Hỏa','Hỏa'],['Thạch Lựu Mộc','Mộc'],['Đại Hải Thủy','Thủy']];
function nayinOf(ganIdx,zhiIdx){var n=((ganIdx*6-zhiIdx*5)%60+60)%60;var p=NAYIN[Math.floor(n/2)];return{name:p[0],el:p[1]};}
function bachKy(full){return full.split(',')[0].replace(' không ',' kỵ ');}
/* ===== LỚP HIỂN THỊ TIẾNG ANH ===== */
var EL_EN={'Kim':'Metal','Mộc':'Wood','Thủy':'Water','Hỏa':'Fire','Thổ':'Earth'};
var GAN_EN=['Jia','Yi','Bing','Ding','Wu','Ji','Geng','Xin','Ren','Gui'];
var ZHI_EN=['Zi','Chou','Yin','Mao','Chen','Si','Wu','Wei','Shen','You','Xu','Hai'];
var SX_EN=['Rat','Ox','Tiger','Rabbit','Dragon','Snake','Horse','Goat','Monkey','Rooster','Dog','Pig'];
var TRUC_EN={'Kiến':'Build','Trừ':'Remove','Mãn':'Full','Bình':'Balance','Định':'Stable','Chấp':'Hold','Phá':'Break','Nguy':'Danger','Thành':'Success','Thu':'Receive','Khai':'Open','Bế':'Close'};
var TIANSHEN_EN={'Thanh Long':'Azure Dragon','Minh Đường':'Bright Hall','Thiên Hình':'Heavenly Punishment','Chu Tước':'Vermilion Bird','Kim Quỹ':'Gold Chest','Bảo Quang':'Precious Light','Bạch Hổ':'White Tiger','Ngọc Đường':'Jade Hall','Thiên Lao':'Heavenly Prison','Huyền Vũ':'Black Tortoise','Tư Mệnh':'Director of Fate','Câu Trần':'Gou Chen','Thiên Đức':'Heavenly Virtue'};
var XIU_EN={'Giác':'Horn','Cang':'Neck','Đê':'Base','Phòng':'Room','Tâm':'Heart','Vĩ':'Tail','Cơ':'Sieve','Đẩu':'Dipper','Ngưu':'Ox','Nữ':'Girl','Hư':'Emptiness','Nguy':'Roof','Thất':'Encampment','Bích':'Wall','Khuê':'Legs','Lâu':'Bond','Vị':'Stomach','Mão':'Hair','Tất':'Net','Chủy':'Beak','Sâm':'Three Stars','Tỉnh':'Well','Quỷ':'Ghost','Liễu':'Willow','Tinh':'Star','Trương':'Extended Net','Dực':'Wings','Chẩn':'Chariot'};
var DIR_EN={'Đông':'East','Nam':'South','Tây':'West','Bắc':'North','Đông Bắc':'Northeast','Đông Nam':'Southeast','Tây Bắc':'Northwest','Tây Nam':'Southwest'};
var GUA_EN={'Khảm':'Kan','Khôn':'Kun','Chấn':'Zhen','Tốn':'Xun','Càn':'Qian','Đoài':'Dui','Cấn':'Gen','Ly':'Li'};
var NHOM_EN={'Đông tứ mệnh':'East group','Tây tứ mệnh':'West group'};
var NAYIN_EN=['Sea Metal','Furnace Fire','Great Forest Wood','Roadside Earth','Sword Metal','Mountaintop Fire','Stream Water','City Wall Earth','White Wax Metal','Willow Wood','Spring Water','Rooftop Earth','Thunderbolt Fire','Pine and Cypress Wood','Long River Water','Sand Metal','Mountain Foot Fire','Plain Wood','Wall Earth','Gold Foil Metal','Lamp Fire','Heavenly River Water','Great Post Earth','Hairpin Metal','Mulberry Wood','Great Stream Water','Sand Earth','Heavenly Fire','Pomegranate Wood','Ocean Water'];
function nayinENOf(ganIdx,zhiIdx){var n=((ganIdx*6-zhiIdx*5)%60+60)%60;return NAYIN_EN[Math.floor(n/2)];}
var PENGZU_GAN_EN=['Jia: avoid opening storehouses — wealth will scatter','Yi: avoid planting — crops will not grow','Bing: avoid repairing the stove — the hearth will be unsettled','Ding: avoid shaving the head — sores will form','Wu: avoid accepting land — the owner will not thrive','Ji: avoid breaking contracts — both sides lose','Geng: avoid weaving — the loom stands empty','Xin: avoid making sauces — the maker will not taste them','Ren: avoid channeling water — hard to guard','Gui: avoid lawsuits — weak case, strong opponent'];
var PENGZU_ZHI_EN=['Zi: avoid fortune-telling — invites trouble','Chou: avoid wearing a hat — will not return home','Yin: avoid sacrifices — spirits will not receive them','Mao: avoid digging wells — water will not be sweet','Chen: avoid weeping — repeated mourning follows','Si: avoid long journeys — wealth goes into hiding','Wu: avoid roofing — the household will change','Wei: avoid taking medicine — poison enters the body','Shen: avoid setting the bed — spirits enter the room','You: avoid receiving guests — drunken disorder','Xu: avoid eating dog meat — strange things come','Hai: avoid marriage — unfavorable to the groom'];
function bachKyEN(full){return full.split(' — ')[0];}
function gzEN(ganIdx,zhiIdx){return GAN_EN[ganIdx]+' '+ZHI_EN[zhiIdx];}
function elEN(el){return EL_EN[el]||el;}
function dirEN(s){return DIR_EN[s]||s;}
function posDirEN(s){return dirEN(posDir(s));}
var QSTR={
vi:{today:'Hôm nay',nextDay:'Ngày hôm sau →',pick:'📅 Chọn ngày',todayPrefix:'Hôm nay · ',none:'Không',night:' đêm',clashPrefix:'Xung tuổi ',supportEl:'Ngũ hành nâng đỡ: ',cardYi:'✅ Việc nên làm',cardJi:'⛔ Việc nên tránh',cardCat:'✨ Sao tốt',cardHung:'⚠️ Sao xấu',cardDir:'🧭 Hướng xuất hành',cardXung:'⚠️ Xung sát',cardHours:'🕐 Tốt xấu theo giờ',note:'Quẻ tính theo lịch vạn niên Trung Hoa (thư viện 6tail) đối chiếu bản mệnh của bạn — để tham khảo vui khi chơi, không thay quyết định thật ngoài đời.'},
en:{today:'Today',nextDay:'Next day →',pick:'📅 Pick a date',todayPrefix:'Today · ',none:'None',night:' (night)',clashPrefix:'Clashes with ',supportEl:'Supportive element: ',cardYi:'✅ Things to do',cardJi:'⛔ Things to avoid',cardCat:'✨ Lucky stars',cardHung:'⚠️ Unlucky stars',cardDir:'🧭 Auspicious directions',cardXung:'⚠️ Clash & taboos',cardHours:'🕐 Fortune by hour',note:'Fortune calculated from the Chinese almanac (6tail library) matched against your birth chart — for fun while playing, not a substitute for real-life decisions.'}
};
function qs(k){return QSTR[QLANG][k];}
function queNavLabels(){
  var t=document.getElementById('que-btn-today'),n=document.getElementById('que-btn-next'),p=document.getElementById('que-pick-label');
  if(t)t.textContent=qs('today');
  if(n)n.textContent=qs('nextDay');
  if(p)p.textContent=qs('pick');
  var c=document.getElementById('que-close');
  if(c)c.setAttribute('aria-label',QLANG==='en'?'Close':'Đóng');
}

I18n.setMessages('vi',VI);
I18n.setLanguage('vi');

/* Bành Tổ bách kỵ (bản Việt, thư viện trả chữ Hán nên tự tra) */
var PENGZU_GAN=['Giáp không mở kho, của cải hao tán','Ất không trồng trọt, cây cối không mọc','Bính không sửa bếp, bếp lò bất an','Đinh không cạo đầu, đầu sinh mụn nhọt','Mậu không nhận ruộng, chủ ruộng không lành','Kỷ không phá khế ước, hai bên cùng mất','Canh không dệt vải, khung cửi trống không','Tân không làm tương, chủ nhân không nếm','Nhâm không khơi nước, khó phòng khó giữ','Quý không kiện tụng, lý yếu địch mạnh'];
var PENGZU_ZHI=['Tý không hỏi bói, tự rước họa','Sửu không đội mũ, chủ không về quê','Dần không tế tự, thần quỷ không hưởng','Mão không đào giếng, nước suối không thơm','Thìn không khóc lóc, ắt có trùng tang','Tỵ không đi xa, của cải ẩn náu','Ngọ không lợp nhà, chủ nhà đổi thay','Mùi không uống thuốc, độc khí vào ruột','Thân không an sàng, quỷ quái vào phòng','Dậu không tiếp khách, say rượu điên cuồng','Tuất không ăn chó, quái lạ lên giường','Hợi không cưới gả, bất lợi cho chú rể'];

/* ===== NGŨ HÀNH ===== */
var GAN_EL=['Mộc','Mộc','Hỏa','Hỏa','Thổ','Thổ','Kim','Kim','Thủy','Thủy'];
var ZHI_EL=['Thủy','Thổ','Mộc','Mộc','Thổ','Hỏa','Hỏa','Thổ','Kim','Kim','Thổ','Thủy'];
var GAN_N=['Giáp','Ất','Bính','Đinh','Mậu','Kỷ','Canh','Tân','Nhâm','Quý'];
var ZHI_N=['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
var SX_N=['Chuột','Trâu','Hổ','Mèo','Rồng','Rắn','Ngựa','Dê','Khỉ','Gà','Chó','Lợn'];
var SINH={'Kim':'Thủy','Thủy':'Mộc','Mộc':'Hỏa','Hỏa':'Thổ','Thổ':'Kim'};
var KHAC={'Kim':'Mộc','Mộc':'Thổ','Thổ':'Thủy','Thủy':'Hỏa','Hỏa':'Kim'};
var EL_ICON={'Kim':'⚔️','Mộc':'🌿','Thủy':'💧','Hỏa':'🔥','Thổ':'🏔️'};
var EL_COLOR={'Kim':'#ffd700','Mộc':'#4caf50','Thủy':'#2196f3','Hỏa':'#ff5722','Thổ':'#b07d4f'};
function elRel(a,b){ /* quan hệ của a với b: a sinh b / a khắc b / b sinh a / b khắc a / đồng */
  if(a===b)return 'dong';
  if(SINH[a]===b)return 'sinh';
  if(KHAC[a]===b)return 'khac';
  if(SINH[b]===a)return 'duocSinh';
  return 'biKhac';
}
/* Xung: chi đối nhau cách 6; Lục hợp; Tam hợp */
function zhiRel(a,b){
  if(((a-b)%12+12)%12===6)return 'xung';
  var LUC=[[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
  for(var i=0;i<6;i++){if((LUC[i][0]===a&&LUC[i][1]===b)||(LUC[i][1]===a&&LUC[i][0]===b))return 'luchop';}
  var TAM=[[8,0,4],[2,6,10],[5,9,1],[11,3,7]];
  for(var j=0;j<4;j++){if(TAM[j].indexOf(a)>=0&&TAM[j].indexOf(b)>=0&&a!==b)return 'tamhop';}
  return '';
}

/* ===== CUNG MỆNH (Bát trạch) ===== */
var GUA={
1:{name:'Khảm',el:'Thủy',nhom:'Đông tứ mệnh',cat:[['Sinh Khí','Đông Nam'],['Thiên Y','Đông'],['Diên Niên','Nam'],['Phục Vị','Bắc']],hung:[['Tuyệt Mệnh','Tây Nam'],['Ngũ Quỷ','Đông Bắc'],['Lục Sát','Tây Bắc'],['Họa Hại','Tây']]},
2:{name:'Khôn',el:'Thổ',nhom:'Tây tứ mệnh',cat:[['Sinh Khí','Đông Bắc'],['Thiên Y','Tây'],['Diên Niên','Tây Bắc'],['Phục Vị','Tây Nam']],hung:[['Tuyệt Mệnh','Bắc'],['Ngũ Quỷ','Đông Nam'],['Lục Sát','Nam'],['Họa Hại','Đông']]},
3:{name:'Chấn',el:'Mộc',nhom:'Đông tứ mệnh',cat:[['Sinh Khí','Nam'],['Thiên Y','Bắc'],['Diên Niên','Đông Nam'],['Phục Vị','Đông']],hung:[['Tuyệt Mệnh','Tây'],['Ngũ Quỷ','Tây Bắc'],['Lục Sát','Đông Bắc'],['Họa Hại','Tây Nam']]},
4:{name:'Tốn',el:'Mộc',nhom:'Đông tứ mệnh',cat:[['Sinh Khí','Bắc'],['Thiên Y','Nam'],['Diên Niên','Đông'],['Phục Vị','Đông Nam']],hung:[['Tuyệt Mệnh','Đông Bắc'],['Ngũ Quỷ','Tây Nam'],['Lục Sát','Tây'],['Họa Hại','Tây Bắc']]},
6:{name:'Càn',el:'Kim',nhom:'Tây tứ mệnh',cat:[['Sinh Khí','Tây'],['Thiên Y','Đông Bắc'],['Diên Niên','Tây Nam'],['Phục Vị','Tây Bắc']],hung:[['Tuyệt Mệnh','Nam'],['Ngũ Quỷ','Bắc'],['Lục Sát','Đông'],['Họa Hại','Đông Nam']]},
7:{name:'Đoài',el:'Kim',nhom:'Tây tứ mệnh',cat:[['Sinh Khí','Tây Bắc'],['Thiên Y','Tây Nam'],['Diên Niên','Đông Bắc'],['Phục Vị','Tây']],hung:[['Tuyệt Mệnh','Đông'],['Ngũ Quỷ','Nam'],['Lục Sát','Bắc'],['Họa Hại','Đông Nam']]},
8:{name:'Cấn',el:'Thổ',nhom:'Tây tứ mệnh',cat:[['Sinh Khí','Tây Nam'],['Thiên Y','Tây Bắc'],['Diên Niên','Tây'],['Phục Vị','Đông Bắc']],hung:[['Tuyệt Mệnh','Đông Nam'],['Ngũ Quỷ','Đông'],['Lục Sát','Bắc'],['Họa Hại','Nam']]},
9:{name:'Ly',el:'Hỏa',nhom:'Đông tứ mệnh',cat:[['Sinh Khí','Đông'],['Thiên Y','Đông Nam'],['Diên Niên','Bắc'],['Phục Vị','Nam']],hung:[['Tuyệt Mệnh','Tây Bắc'],['Ngũ Quỷ','Tây'],['Lục Sát','Tây Nam'],['Họa Hại','Đông Bắc']]}
};
function cungMenh(lunarYear,gender){ /* gender: 'nam' | 'nu' */
  var s=0,y=lunarYear;
  while(y>0){s+=y%10;y=Math.floor(y/10);}
  while(s>9){var t=0;while(s>0){t+=s%10;s=Math.floor(s/10);}s=t;}
  var g;
  if(gender==='nam'){g=(11-s)%9;if(g===0)g=9;if(g===5)g=2;}
  else{g=(4+s)%9;if(g===0)g=9;if(g===5)g=8;}
  return g;
}

/* ===== THÔNG TIN SINH ===== */
function queProfile(){
  if(typeof GS==='undefined'||!GS.birth)return null;
  var b=GS.birth;
  if(!b.dob||!b.gender)return null;
  return b;
}
function solarToLunar(y,m,d){return Solar.fromYmd(y,m,d).getLunar();}
function gz(gan,zhi){return gan+' '+zhi;}
var GUA_DIR={'Càn':'Tây Bắc','Khôn':'Tây Nam','Chấn':'Đông','Tốn':'Đông Nam','Khảm':'Bắc','Ly':'Nam','Cấn':'Đông Bắc','Đoài':'Tây'};
function posDir(s){return GUA_DIR[s]||s;}
function queBirthInfo(b){
  var p=b.dob.split('-');var y=+p[0],m=+p[1],d=+p[2];
  var lu=solarToLunar(y,m,d);
  var ec=lu.getEightChar();
  var dayGanIdx=GAN_N.indexOf(ec.getDayGan());
  var yearZhiIdx=ZHI_N.indexOf(ec.getYearZhi());
  var gua=cungMenh(lu.getYear(),b.gender);
  return{
    name:b.name||'',gender:b.gender,dob:b.dob,
    lunarYear:lu.getYear(),lunarYearGZ:gz(ec.getYearGan(),ec.getYearZhi()),yearNayin:nayinOf(GAN_N.indexOf(ec.getYearGan()),yearZhiIdx),
    yearZhiIdx:yearZhiIdx,sx:SX_N[yearZhiIdx],
    dayGan:ec.getDayGan(),dayGanIdx:dayGanIdx,nhatChuEl:GAN_EL[dayGanIdx],
    pillars:gz(ec.getYearGan(),ec.getYearZhi())+' · '+gz(ec.getMonthGan(),ec.getMonthZhi())+' · '+gz(ec.getDayGan(),ec.getDayZhi()),
    gua:gua,guaInfo:GUA[gua]
  };
}

/* ===== CHẤM ĐIỂM NGÀY ===== */
var TRUC_TOT={'Mãn':1,'Thành':1,'Khai':1,'Định':1};
var TRUC_XAU={'Phá':1,'Nguy':1,'Bế':1};
function queScore(bi,lu){
  var EN=QLANG==='en';
  var score=0,reasons=[];
  var dGanIdx=GAN_N.indexOf(lu.getDayGan());
  var dZhiIdx=ZHI_N.indexOf(lu.getDayZhi());
  var dEl=GAN_EL[dGanIdx];
  var dElD=EN?elEN(dEl):dEl, dmD=EN?elEN(bi.nhatChuEl):bi.nhatChuEl;
  var zhiD=EN?ZHI_EN[dZhiIdx]:ZHI_N[dZhiIdx], sxD=EN?SX_EN[bi.yearZhiIdx]:bi.sx;
  var rel=elRel(dEl,bi.nhatChuEl);
  if(rel==='sinh'){score+=2;reasons.push(EN?('The day\'s '+dElD+' element nourishes your Day Master '+dmD+' — the day supports your destiny.'):('Hành '+dEl+' của ngày sinh cho nhật chủ '+bi.nhatChuEl+' của bạn — ngày nâng đỡ bản mệnh.'));}
  else if(rel==='khac'){score-=2;reasons.push(EN?('The day\'s '+dElD+' element overcomes your Day Master '+dmD+' — the day presses against your destiny.'):('Hành '+dEl+' của ngày khắc nhật chủ '+bi.nhatChuEl+' của bạn — ngày đè nén bản mệnh.'));}
  else if(rel==='duocSinh'){score-=1;reasons.push(EN?('Your Day Master '+dmD+' nourishes the day\'s '+dElD+' element — energy drains outward, conserve strength.'):('Nhật chủ '+bi.nhatChuEl+' sinh cho hành '+dEl+' của ngày — hao khí, nên giữ sức.'));}
  else if(rel==='biKhac'){score+=1;reasons.push(EN?('Your Day Master '+dmD+' overcomes the day\'s '+dElD+' element — you hold the initiative.'):('Nhật chủ '+bi.nhatChuEl+' khắc được hành '+dEl+' của ngày — bạn nắm thế chủ động.'));}
  else{score+=1;reasons.push(EN?('The day shares your Day Master element '+dElD+' — like attracts like.'):('Ngày cùng hành '+dEl+' với nhật chủ — đồng khí tương cầu.'));}
  var zr=zhiRel(dZhiIdx,bi.yearZhiIdx);
  if(zr==='xung'){score-=2;reasons.push(EN?('The day branch '+zhiD+' clashes with your '+sxD+' sign — avoid major undertakings, travel with care.'):('Chi ngày '+ZHI_N[dZhiIdx]+' xung tuổi '+bi.sx+' của bạn — tránh việc lớn, đi xa cẩn thận.'));}
  else if(zr==='luchop'){score+=1;reasons.push(EN?('The day branch '+zhiD+' forms a Six Harmony with your '+sxD+' sign — help from others comes easily.'):('Chi ngày '+ZHI_N[dZhiIdx]+' lục hợp với tuổi '+bi.sx+' — dễ gặp người giúp đỡ.'));}
  else if(zr==='tamhop'){score+=1;reasons.push(EN?('The day branch '+zhiD+' forms a Three Harmony with your '+sxD+' sign — good for partnerships and connections.'):('Chi ngày '+ZHI_N[dZhiIdx]+' tam hợp với tuổi '+bi.sx+' — thuận lợi kết giao, hợp tác.'));}
  var truc=lu.getZhiXing();
  var trucD=EN?(TRUC_EN[truc]||truc):truc;
  if(TRUC_TOT[truc]){score+=1;reasons.push(EN?('The '+trucD+' day officer is favorable — new beginnings tend to succeed.'):('Trực '+truc+' là trực tốt — việc khởi đầu dễ thành.'));}
  else if(TRUC_XAU[truc]){score-=1;reasons.push(EN?('The '+trucD+' day officer is unfavorable — postpone important matters.'):('Trực '+truc+' là trực xấu — nên hoãn việc quan trọng.'));}
  var tsType=lu.getDayTianShenType();
  var tsD=EN?(TIANSHEN_EN[lu.getDayTianShen()]||lu.getDayTianShen()):lu.getDayTianShen();
  if(tsType==='Hoàng đạo'){score+=1;reasons.push(EN?('Auspicious day ('+tsD+') — a lucky spirit presides over the day.'):('Ngày Hoàng đạo ('+lu.getDayTianShen()+') — cát thần trực ngày.'));}
  else{score-=1;reasons.push(EN?('Inauspicious day ('+tsD+') — an unlucky spirit presides; slow everything down a beat.'):('Ngày Hắc đạo ('+lu.getDayTianShen()+') — hung thần trực ngày, làm việc gì cũng nên chậm lại một nhịp.'));}
  var rawYi=zhCall(function(){return lu.getDayYi();});
  var goodZh=['出行','求财','交易','开市','祈福','入宅','嫁娶'];
  for(var i=0;i<goodZh.length;i++){if(rawYi.indexOf(goodZh[i])>=0){score+=1;var gname=EN?(CN2EN[goodZh[i]]||goodZh[i]):(CN2VI[goodZh[i]]||goodZh[i]);reasons.push(EN?('The almanac favors "'+gname+'" today — good for going out and seeking wealth.'):('Hoàng lịch nghi "'+gname+'" — hợp việc ra ngoài, cầu tài.'));break;}}
  var verdict,cls;
  if(score>=4){verdict=EN?'GREAT FORTUNE':'ĐẠI CÁT';cls='cat';}
  else if(score>=2){verdict=EN?'FORTUNE':'CÁT';cls='cat';}
  else if(score<=-3){verdict=EN?'GREAT MISFORTUNE':'ĐẠI HUNG';cls='hung';}
  else if(score<=-1){verdict=EN?'MISFORTUNE':'HUNG';cls='hung';}
  else{verdict=EN?'NEUTRAL':'BÌNH';cls='binh';}
  var dungThan=null;
  for(var e in SINH){if(SINH[e]===bi.nhatChuEl)dungThan=e;}
  return{score:score,verdict:verdict,cls:cls,reasons:reasons,dayEl:dEl,dGanIdx:dGanIdx,dZhiIdx:dZhiIdx,dungThan:dungThan};
}

/* ===== GIAO DIỆN ===== */
var _queDate=null; /* Date đang xem */
function queToday(){var n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate());}
function queFmt(d){return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear();}
function queOpen(){
  var b=queProfile();
  if(!b){queShowPrompt();return;}
  _queDate=queToday();
  showScreen('screen-que');
  queRender();
}
function queShowPrompt(){
  var m=document.getElementById('que-prompt');if(m)m.classList.add('show');
}
function quePromptYes(){
  var m=document.getElementById('que-prompt');if(m)m.classList.remove('show');
  showScreen('screen-profile');
  setTimeout(function(){
    var el=document.getElementById('birth-dob');
    if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.focus();}
  },120);
}
function quePromptNo(){
  var m=document.getElementById('que-prompt');if(m)m.classList.remove('show');
}
function queNav(delta){
  if(!_queDate)_queDate=queToday();
  _queDate=new Date(_queDate.getFullYear(),_queDate.getMonth(),_queDate.getDate()+delta);
  queRender();
}
function quePickDate(v){
  if(!v)return;
  var p=v.split('-');_queDate=new Date(+p[0],+p[1]-1,+p[2]);
  queRender();
}
function queGoToday(){_queDate=queToday();queRender();}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function hourRating(t,yi,ji,bi,rawJi){
  var sc=0;
  var hoang=t.getTianShenType()==='Hoàng đạo';
  sc+=hoang?1:-1;
  var diff=yi.length-ji.length;
  if(diff>=3)sc+=1;else if(diff<0)sc-=1;
  if(rawJi?rawJi.indexOf('诸事不宜')>=0:ji.indexOf('Mọi việc đều kỵ')>=0)sc-=2;
  if(yi.length===0)sc-=1;
  var zhiIdx=ZHI_N.indexOf(t.getZhi());
  if(((zhiIdx-bi.yearZhiIdx)%12+12)%12===6)sc-=1;
  var cls=sc>=2?'tot':(sc<=-2?'xau':'binh');
  var label=QLANG==='en'?(cls==='tot'?'Good':(cls==='xau'?'Bad':'Neutral')):(cls==='tot'?'Tốt':(cls==='xau'?'Xấu':'Bình thường'));
  return{hoang:hoang,label:label,cls:cls};
}
function queRender(){
  var b=queProfile();if(!b)return;
  var EN=QLANG==='en';
  var bi=queBirthInfo(b);
  var d=_queDate||queToday();
  var lu=solarToLunar(d.getFullYear(),d.getMonth()+1,d.getDate());
  var WEEK=EN?['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']:['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
  var sc=queScore(bi,lu);
  var isToday=d.getTime()===queToday().getTime();
  queNavLabels();
  var title=document.getElementById('que-title');
  if(title)title.textContent=EN?(bi.name?bi.name+"'s Daily Fortune":'Your Daily Fortune'):('Quẻ của '+(bi.name||'bạn'));
  var sub=document.getElementById('que-subtitle');
  if(sub)sub.textContent=EN?('Palace '+(GUA_EN[bi.guaInfo.name]||bi.guaInfo.name)+' ('+elEN(bi.guaInfo.el)+') · '+gzEN(GAN_N.indexOf(bi.lunarYearGZ.split(' ')[0]),bi.yearZhiIdx)+' · '+(NHOM_EN[bi.guaInfo.nhom]||bi.guaInfo.nhom)+' · '+nayinENOf(GAN_N.indexOf(bi.lunarYearGZ.split(' ')[0]),bi.yearZhiIdx)+' · Day Master '+GAN_EN[bi.dayGanIdx]+' '+elEN(bi.nhatChuEl)):('Cung '+bi.guaInfo.name+' ('+bi.guaInfo.el+') · '+bi.lunarYearGZ+' · '+bi.guaInfo.nhom+' · '+bi.yearNayin.name+' · Nhật chủ '+bi.dayGan+' '+bi.nhatChuEl);
  var zc=zhCollect(lu);
  var noneTxt=qs('none');
  var yi=zc.yi.filter(function(x){return x&&x!==noneTxt;});
  var ji=zc.ji.filter(function(x){return x&&x!==noneTxt;});
  var catThan=zc.jiShen.filter(function(x){return x&&x!==noneTxt;});
  var hungSat=zc.xiongSha.filter(function(x){return x&&x!==noneTxt;});
  var dayNayin=nayinOf(sc.dGanIdx,sc.dZhiIdx);
  var dayNayinD=EN?nayinENOf(sc.dGanIdx,sc.dZhiIdx):dayNayin.name;
  var scoreTxt=(sc.score>0?'+':'')+sc.score;
  var reasons=sc.reasons.map(function(r){return '<li>'+esc(r)+'</li>';}).join('');
  if(sc.dungThan)reasons+='<li>'+qs('supportEl')+'<b style="color:'+EL_COLOR[sc.dungThan]+'">'+esc(EN?elEN(sc.dungThan):sc.dungThan)+'</b></li>';
  var xungLine=EN?('Clashing sign: '+esc(SX_EN[ZHI_N.indexOf(lu.getDayChong())]||lu.getDayChong())+' - Harmful direction: '+esc(dirEN(lu.getDaySha()))+' - Peng Zu taboos: '+esc(bachKyEN(PENGZU_GAN_EN[sc.dGanIdx]))+', '+esc(bachKyEN(PENGZU_ZHI_EN[sc.dZhiIdx]))+'.'):('Tuổi xung: '+esc(lu.getDayChong())+' - Hướng sát: '+esc(lu.getDaySha())+' - Bách kỵ: '+esc(bachKy(PENGZU_GAN[sc.dGanIdx]))+', '+esc(bachKy(PENGZU_ZHI[sc.dZhiIdx]))+'.');
  var nowHour=new Date().getHours();
  var times=lu.getTimes();
  var hoursHtml='';
  for(var i=0;i<times.length;i++){
    var t=times[i];
    var tyi=zc.times[i].yi.filter(function(x){return x&&x!==noneTxt;});
    var tji=zc.times[i].ji.filter(function(x){return x&&x!==noneTxt;});
    var rt=hourRating(t,tyi,tji,bi,zc.raw.times[i].ji);
    var zhiIdx=ZHI_N.indexOf(t.getZhi());
    var zhiName=EN?ZHI_EN[zhiIdx]:t.getZhi();
    var isNight=(i===times.length-1&&t.getZhi()==='Tý');
    var range=t.getMinHm().slice(0,2)+'–'+t.getMaxHm().slice(0,2)+'h';
    var isNow=false;
    if(isToday){
      var h0=+t.getMinHm().slice(0,2);
      isNow=isNight?(nowHour===23||nowHour===0):(nowHour>=h0&&nowHour<h0+2);
      if(i===0)isNow=(nowHour===23||nowHour===0);
    }
    var tags='';
    if(rt.hoang)tags+='<span class="que-htag hoang">'+(EN?'Auspicious':'Hoàng đạo')+'</span>';
    else if(rt.cls==='xau')tags+='<span class="que-htag hac">'+(EN?'Inauspicious':'Hắc đạo')+'</span>';
    tags+='<span class="que-htag '+rt.cls+'">'+rt.label+'</span>';
    var yiLabel=rt.hoang?(EN?'Favorable':'Nên làm'):(EN?'Consider':'Cân nhắc');
    var tsD=EN?(TIANSHEN_EN[t.getTianShen()]||t.getTianShen()):t.getTianShen();
    var gzD=EN?gzEN(GAN_N.indexOf(t.getGan()),zhiIdx):gz(t.getGan(),t.getZhi());
    var clashD=EN?SX_EN[SX_N.indexOf(t.getChongShengXiao())]:t.getChongShengXiao();
    hoursHtml+='<div class="que-hour'+(isNow?' now':'')+'">'
      +'<div class="que-hour-h"><b>'+esc(zhiName)+(isNight?qs('night'):'')+'</b> <span class="que-hour-r">'+range+'</span> '+esc(gzD)+' · '+esc(tsD)+' '+tags+'</div>'
      +'<div class="que-hour-b">'+yiLabel+': '+esc(tyi.join(', ')||noneTxt)+'</div>'
      +'<div class="que-hour-b">'+(EN?'Avoid: ':'Kỵ (Không nên): ')+esc(tji.join(', ')||noneTxt)+' · '+qs('clashPrefix')+esc(clashD)+'</div>'
      +'</div>';
  }
  var dateLine;
  if(EN){
    var lm=lu.getMonth(), ld=lu.getDay();
    var lmTxt=(lm<0?'leap lunar month '+(-lm):'lunar month '+lm);
    var luck=lu.getXiuLuck()==='Cát'?'good luck':'bad luck';
    dateLine=(isToday?qs('todayPrefix'):'')+WEEK[d.getDay()]+' '+queFmt(d)+' — Day '+ld+' of '+lmTxt+', '+gzEN(GAN_N.indexOf(lu.getYearGan()),ZHI_N.indexOf(lu.getYearZhi()))+' year · Day '+gzEN(sc.dGanIdx,sc.dZhiIdx)+' · '+(TRUC_EN[lu.getZhiXing()]||lu.getZhiXing())+' day officer · '+(XIU_EN[lu.getXiu()]||lu.getXiu())+' mansion ('+luck+') · Na Yin: '+dayNayinD;
  }else{
    dateLine=(isToday?qs('todayPrefix'):'')+WEEK[d.getDay()]+' '+queFmt(d)+' — '+esc(lu.getDayInChinese())+' tháng '+esc(lu.getMonthInChinese())+' năm '+esc(gz(lu.getYearGan(),lu.getYearZhi()))+' · Ngày '+esc(gz(lu.getDayGan(),lu.getDayZhi()))+' · Trực '+esc(lu.getZhiXing())+' · Sao '+esc(lu.getXiu())+' ('+esc(lu.getXiuLuck().toLowerCase())+') · Nạp âm '+esc(dayNayinD);
  }
  var dirLabels=EN?['Joy god','Fortune god','Wealth god','Yang noble','Yin noble']:['Hỷ thần','Phúc thần','Tài thần','Dương quý','Âm quý'];
  var dirVals=[lu.getDayPositionXi(),lu.getDayPositionFu(),lu.getDayPositionCai(),lu.getDayPositionYangGui(),lu.getDayPositionYinGui()];
  var dirHtml=dirLabels.map(function(lb,i){return lb+': <b>'+esc(EN?posDirEN(dirVals[i]):posDir(dirVals[i]))+'</b>';}).join('<br>');
  var html=''
  +'<div class="que-date-line">'+dateLine+'</div>'
  +'<div class="que-verdict '+sc.cls+'"><div class="que-verdict-word">'+sc.verdict+' <span class="que-verdict-score">('+scoreTxt+')</span></div><ul class="que-reasons">'+reasons+'</ul></div>'
  +'<div class="que-grid">'
  +'<div class="que-card"><div class="que-card-t">'+qs('cardYi')+'</div><div class="que-card-b">'+esc(yi.join(' · ')||'—')+'</div></div>'
  +'<div class="que-card"><div class="que-card-t">'+qs('cardJi')+'</div><div class="que-card-b">'+esc(ji.join(' · ')||'—')+'</div></div>'
  +'<div class="que-card"><div class="que-card-t">'+qs('cardCat')+'</div><div class="que-card-b">'+esc(catThan.join(' · ')||'—')+'</div></div>'
  +'<div class="que-card"><div class="que-card-t">'+qs('cardHung')+'</div><div class="que-card-b">'+esc(hungSat.join(' · ')||'—')+'</div></div>'
  +'<div class="que-card"><div class="que-card-t">'+qs('cardDir')+'</div><div class="que-card-b">'+dirHtml+'</div></div>'
  +'<div class="que-card"><div class="que-card-t">'+qs('cardXung')+'</div><div class="que-card-b">'+xungLine+'</div></div>'
  +'</div>'
  +'<div class="que-card que-wide"><div class="que-card-t">'+qs('cardHours')+'</div>'+hoursHtml+'</div>'
  +'<div class="que-note">'+qs('note')+'</div>';
  var body=document.getElementById('que-body');
  if(body)body.innerHTML=html;
  var inp=document.getElementById('que-date-input');
  if(inp){var mm=('0'+(d.getMonth()+1)).slice(-2),dd=('0'+d.getDate()).slice(-2);inp.value=d.getFullYear()+'-'+mm+'-'+dd;}
}

/* ===== LƯU THÔNG TIN SINH Ở HỒ SƠ ===== */
function queFillProfile(){
  var b=(typeof GS!=='undefined'&&GS.birth)?GS.birth:{};
  var n=document.getElementById('birth-name'),g=document.getElementById('birth-gender'),dob=document.getElementById('birth-dob');
  if(n)n.value=b.name||'';
  if(g)g.value=b.gender||'';
  if(dob)dob.value=b.dob||'';
}
function queSaveBirth(){
  var n=document.getElementById('birth-name'),g=document.getElementById('birth-gender'),dob=document.getElementById('birth-dob');
  var name=n?n.value.trim():'';
  var gender=g?g.value:'';
  var d=dob?dob.value:'';
  if(!d||!gender){showToast(QLANG==='en'?'⚠️ Please enter your date of birth and gender to cast your fortune':'⚠️ Cần nhập ngày sinh và giới tính để reo quẻ',3000);return;}
  var p=d.split('-');
  var dt=new Date(+p[0],+p[1]-1,+p[2]);
  if(isNaN(dt.getTime())||dt>new Date()){showToast(QLANG==='en'?'⚠️ Invalid date of birth':'⚠️ Ngày sinh không hợp lệ',3000);return;}
  if(!name&&typeof getAccountName==='function')name=getAccountName();
  GS.birth={name:name,gender:gender,dob:d};
  saveState();
  var bi=queBirthInfo(GS.birth);
  showToast(QLANG==='en'?('☯ Saved: Palace '+(GUA_EN[bi.guaInfo.name]||bi.guaInfo.name)+' '+elEN(bi.guaInfo.el)+' · '+SX_EN[bi.yearZhiIdx]+' sign — tap Fortune to view'):('☯ Đã lưu: cung '+bi.guaInfo.name+' '+bi.guaInfo.el+' · tuổi '+bi.sx+' — bấm Reo quẻ để xem'),3500);
}

/* expose */
window.queOpen=queOpen;window.quePromptYes=quePromptYes;window.quePromptNo=quePromptNo;
window.queNav=queNav;window.quePickDate=quePickDate;window.queGoToday=queGoToday;
window.queSaveBirth=queSaveBirth;window.queFillProfile=queFillProfile;window.queRender=queRender;
window.QueCore={cungMenh:cungMenh,queBirthInfo:queBirthInfo,queScore:queScore,dayYi:dayYi,dayJi:dayJi,dayJiShen:dayJiShen,dayXiongSha:dayXiongSha,timeYi:timeYi,timeJi:timeJi,hourRating:hourRating,nayinOf:nayinOf,bachKy:bachKy};
})();
