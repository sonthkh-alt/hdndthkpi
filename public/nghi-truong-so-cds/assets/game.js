/* Mã của game "Nghị trường số – Hành trình công chức số" (tách khỏi index.html để chạy được dưới CSP script-src 'self'). */
{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const fmt=n=>Number(n).toLocaleString('vi-VN');
const pct=g=>g.toFixed(1).replace('.',',')+'%';
const p2=n=>String(n).padStart(2,'0');
const dkey=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const today=()=>dkey(new Date());
const yday=()=>{const d=new Date();d.setDate(d.getDate()-1);return dkey(d)};
const wkey=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return dkey(d)};
const RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Ngân hàng câu hỏi (data/cau-hoi.js) ---------- */
const BANK=(window.NTS_BANK&&window.NTS_BANK.q)||[];
const BYCD={};BANK.forEach(q=>{(BYCD[q.cd]=BYCD[q.cd]||[]).push(q)});
const CRED=window.NTS_CREDITS||{};
const GAL_ALL=window.NTS_GALLERY||[];
let GAL=GAL_ALL;
/* ---------- Bộ máy dân cử (data/bo-may.js, sinh bằng tools/lay_bo_may.py từ Cổng thông tin điện tử dbndthanhhoa.gov.vn) ---------- */
const BM=window.NTS_BOMAY||null,BMP=BM?{hd:BM.hdnd,qh:BM.dbqh}:{};
let bmTab='hd',bmDv=0,bmQ='';
const bmFind=(kind,id)=>BMP[kind]?BMP[kind].db.find(p=>p.id===+id):null;
const fold=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const pf=(p,lazy)=>`<span class="pf">${p&&p.anh?`<img src="${p.anh}" alt="" ${lazy?'loading="lazy"':''}>`:esc((String(p&&p.ten||'?').trim().split(/\s+/).pop()||'?')[0])}</span>`;
const bmRole=(kind,p)=>{if(kind==='qh')return p.vt||'Đại biểu Quốc hội';const t=BM.hdnd.tt.find(x=>x.id===p.id);return t?t.vt:'Đại biểu HĐND tỉnh'};
const prow=(kind,p,sub)=>p.id?`<button class="pr" data-act="bm-p" data-v="${kind}-${p.id}">${pf(p,1)}<span><b>${esc(p.ten)}</b><small>${esc(sub)}</small></span></button>`:`<div class="pr">${pf(p,1)}<span><b>${esc(p.ten)}</b><small>${esc(sub)}</small></span></div>`;
const galOf=k=>GAL.map((g,i)=>[g,i]).filter(([g])=>g.st===k);
const ARTS=window.NTS_ART||null;
const art=(k,cls)=>ARTS?ARTS.svg(k,cls):'';
const NQ=BANK.length;

/* ---------- Đồ họa 3D (assets/3d): g3 = đang chạy 3D, wide = bố cục hai khoang trên màn hình rộng ---------- */
const G3=window.NTS_3D||null,THUMB={};
let g3=false,wide=false,selSt=0,hudC='';
const pic=(k,cls)=>THUMB[k]?`<img class="th3 ${cls||''}" src="${THUMB[k]}" alt="">`:art(k,cls);

/* ---------- Nội dung ---------- */
const ROLES=[
 {id:'tinh',n:'Lãnh đạo, quản lý',d:'Định hướng, giao việc và đi đầu chuyển đổi số'},
 {id:'xa',n:'Chuyên viên tham mưu',d:'Soạn thảo, tổng hợp, khai thác dữ liệu'},
 {id:'cv',n:'Cán bộ chuyển đổi số',d:'Đầu mối nền tảng số, an toàn thông tin, AI'},
 {id:'dan',n:'Nhân viên hỗ trợ, phục vụ',d:'Văn thư, lưu trữ, hành chính, kỹ thuật'}];
const TEAMS=[
 {id:'vp',n:'Lãnh đạo Văn phòng',p:2480},
 {id:'ban',n:'Phòng Công tác HĐND',p:2215},
 {id:'xa',n:'Phòng Công tác ĐBQH',p:2655},
 {id:'so',n:'Phòng Hành chính - Tổ chức - Quản trị',p:1890},
 {id:'dan',n:'Phòng Tổng hợp - Thông tin - Dân nguyện',p:1540},
 {id:'ld',n:'Lãnh đạo HĐND, Đoàn ĐBQH, các Ban, đại biểu',p:2050}];
const LEVELS=[[0,'Người mới làm quen'],[200,'Công chức số'],[600,'Thành thạo số'],[1500,'Chuyên gia số'],[3000,'Đầu mối chuyển đổi số'],[6000,'Hào kiệt số xứ Thanh']];
const DAILY=[{id:'stage',n:'Vượt qua 1 lượt hành trình',xp:30},{id:'arena',n:'Đúng từ 5 câu ở Đấu trường 60 giây',xp:20},{id:'mini',n:'Chơi xong 1 trò chơi nhỏ',xp:15}];
const LV=['Dễ','Vừa','Khó'];
const RUN=8,PASS=5;

const STAGES=[
{id:'nt',n:'Đông Sơn',t:'Chuyển đổi số theo vị trí việc làm',img:'dongson',cap:'Mặt trống đồng và thuyền Đông Sơn',
 lore:'Năm 1924, những đồ đồng đầu tiên được tìm thấy ở làng Đông Sơn bên bờ sông Mã, và tên làng trở thành tên của cả một nền văn hóa thời dựng nước. Hành trình số cũng bắt đầu từ cội nguồn: hiểu chuyển đổi số là gì, vì sao cơ quan dân cử phải chuyển đổi số và mỗi người đóng góp vào đâu.'},
{id:'bc',n:'Hàm Rồng',t:'Máy tính, hệ điều hành và quản lý tệp',img:'hamrong',cap:'Cầu Hàm Rồng bắc qua sông Mã',
 lore:'Cầu Hàm Rồng bắc qua sông Mã, khánh thành ngày 19/5/1964, gắn với chiến thắng Hàm Rồng năm 1965 của quân và dân Thanh Hóa. Chiếc máy tính là nhịp cầu đầu tiên đưa công việc lên môi trường số: chặng này nói về máy tính, hệ điều hành, thư mục, tệp và sao lưu.'},
{id:'tc',n:'Thành nhà Hồ',t:'Soạn thảo văn bản và thể thức Nghị định 30',img:'thanhho',cap:'Cổng đá Thành nhà Hồ',
 lore:'Kinh đô nước Đại Ngu được dựng bằng những khối đá lớn chỉ trong khoảng ba tháng đầu năm 1397; UNESCO công nhận là Di sản văn hóa thế giới ngày 27/6/2011. Văn bản cũng cần vững như thành đá: soạn thảo bằng Word, kiểu chữ, mục lục, theo dõi sửa đổi và thể thức văn bản hành chính theo Nghị định 30.'},
{id:'nv',n:'Lam Kinh',t:'Bảng tính Excel và trình chiếu',img:'lamkinh',cap:'Khu di tích Lam Kinh',
 lore:'Sau mười năm khởi nghĩa Lam Sơn (1418-1428), Lê Thái Tổ cho dựng kinh thành Lam Kinh trên đất quê hương; nơi đây là di tích quốc gia đặc biệt từ năm 2012. Chặng này rèn đôi tay của người tham mưu: bảng tính Excel, hàm thống kê, lọc, PivotTable và bài trình chiếu gọn, rõ.'},
{id:'kh',n:'Đền Bà Triệu',t:'Internet, thư điện tử và làm việc trực tuyến',img:'batrieu',cap:'Bà Triệu cưỡi voi ra trận',
 lore:'Năm 248, Bà Triệu phất cờ khởi nghĩa chống quân Đông Ngô với chí lớn “cưỡi cơn gió mạnh, đạp luồng sóng dữ”. Làm việc trên mạng cũng cần bản lĩnh và đúng quy tắc: tìm kiếm thông tin, thư điện tử công vụ, họp trực tuyến và cộng tác trên tài liệu chung.'},
{id:'gs',n:'Sầm Sơn',t:'Hệ thống quản lý văn bản, chữ ký số',img:'samson',cap:'Bình minh trên biển Sầm Sơn',
 lore:'Sầm Sơn là bãi biển nổi tiếng của xứ Thanh, với núi Trường Lệ soi bóng xuống sóng. Văn bản điện tử cũng phải soi cho rõ: chữ ký số, giá trị pháp lý của văn bản điện tử, hệ thống quản lý văn bản và các nền tảng số dùng chung.'},
{id:'ct',n:'Pù Luông',t:'An toàn thông tin, bí mật nhà nước, dữ liệu cá nhân',img:'puluong',cap:'Ruộng bậc thang và nhà sàn Pù Luông',
 lore:'Trong tiếng Thái, Pù Luông nghĩa là “núi lớn”. Như núi lớn che chắn bản làng, mỗi người phải giữ an toàn cho thông tin: mật khẩu, thư lừa đảo, mã độc, bí mật nhà nước và dữ liệu cá nhân của người dân.'},
{id:'vb',n:'Cẩm Lương',t:'Hồ sơ công việc và dữ liệu tham mưu',img:'camluong',cap:'Đàn cá suối Cẩm Lương',
 lore:'Ở miền núi phía tây Thanh Hóa, đồng bào Mường gìn giữ đàn cá suối Cẩm Lương qua nhiều đời bằng một lệ làng: không ai đánh bắt. Lệ đúng thì bền. Dữ liệu cũng cần được giữ gìn như vậy: chặng này nói về chuẩn hóa, chia sẻ, khai thác dữ liệu để báo cáo, thẩm tra, giám sát có số liệu chắc chắn.'},
{id:'ns',n:'Nghi Sơn',t:'Trí tuệ nhân tạo: kiến thức nền và kỹ thuật ra lệnh',img:'nghison',cap:'Cảng biển Nghi Sơn',
 lore:'Khu kinh tế Nghi Sơn được thành lập ngày 15/5/2006 ở phía nam Thanh Hóa, có cảng biển Nghi Sơn, là một động lực phát triển của tỉnh. Muốn vươn khơi phải chắc tay lái: hiểu trí tuệ nhân tạo làm được gì, không làm được gì, và biết ra lệnh cho AI theo khung Vai trò, Bối cảnh, Việc, Dạng, Ràng buộc.'},
{id:'th',n:'Hạc Thành',t:'Ứng dụng AI trong tham mưu, an toàn và đạo đức',img:'hacthanh',cap:'Hạc đứng trên lưng rùa',
 lore:'Hạc Thành là tên gọi xưa của đô thị tỉnh lỵ xứ Thanh, nay là tên phường trung tâm hình thành sau sắp xếp năm 2025. Chặng về đích: dùng AI để tóm tắt, soạn thảo, tổng hợp ý kiến một cách có trách nhiệm, kiểm chứng kết quả, không đưa tài liệu mật lên công cụ AI công cộng.'}];
const SIDX={};STAGES.forEach((s,i)=>{SIDX[s.id]=i});
const img=k=>(CRED[k]&&(CRED[k].file||CRED[k].url))||'assets/img/'+k+'.jpg';

const CARDS=[
 {t:'Dùng Styles (kiểu Heading) để tạo mục lục tự động cho báo cáo',b:'ht',why:'Đây là kỹ năng soạn thảo văn bản bằng Word, thuộc nhóm tin học văn phòng.'},
 {t:'Bật Track Changes để góp ý dự thảo mà người soạn vẫn thấy từng chỗ sửa',b:'ht',why:'Theo dõi sửa đổi (Track Changes) là tính năng của Word, thuộc nhóm tin học văn phòng.'},
 {t:'Dùng PivotTable tổng hợp số kiến nghị cử tri theo lĩnh vực',b:'ht',why:'PivotTable là công cụ tổng hợp dữ liệu của Excel, thuộc nhóm tin học văn phòng.'},
 {t:'Dùng Mail Merge in giấy mời cho 82 đại biểu từ một danh sách',b:'ht',why:'Trộn thư (Mail Merge) là tính năng của Word kết hợp danh sách, thuộc nhóm tin học văn phòng.'},
 {t:'Cố định dòng tiêu đề (Freeze Panes) khi cuộn bảng số liệu dài',b:'ht',why:'Đây là thao tác trên bảng tính Excel, thuộc nhóm tin học văn phòng.'},
 {t:'Ký số và phát hành văn bản điện tử qua hệ thống quản lý văn bản',b:'hx',why:'Văn bản điện tử có chữ ký số gửi nhận trên hệ thống là nội dung cốt lõi của chuyển đổi số trong cơ quan.'},
 {t:'Họp không giấy: đại biểu nhận tài liệu kỳ họp trên ứng dụng thay cho bản in',b:'hx',why:'Thay quy trình giấy bằng quy trình trên nền tảng số là chuyển đổi số.'},
 {t:'Dùng tài khoản định danh điện tử VNeID để thực hiện dịch vụ công trực tuyến',b:'hx',why:'Định danh điện tử và dịch vụ công trực tuyến thuộc nhóm chuyển đổi số.'},
 {t:'Xây dựng kho dữ liệu kiến nghị cử tri dùng chung, nhập một lần dùng nhiều lần',b:'hx',why:'Dữ liệu dùng chung, không bắt báo cáo lại là tinh thần của chuyển đổi số.'},
 {t:'Số hóa hồ sơ lưu trữ để tra cứu trên máy thay vì lục tủ giấy',b:'hx',why:'Số hóa và khai thác hồ sơ trên môi trường số thuộc nhóm chuyển đổi số.'},
 {t:'Không mở tệp đính kèm lạ trong thư tự xưng là “Văn phòng Chính phủ”',b:'tt',why:'Nhận diện thư lừa đảo, mã độc là kỹ năng an toàn thông tin.'},
 {t:'Bật xác thực hai lớp cho hộp thư công vụ',b:'tt',why:'Xác thực hai lớp bảo vệ tài khoản, thuộc nhóm an toàn thông tin.'},
 {t:'Không soạn, lưu tài liệu mật trên máy tính có nối mạng Internet',b:'tt',why:'Bảo vệ bí mật nhà nước trên môi trường mạng thuộc nhóm an toàn thông tin.'},
 {t:'Khóa màn hình (Windows + L) mỗi khi rời khỏi bàn làm việc',b:'tt',why:'Khóa màn hình ngăn người khác dùng máy khi vắng mặt, thuộc nhóm an toàn thông tin.'},
 {t:'Che bớt số điện thoại, số định danh khi công khai danh sách',b:'tt',why:'Bảo vệ dữ liệu cá nhân khi công khai thông tin thuộc nhóm an toàn thông tin.'},
 {t:'Sao lưu dữ liệu quan trọng theo nguyên tắc 3-2-1',b:'tt',why:'Sao lưu để khôi phục khi mất dữ liệu, bị mã độc tống tiền là biện pháp an toàn thông tin.'},
 {t:'Ra lệnh theo khung Vai trò, Bối cảnh, Việc, Dạng, Ràng buộc',b:'ub',why:'Đây là kỹ thuật viết câu lệnh (prompt) cho công cụ trí tuệ nhân tạo.'},
 {t:'Kiểm chứng số hiệu văn bản mà chatbot dẫn trước khi đưa vào báo cáo',b:'ub',why:'AI có thể bịa nguồn (ảo giác), nên phải kiểm chứng: đây là kỹ năng dùng AI có trách nhiệm.'},
 {t:'Nhờ AI tóm tắt 300 ý kiến góp ý thành các nhóm vấn đề chính',b:'ub',why:'Tóm tắt, phân nhóm văn bản dài là ứng dụng của trí tuệ nhân tạo trong tham mưu.'},
 {t:'Đưa nhiều ví dụ mẫu vào câu lệnh để AI viết đúng giọng văn của cơ quan',b:'ub',why:'Cho ví dụ mẫu trong câu lệnh là kỹ thuật ra lệnh cho AI.'},
 {t:'Dùng sổ tay AI có tài liệu nguồn để hỏi đáp có trích dẫn',b:'ub',why:'Hỏi đáp dựa trên tài liệu nguồn, có trích dẫn là cách dùng AI giảm ảo giác.'},
 {t:'Ghi rõ phần nội dung có AI hỗ trợ khi trình lãnh đạo',b:'ub',why:'Minh bạch việc dùng AI là yêu cầu về trách nhiệm, đạo đức khi dùng trí tuệ nhân tạo.'}];
const BINS=[{id:'ht',n:'Tin học văn phòng',s:'Word, Excel, trình chiếu'},{id:'hx',n:'Chuyển đổi số',s:'Quy trình, nền tảng, dữ liệu'},{id:'tt',n:'An toàn thông tin',s:'Tài khoản, mã độc, bí mật'},{id:'ub',n:'Trí tuệ nhân tạo',s:'Câu lệnh, kiểm chứng, đạo đức'}];
const PROCS=[
 {n:'Ký số và phát hành văn bản điện tử',s:['Chuyên viên dự thảo văn bản trên hệ thống quản lý văn bản','Lãnh đạo phòng kiểm tra nội dung, thể thức','Lãnh đạo cơ quan duyệt và ký số','Văn thư kiểm tra thể thức, cấp số, ký số của cơ quan','Phát hành qua trục liên thông văn bản','Lưu hồ sơ điện tử trên hệ thống']},
 {n:'Xử lý một thư nghi lừa đảo',s:['Dừng lại, không bấm liên kết, không mở tệp đính kèm','Kiểm tra địa chỉ người gửi và tên miền thật','Xác minh với người gửi qua kênh khác (điện thoại)','Báo bộ phận an toàn thông tin của cơ quan','Xóa thư, đổi mật khẩu nếu lỡ nhập thông tin']},
 {n:'Dùng AI soạn dự thảo an toàn',s:['Xác định văn bản không chứa bí mật, dữ liệu cá nhân','Viết câu lệnh theo khung Vai trò, Bối cảnh, Việc, Dạng, Ràng buộc','Đọc kỹ bản AI tạo ra','Kiểm chứng số liệu, số hiệu văn bản với nguồn gốc','Biên tập lại theo thể thức và văn phong của cơ quan','Chịu trách nhiệm và trình duyệt như văn bản tự soạn']},
 {n:'Lập báo cáo số liệu từ Excel',s:['Thu thập dữ liệu về một bảng chuẩn, mỗi cột một trường','Làm sạch dữ liệu: bỏ trùng, thống nhất cách ghi','Tổng hợp bằng hàm hoặc PivotTable','Vẽ biểu đồ phù hợp loại số liệu','Đối chiếu tổng số với dữ liệu gốc','Đưa bảng, biểu đồ vào báo cáo và ghi nguồn']}];

/* ---------- Hình vẽ ---------- */
const BIRD='M-14,0 C-8,-4 2,-4 7,-1.5 L18,-2 L7,1.5 C2,3.5 -8,3.5 -14,0Z M-3,-2 L-9,-9 L0,-3Z M-3,2 L-9,9 L0,3Z M-14,0 L-21,-4 M-14,0 L-21,4 M4,-2.5 L1,-8 M6,-2 L5,-8';
const f1=n=>n.toFixed(1);
function drum(cx,cy,r,spin){
 let s=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#gDrum)"/><circle cx="${cx}" cy="${cy}" r="${f1(r-1)}" fill="none" stroke="#f6dc98" stroke-width="1.2" opacity=".8"/>`;
 [.9,.8,.62,.5,.36].forEach(k=>{s+=`<circle cx="${cx}" cy="${cy}" r="${f1(r*k)}" fill="none" stroke="#6e4116" stroke-width="${(r/80).toFixed(2)}" opacity=".75"/>`});
 let t='';for(let i=0;i<60;i++){const a=i*6*Math.PI/180,c=Math.cos(a),n=Math.sin(a);t+=`M${f1(cx+c*r*.81)},${f1(cy+n*r*.81)}L${f1(cx+c*r*.89)},${f1(cy+n*r*.89)}`}
 s+=`<path d="${t}" stroke="#6e4116" stroke-width="${(r/70).toFixed(2)}" opacity=".8"/>`;
 let d='';for(let i=0;i<36;i++){const a=i*10*Math.PI/180;d+=`<circle cx="${f1(cx+Math.cos(a)*r*.43)}" cy="${f1(cy+Math.sin(a)*r*.43)}" r="${(r*.018).toFixed(2)}"/>`}
 s+=`<g fill="#6e4116">${d}</g>`;
 let b='';const R=r*.71,sc=(r/90).toFixed(3);for(let i=0;i<6;i++){const a=i*60*Math.PI/180;b+=`<g transform="translate(${f1(cx+Math.cos(a)*R)},${f1(cy+Math.sin(a)*R)}) rotate(${i*60-90}) scale(${sc})"><path d="${BIRD}"/></g>`}
 s+=`<g class="${spin?'spin':''}" style="transform-origin:${cx}px ${cy}px" fill="#6e4116" stroke="#6e4116" stroke-width="1.2" stroke-linecap="round">${b}</g>`;
 let p='';for(let i=0;i<28;i++){const a=i*Math.PI/14-Math.PI/2,rr=i%2?r*.1:r*.28;p+=`${f1(cx+Math.cos(a)*rr)},${f1(cy+Math.sin(a)*rr)} `}
 s+=`<polygon points="${p}" fill="#fff1c4"/><circle cx="${cx}" cy="${cy}" r="${f1(r*.08)}" fill="#e0a94e"/>`;
 return s;
}
const ELE=`<ellipse cx="62" cy="96" rx="50" ry="4.5" fill="#000" opacity=".3"/>
<path d="M15,50 C8,54 8,62 6,67" fill="none" stroke="#8a5222" stroke-width="2.5" stroke-linecap="round"/>
<rect x="22" y="58" width="15" height="37" rx="6" fill="#7d4a1d"/><rect x="64" y="58" width="15" height="37" rx="6" fill="#7d4a1d"/>
<path d="M14,56 C10,32 32,19 58,21 C82,22 94,34 94,52 C94,68 82,74 60,74 C36,74 18,70 14,56Z" fill="url(#gEle)"/>
<rect x="36" y="60" width="15" height="36" rx="6" fill="url(#gEle)"/><rect x="78" y="60" width="15" height="36" rx="6" fill="url(#gEle)"/>
<path d="M32,24 C44,19 66,19 76,24 L74,47 C62,51 46,51 34,47Z" fill="#b8322a"/>
<path d="M36,31 l5,-4 5,4 5,-4 5,4 5,-4 5,4 5,-4 5,4 4,-3" fill="none" stroke="#f3d48a" stroke-width="1.4"/>
<path d="M35,41 C47,45 61,45 73,41" fill="none" stroke="#f3d48a" stroke-width="1.3" stroke-dasharray="2 3"/>
<path d="M22,28 C34,20 50,18 64,20" fill="none" stroke="#fbe3a8" stroke-width="1.5" opacity=".6"/>
<path d="M110,46 C124,40 128,26 122,15" fill="none" stroke="#c88d40" stroke-width="9" stroke-linecap="round"/>
<circle cx="98" cy="40" r="19" fill="url(#gEle)"/>
<path d="M86,26 C70,26 66,50 76,60 C83,66 92,59 92,50Z" fill="#8a5222"/>
<circle cx="81" cy="44" r="8" fill="none" stroke="#f3d48a" stroke-width="1"/><circle cx="81" cy="44" r="4.5" fill="none" stroke="#f3d48a" stroke-width="1"/><circle cx="81" cy="44" r="1.6" fill="#f3d48a"/>
<path d="M107,55 C113,59 119,59 123,54" fill="none" stroke="#fbf3e0" stroke-width="3" stroke-linecap="round"/>
<circle cx="103" cy="35" r="2.5" fill="#1b1206"/><circle cx="103.8" cy="34.2" r=".8" fill="#fff"/>
<path d="M98,21 l1.6,3.4 3.6,.4 -2.7,2.4 .8,3.6 -3.3,-1.9 -3.3,1.9 .8,-3.6 -2.7,-2.4 3.6,-.4Z" fill="#f3d48a"/>`;
const voi=w=>THUMB.voi?`<img class="voi3" src="${THUMB.voi}" width="${w}" height="${w}" alt="Voi Đồng">`:`<svg viewBox="0 0 130 100" width="${w}" height="${Math.round(w*100/130)}" aria-label="Voi Đồng" role="img">${ELE}</svg>`;

const ICON={
 dongson:`<circle cx="24" cy="24" r="19" fill="#d9a441"/><circle cx="24" cy="24" r="14" fill="none" stroke="#6e4116" stroke-width="1.4"/><circle cx="24" cy="24" r="9.5" fill="none" stroke="#6e4116" stroke-width="1"/><path d="M24,15 l2,6 6,-3 -3,6 6,2 -6,2 3,6 -6,-3 -2,6 -2,-6 -6,3 3,-6 -6,-2 6,-2 -3,-6 6,3Z" fill="#fff1c4"/>`,
 hamrong:`<path d="M2,34 C8,22 12,18 17,24 C20,16 25,12 30,20 C34,14 40,16 46,28 L46,40 L2,40Z" fill="#2c6a5c"/><path d="M4,36 Q14,26 24,36 Q34,26 44,36 M4,36 L44,36 M9,36 v-4 M14,36 v-6 M19,36 v-4 M29,36 v-4 M34,36 v-6 M39,36 v-4" fill="none" stroke="#f3d48a" stroke-width="1.8"/><path d="M2,40 C14,38 34,42 46,39 L46,46 L2,46Z" fill="#4f9a8f"/>`,
 thanhho:`<path d="M6,40 L6,18 L10,18 L10,14 L14,14 L14,18 L20,18 L20,14 L28,14 L28,18 L34,18 L34,14 L38,14 L38,18 L42,18 L42,40Z" fill="#cdb58a"/><path d="M6,25 H42 M6,32 H42 M15,18 v7 M27,25 v7 M33,18 v7" stroke="#9c8358" stroke-width=".9"/><path d="M10,40 V34 a4,4 0 0 1 8,0 V40Z M20,40 V32 a4,4 0 0 1 8,0 V40Z M30,40 V34 a4,4 0 0 1 8,0 V40Z" fill="#2a1d10"/><path d="M2,40 H46 V44 H2Z" fill="#6b5a3a"/>`,
 lamkinh:`<path d="M8,22 Q24,12 40,22 L36,24 Q24,18 12,24Z" fill="#c43a2e"/><path d="M4,31 Q24,20 44,31 L40,33 Q24,27 8,33Z" fill="#c43a2e"/><path d="M7,22 Q24,11 41,22 M3,31 Q24,19 45,31" stroke="#f3d48a" stroke-width="1.4" fill="none"/><rect x="15" y="24" width="18" height="6" fill="#7a2a20"/><path d="M10,33 V41 M17,33 V41 M24,33 V41 M31,33 V41 M38,33 V41" stroke="#e9c77b" stroke-width="2"/><rect x="6" y="41" width="36" height="3" fill="#cdb58a"/>`,
 batrieu:`<path d="M6,20 Q24,6 42,20 L38,22 Q24,13 10,22Z" fill="#c43a2e"/><path d="M5,20 Q24,5 43,20" stroke="#f3d48a" stroke-width="1.4" fill="none"/><path d="M12,22 V40 M36,22 V40" stroke="#e9c77b" stroke-width="3"/><path d="M19,40 V30 a5,5 0 0 1 10,0 V40Z" fill="#2a1d10"/><rect x="6" y="40" width="36" height="4" fill="#cdb58a"/><path d="M24,8 v-5 l5,2.5Z" fill="#f3d48a" stroke="#f3d48a" stroke-width="1"/>`,
 samson:`<circle cx="33" cy="15" r="7" fill="#f3d48a"/><path d="M2,26 C10,20 16,32 24,26 C32,20 38,32 46,26 L46,34 L2,34Z" fill="#56a59a"/><path d="M2,34 C10,28 16,40 24,34 C32,28 38,40 46,34 L46,46 L2,46Z" fill="#2f6f8f"/><path d="M8,24 L16,8 L18,24Z" fill="#f9f1df"/>`,
 puluong:`<path d="M2,14 C14,8 34,8 46,14 L46,20 C34,14 14,14 2,20Z" fill="#8fcf72"/><path d="M2,22 C14,16 34,16 46,22 L46,28 C34,22 14,22 2,28Z" fill="#62ad5c"/><path d="M2,30 C14,24 34,24 46,30 L46,36 C34,30 14,30 2,36Z" fill="#e2bd52"/><path d="M2,38 C14,32 34,32 46,38 L46,44 L2,44Z" fill="#3f8a4f"/>`,
 camluong:`<path d="M2,30 C12,24 20,36 30,30 C38,25 42,30 46,28 L46,46 L2,46Z" fill="#2f6f8f"/><path d="M10,22 C16,14 28,14 34,22 C28,30 16,30 10,22Z" fill="#d9a441"/><path d="M34,22 L42,15 L42,29Z" fill="#d9a441"/><circle cx="16" cy="21" r="1.6" fill="#1b1206"/><path d="M22,17 C24,20 24,24 22,27" stroke="#6e4116" stroke-width="1.2" fill="none"/>`,
 nghison:`<path d="M2,37 H46 V46 H2Z" fill="#2f6f8f"/><path d="M6,31 H34 L30,38 H10Z" fill="#c43a2e"/><rect x="13" y="26" width="12" height="5" fill="#f8f0de"/><path d="M38,37 V9 M38,9 H20 M38,9 L44,15 M38,13 L30,9 M24,9 V19" stroke="#f3d48a" stroke-width="2" fill="none"/><rect x="21" y="19" width="6" height="4" fill="#d9a441"/>`,
 hacthanh:`<path d="M20,40 C14,30 18,22 26,20 C22,16 24,10 30,8 C28,12 30,15 33,16 L42,14 L34,20 C36,28 30,34 28,40Z" fill="#f9f1df"/><circle cx="30" cy="11" r="1.2" fill="#b8281f"/><path d="M22,40 V46 M27,40 V46" stroke="#f3d48a" stroke-width="1.6"/><path d="M6,44 H42" stroke="#56a59a" stroke-width="2"/>`};
const GLY={
 flame:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 2.5 2 3 4 0-3 0-5 0-7z"/>',
 bolt:'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
 scale:'<path d="M12 4v16 M7 20h10 M4 8h16 M6 8l-3 6h6z M18 8l-3 6h6z"/>',
 steps:'<path d="M3 20h5v-5h5v-5h5V5h3"/>',
 chart:'<path d="M5 20V12 M10 20V8 M15 20v-6 M20 20V5 M3 20h18"/>',
 flag:'<path d="M6 21V4 M6 4h12l-2.5 4 2.5 4H6"/>',
 cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16 M9 3v4 M15 3v4"/>',
 bins:'<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
 cards:'<rect x="4" y="5" width="10" height="14" rx="2"/><path d="M10 5l7-1.5 3 13.5-6 1.5"/>',
 cap:'<path d="M3 9l9-4 9 4-9 4z M7 11v5c3 2 7 2 10 0v-5 M21 9v6"/>',
 crown:'<path d="M4 18h16 M4 18L3 8l5 4 4-7 4 7 5-4-1 10"/>',
 book:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z M5 17a3 3 0 0 1 3-3h11"/>',
 gem:'<path d="M6 4h12l3 5-9 11L3 9z M3 9h18 M9 4l3 5 3-5"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 img:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
 org:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5V12 M5 16.5V12h14v4.5"/>'};
const NAV=[
 ['map','Hành trình','<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14"/>'],
 ['arena','Thi đấu','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="M12 8.5l1 2.6h2.8l-2.2 1.7.8 2.7-2.4-1.6-2.4 1.6.8-2.7-2.2-1.7H11z"/>'],
 ['mini','Trò chơi','<path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4z"/>'],
 ['disan','Di sản','<path d="M4 20h16 M6 20V10 M10 20V10 M14 20V10 M18 20V10 M3 10l9-6 9 6z"/>'],
 ['bm','Bộ máy','<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5V12 M5 16.5V12h14v4.5"/>'],
 ['me','Hồ sơ','<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>']].filter(t=>t[0]!=='bm'||BM);
const FLAME='<svg viewBox="0 0 24 24" aria-hidden="true">'+GLY.flame+'</svg>';
const XI='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12 M18 6L6 18"/></svg>';
const LOCK='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z" fill="currentColor"/></svg>';
const SND=on=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l5 4V6L7 10z"/>${on?'<path d="M16 9c1.5 1.5 1.5 4.500 0 6 M18.500 6.500c3 3 3 8 0 11"/>':'<path d="M16 9l5 6 M21 9l-5 6"/>'}</svg>`;
const CHECK='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12l5 5 9-10" fill="none" stroke="#06231a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const star=(on,cls)=>`<svg class="${cls||''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6-4.9-4.5 6.6-.8z" fill="${on?'#f5d98f':'#2a564d'}" stroke="${on?'#b98f45':'#3c6a60'}"/></svg>`;
const BADGES=STAGES.map(s=>({id:'s_'+s.id,n:s.n,d:'Vượt cấp Dễ ở chặng '+s.n,ico:s.img})).concat([
 {id:'chuoi5',n:'Chuỗi 5',d:'Đúng 5 câu liên tiếp',g:'flame'},
 {id:'thantoc',n:'Thần tốc',d:'Đúng từ 8 câu ở Đấu trường',g:'bolt'},
 {id:'thamquyen',n:'Đúng lĩnh vực',d:'Xếp đúng 8/8 thẻ',g:'scale'},
 {id:'quytrinh',n:'Thạo quy trình',d:'Xếp quy trình không sai bước',g:'steps'},
 {id:'tinhmat',n:'Tinh mắt',d:'Lật thẻ di sản trong 10 lượt',g:'cards'},
 {id:'thongthao',n:'Thông thạo',d:'Vượt cả 3 cấp độ của một chặng',g:'crown'},
 {id:'sathach',n:'Mức 3 trở lên',d:'Kiểm tra trình độ đạt từ Mức 3',g:'cap'},
 {id:'tramcau',n:'Trăm câu',d:'Trả lời đúng 100 câu khác nhau',g:'book'},
 {id:'disan',n:'Giữ lửa di sản',d:'Sưu tầm đủ 10 thẻ di sản',g:'gem'},
 {id:'matxu',n:'Mắt xứ Thanh',d:'Đoán đúng từ 7/8 ảnh di sản',g:'eye'},
 {id:'haiconso',n:'Hai con số',d:'Chỉ số số hóa đạt 10%',g:'chart'},
 {id:'vuotdich',n:'Vượt đích 11%',d:'Chỉ số số hóa đạt 11%',g:'flag'},
  {id:'chuyencan',n:'Chuyên cần',d:'Học 3 ngày liên tiếp',g:'cal'}]);

const AV={tinh:{b:'#1f3a5f',h:'#1d1410'},xa:{b:'#b8322a',h:'#1d1410'},cv:{b:'#2f6f8f',h:'#2a1a10'},dan:{b:'#3f7a4f',h:'#1d1410'}};
function av(role,size){
 const c=AV[role]||AV.xa;let x='';
 if(role==='tinh')x=`<path d="M21,25 C21,14 43,13 43,24 C40,19 26,19 21,25Z" fill="${c.h}"/><path d="M26,41 L32,47 L38,41" stroke="#fff" stroke-width="2.4" fill="none"/><path d="M32,46 l-2.5,3 2.5,10 2.5,-10Z" fill="#c43a2e"/><circle cx="43" cy="51" r="3" fill="#f3d48a"/>`;
 else if(role==='xa')x=`<circle cx="32" cy="13" r="5" fill="${c.h}"/><path d="M21,26 C20,14 44,14 43,26 C41,20 23,20 21,26Z" fill="${c.h}"/><path d="M27,41 C29,45 35,45 37,41" stroke="#f3d48a" stroke-width="2.6" fill="none"/><circle cx="38" cy="50" r="1.3" fill="#f3d48a"/><circle cx="40" cy="55" r="1.3" fill="#f3d48a"/>`;
 else if(role==='cv')x=`<path d="M21,24 C22,14 42,14 43,23 C38,18 28,18 21,24Z" fill="${c.h}"/><circle cx="28" cy="27" r="3.6" fill="none" stroke="#1b1206" stroke-width="1.3"/><circle cx="36" cy="27" r="3.6" fill="none" stroke="#1b1206" stroke-width="1.3"/><path d="M31.6,27h0.8 M27,41 L32,51 L37,41" stroke="#f3d48a" stroke-width="1.6" fill="none"/><rect x="29.5" y="50" width="5" height="6" rx="1" fill="#fff"/>`;
 else x=`<path d="M22,27 C22,23 42,23 42,27" fill="${c.h}"/><path d="M12,22 L32,7 L52,22 Z" fill="#ead6a3" stroke="#b99a5a" stroke-width="1"/><path d="M20,16 L44,16 M16,19 L48,19" stroke="#c9ad6e" stroke-width=".8"/><path d="M27,41 C29,44 35,44 37,41" stroke="#e8c36d" stroke-width="2.4" fill="none"/>`;
 return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" style="flex:none"><circle cx="32" cy="32" r="31" fill="#10302c" stroke="#f5d98f" stroke-width="2"/><clipPath id="cl${role}${size}"><circle cx="32" cy="32" r="30"/></clipPath><g clip-path="url(#cl${role}${size})"><path d="M10,64 C12,47 22,41 32,41 C42,41 52,47 54,64Z" fill="${c.b}"/><rect x="28" y="34" width="8" height="8" fill="#e2ad84"/><circle cx="32" cy="26" r="11" fill="#e9b98e"/><circle cx="28" cy="27" r="1.2" fill="#1b1206"/><circle cx="36" cy="27" r="1.2" fill="#1b1206"/><path d="M29,31 Q32,33.5 35,31" stroke="#8a4a2a" stroke-width="1.2" fill="none" stroke-linecap="round"/>${x}</g></svg>`;
}

/* ---------- Trạng thái ---------- */
const KEY0='nghitruongso-cds-v1',KU='nghitruongso-cds-tk';let KEY=KEY0,TK=null;
const fresh=()=>({name:'',role:'',team:'',xp:0,ok:{},wr:{},stars:{},best:{},badges:[],cards:[],streak:0,last:'',daily:{d:'',done:{}},week:{k:'',xp:0},arenaBest:0,arenaPlays:0,tqBest:0,qtBest:{},memBest:0,picBest:0,examBest:0,exams:0,answered:0,correct:0,snd:true,free:false,intro:false,gfx:'auto',bmBest:0,tm:'on',tmg:'nu',tmq:false,music:true,hello:'',kc:0,moc:0,luc:0});
let S=fresh(),tab='map',run=null,onb=null,confirmReset=false,arenaLv=0,heroT=null,heroI=0,galF='all',lbI=-1,lbList=[];
const docKho=k=>{try{const o=JSON.parse(localStorage.getItem(k)||'null');return o&&typeof o==='object'&&typeof o.xp==='number'?o:null}catch(e){return null}};
function save(){S.luc=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}henGui()}
/* Đồng bộ tiến trình lên máy chủ theo tài khoản: gom các lần lưu trong 3 giây thành một lượt gửi; rời trang thì gửi ngay. */
let guiT=0,guiCan=false,guiLoi=false;
function henGui(){if(!TK)return;guiCan=true;clearTimeout(guiT);guiT=setTimeout(guiTienDo,3000)}
function guiTienDo(cuoi){
 if(!TK||!guiCan)return;clearTimeout(guiT);guiCan=false;const than=JSON.stringify({viec:'tiendo',S});
 fetch('/api/taikhoan',{method:'POST',headers:{'Content-Type':'application/json'},body:than,keepalive:!!cuoi&&than.length<60000}).then(x=>{if(!x.ok)throw x.status;guiLoi=false}).catch(e=>{guiCan=true;guiLoi=true;if(e===401)TK.het=true;else if(!cuoi)guiT=setTimeout(guiTienDo,60000)});
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')guiTienDo(true)});
window.addEventListener('online',()=>guiTienDo());
/* Ghép tiến trình trên máy với tiến trình trên máy chủ (học ở hai máy không mất phần nào). Bấm "Chơi lại từ đầu" (moc) thì bản sau mốc thắng. */
function ghep(a,b){
 if(!a)return b;if(!b)return a;if((a.moc||0)!==(b.moc||0))return (a.moc||0)>(b.moc||0)?a:b;
 const m=(a.luc||0)>=(b.luc||0)?a:b,k=m===a?b:a,o=Object.assign({},k,m);
 ['xp','arenaBest','arenaPlays','tqBest','picBest','bmBest','examBest','exams','mucBest','answered','correct','streak'].forEach(x=>{o[x]=Math.max(a[x]||0,b[x]||0)});
 ['stars','best'].forEach(x=>{o[x]=Object.assign({},k[x],m[x]);Object.keys(o[x]).forEach(y=>{o[x][y]=Math.max((a[x]||{})[y]||0,(b[x]||{})[y]||0)})});
 ['badges','cards'].forEach(x=>{o[x]=[...new Set([].concat(k[x]||[],m[x]||[]))]});
 o.ok=Object.assign({},a.ok,b.ok);o.wr=Object.assign({},a.wr,b.wr);Object.keys(o.ok).forEach(i=>delete o.wr[i]);
 o.memBest=Math.min(a.memBest||1e9,b.memBest||1e9);if(o.memBest>=1e9)o.memBest=0;
 o.qtBest=Object.assign({},k.qtBest,m.qtBest);Object.keys(o.qtBest).forEach(y=>{o.qtBest[y]=Math.min(...[a,b].map(z=>(z.qtBest||{})[y]).filter(v=>v!=null))});
 return o;
}
const VAI={LD:'tinh',VP:'tinh',TP:'tinh',CV:'xa',HC:'dan',HT:'dan'};
const doiCua=t=>{const d=fold(t.donVi);return /^lanh dao van phong/.test(d)?'vp':/hoi dong nhan dan/.test(d)&&/^phong/.test(d)?'ban':/^phong.*quoc hoi/.test(d)?'xa':/^phong hanh chinh/.test(d)?'so':/^phong/.test(d)?'dan':'ld'};
/* Mở kho tiến trình của người vừa đăng nhập. */
async function moKho(t){
 TK=t;KEY=KEY0+':'+t.u;let mc=null,duoc=false;
 try{const x=await fetch('/api/taikhoan?tiendo=1');if(x.ok){mc=(await x.json()).S;duoc=true}}catch(e){}
 let mt=docKho(KEY);
 /* Tiến trình chơi trước khi có tài khoản: người đăng nhập đầu tiên trên máy này nhận lại, rồi xóa bản chung. */
 if(!mt&&!mc&&duoc){mt=docKho(KEY0);if(mt)try{localStorage.removeItem(KEY0)}catch(e){}}
 S=Object.assign(fresh(),ghep(mt,mc)||{});S.name=t.hoTen;S.role=S.role||VAI[t.nhom]||'xa';S.team=S.team||doiCua(t);
 try{localStorage.setItem(KU,JSON.stringify(t))}catch(e){}
 save();
}
function level(xp){let i=0;LEVELS.forEach((l,k)=>{if(xp>=l[0])i=k});const cur=LEVELS[i][0],nx=LEVELS[i+1]?LEVELS[i+1][0]:null;return{i,name:LEVELS[i][1],p:nx?Math.round((xp-cur)/(nx-cur)*100):100,nx}}
const stv=(sid,m)=>S.stars[sid+m]||0;
const totalStars=()=>Object.values(S.stars).reduce((a,b)=>a+b,0);
const nOk=()=>Object.keys(S.ok).length;
/* Mọi chặng và cả ba cấp Dễ, Vừa, Khó luôn mở để ai cũng tiếp cận được nội dung; nextNode() vẫn gợi ý thứ tự nên đi */
function isOpen(i,m){return true}
function indicators(extraStars){
 const ts=totalStars()+(extraStars||0),grp={kc:['nt','tc','nv','vb','kh'],hl:['bc','ct','gs'],ns:['ns','th']},o={grdp:Math.min(12,7+4*ts/75)};
 Object.keys(grp).forEach(k=>{let a=0,b=0;grp[k].forEach(cd=>(BYCD[cd]||[]).forEach(q=>{b++;if(S.ok[q.id])a++}));o[k]=Math.round(40+60*(b?a/b:0))});
 return o;
}
function nextNode(){for(let m=1;m<=3;m++)for(let i=0;i<STAGES.length;i++)if(isOpen(i,m)&&stv(STAGES[i].id,m)<1)return[i,m];return null}
function ensureDaily(){if(S.daily.d!==today())S.daily={d:today(),done:{}}}
function ensureWeek(){if(S.week.k!==wkey())S.week={k:wkey(),xp:0}}

/* ---------- Âm thanh (tổng hợp bằng Web Audio, không cần tệp) ---------- */
let AC=null;
function ac(){if(!S.snd)return null;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){AC=null}return AC}
function tone(f,t0,d,type,g,f2){const a=ac();if(!a)return;const t=a.currentTime+t0,o=a.createOscillator(),v=a.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g||.16,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v);v.connect(a.destination);o.start(t);o.stop(t+d+.05)}
const SFX={
 tap(){tone(620,0,.05,'triangle',.05)},
 drum(t){tone(130,t||0,.32,'sine',.5,46);tone(260,t||0,.06,'square',.05)},
 ok(){tone(587,0,.14);tone(784,.09,.14);tone(1175,.18,.26,'triangle',.13)},
 bad(){tone(196,0,.3,'sawtooth',.08,104)},
 flip(){tone(880,0,.04,'triangle',.05)},
 win(){[0,.17,.34,.42].forEach(t=>SFX.drum(t));[523,587,698,784,1047].forEach((f,i)=>tone(f,.12+i*.11,.24,'triangle',.12))}};
/* ---------- Thuyết minh bằng giọng nói ----------
   Lời đọc nằm trong data/thuyet-minh.js. Đoạn nào có tệp thu sẵn còn khớp lời (mục clip) thì phát tệp;
   chưa có thì đọc bằng giọng tiếng Việt có sẵn của thiết bị (Web Speech). Tắt âm thanh thì thuyết minh cũng tắt. */
const TMD=window.NTS_TM||null,SYN=('speechSynthesis' in window)?window.speechSynthesis:null,tmBlob={},tmHeard={};
let tmVs=[];
const tmLoadV=()=>{try{tmVs=SYN?SYN.getVoices().filter(v=>/^vi([-_]|$)/i.test(v.lang)):[]}catch(e){tmVs=[]}};
const tmVoice=()=>{if(!tmVs.length)return null;const rx=S.tmg==='nam'?/nam ?minh|male/i:/hoai ?my|hoài my|linh|female/i,sc=v=>(/natural|neural/i.test(v.name)?8:0)+(/online/i.test(v.name)?4:0)+(/google/i.test(v.name)?3:0)+(rx.test(v.name)?2:0);return tmVs.slice().sort((a,b)=>sc(b)-sc(a))[0]};
const TM={key:'',a:null,u:null,cb:null,n:0,
 on(){return !!TMD&&S.snd&&S.tm!=='off'},
 /* Giọng người đọc thật (giong[g].nguoi) luôn được ưu tiên; đoạn chưa thu mới dùng giọng máy người chơi đã chọn */
 clip(k){const m=TMD&&TMD.muc[k],c=TMD&&TMD.clip&&TMD.clip[k];if(!m||!c)return '';const ok=g=>c[g]===m.h,G=Object.keys(c),g=G.find(x=>TMD.giong[x]&&TMD.giong[x].nguoi&&ok(x))||(ok(S.tmg)?S.tmg:G.find(ok));return g?TMD.dir+g+'/'+k+'.mp3':''},
 hasClips(){return !!TMD&&Object.keys(TMD.giong).some(g=>tmCo(g)>0)},
 can(k){return !!(TMD&&TMD.muc[k])&&(!!this.clip(k)||!!tmVoice())},
 stop(){this.n++;const f=this.cb;this.cb=null;this.key='';if(this.a){try{this.a.pause()}catch(e){}this.a=null}if(SYN){try{SYN.cancel()}catch(e){}}tmUi();if(f)f(false)},
 begin(k,cb){this.stop();const id=++this.n;this.key=k;this.cb=cb||null;tmUi();return [id,ok=>{if(id!==this.n)return;this.n++;this.cb=null;this.key='';this.a=null;tmUi();if(cb)cb(ok)}]},
 play(k,cb,as){
  if(!this.on()||!this.can(k)){this.stop();if(cb)cb(false);return false}
  const [id,fin]=this.begin(as||k,cb),src=this.clip(k);
  if(!src){this.say(TMD.muc[k].doc,id,fin);return true}
  const go=u=>{if(id!==this.n)return;const a=this.el||(this.el=new Audio());a.onended=()=>fin(true);a.onerror=()=>this.say(TMD.muc[k].doc,id,fin);a.src=u;this.a=a;const pr=a.play();if(pr&&pr.catch)pr.catch(()=>fin(false))};
  if(tmBlob[src])go(tmBlob[src]);
  else if(/^https?:$/.test(location.protocol))fetch(src).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>go(tmBlob[src]=URL.createObjectURL(b))).catch(()=>{if(id===this.n)this.say(TMD.muc[k].doc,id,fin)});
  else go(src);
  return true},
 /* Đọc một đoạn văn bất kỳ bằng giọng của thiết bị (câu hỏi, giải thích) */
 text(k,t,cb){if(!this.on()||!tmVoice()){this.stop();if(cb)cb(false);return false}const [id,fin]=this.begin(k,cb);this.say(t,id,fin);return true},
 /* Chia thành câu ngắn: giọng trực tuyến của một số trình duyệt tự ngắt nếu đọc một mạch quá dài */
 say(t,id,fin){
  const v=tmVoice();if(!SYN||!v){fin(false);return}
  const parts=(String(t).match(/[^.!?;:]+[.!?;:]*/g)||[]).map(x=>x.trim()).filter(Boolean);let i=0;
  const next=()=>{if(id!==this.n)return;if(i>=parts.length){fin(true);return}const u=new SpeechSynthesisUtterance(parts[i++]);u.lang=v.lang||'vi-VN';u.voice=v;u.rate=1;u.onend=next;u.onerror=()=>fin(false);this.u=u;try{SYN.speak(u)}catch(e){fin(false)}};
  next()}};
function tmUi(){if(entered)NH.sync();document.querySelectorAll('[data-tm]').forEach(b=>{const on=TM.key===b.dataset.tm;b.setAttribute('aria-pressed',on);const l=b.querySelector('span');if(l)l.textContent=on?'Dừng thuyết minh':b.dataset.l})}
const TMV={loidau:'chao'};
const tmBtn=(k,l)=>TMD&&TMD.muc[TMV[k]||k]&&S.tm!=='off'?`<button class="tmb" data-act="tm" data-v="${k}" data-tm="${k}" data-l="${l||'Nghe thuyết minh'}" aria-pressed="${TM.key===k}">${SND(true)}<span>${TM.key===k?'Dừng thuyết minh':(l||'Nghe thuyết minh')}</span></button>`:'';
/* Tự phát một lần cho mỗi đoạn trong một phiên chơi; muốn nghe lại thì bấm nút */
/* Lời nói đầu: lời chào rồi nối sang hướng dẫn của trang Hành trình (nếu người chơi vẫn đang ở trang đó) */
function tmLoiDau(){return TM.play('chao',ok=>{if(ok&&entered&&!run&&tab==='map')TM.play('hanhtrinh',null,'loidau')},'loidau')}
/* Khi vào game: lần đầu trong ngày đọc đủ lời nói đầu, các lần sau chỉ chào ngắn */
function tmHello(){if(!TM.on())return;const t=today();if(S.hello!==t){if(tmLoiDau()){S.hello=t;save()}}else TM.play('chaolai')}
function tmAuto(k){if(TM.on()&&!tmHeard[k]&&TM.can(k)){tmHeard[k]=1;TM.play(k)}}
const tmCo=g=>TMD?Object.keys(TMD.muc).filter(k=>TMD.clip[k]&&TMD.clip[k][g]===TMD.muc[k].h).length:0;
const tmNguoi=()=>TMD?Object.keys(TMD.giong).filter(g=>TMD.giong[g].nguoi&&tmCo(g)>0):[];
const tmMay=()=>TMD?Object.keys(TMD.giong).filter(g=>!TMD.giong[g].nguoi&&tmCo(g)>0):[];
const tmStatus=()=>!TMD?'Chưa nạp được lời thuyết minh.':tmNguoi().length?tmNguoi().map(g=>'Giọng người đọc: '+TMD.giong[g].ten+(tmCo(g)<Object.keys(TMD.muc).length?' ('+tmCo(g)+'/'+Object.keys(TMD.muc).length+' đoạn; đoạn chưa thu dùng giọng máy)':'')).join('; ')+'.':TM.hasClips()?'Giọng đọc thu sẵn: '+TMD.giong[TMD.giong[S.tmg]?S.tmg:Object.keys(TMD.giong)[0]].ten+' ('+TMD.may+').':tmVs.length?'Đang dùng giọng đọc tiếng Việt của thiết bị: '+tmVoice().name+'.':'Thiết bị này chưa có giọng đọc tiếng Việt nên chưa phát được thuyết minh.';
/* Đọc câu hỏi, giải thích bằng giọng của thiết bị: đổi chữ viết tắt thành chữ đầy đủ để máy đọc xuôi tai hơn */
const TMAB=[[/HĐND/g,'Hội đồng nhân dân'],[/UBND/g,'Ủy ban nhân dân'],[/ĐBQH/g,'đại biểu Quốc hội'],[/UBTVQH\d*/g,'Ủy ban Thường vụ Quốc hội'],[/UB ?MTTQ/g,'Ủy ban Mặt trận Tổ quốc'],[/MTTQ/g,'Mặt trận Tổ quốc'],[/(\d+)\/(\d{4})\//g,'$1 năm $2 '],[/\bQH(\d+)/g,'Quốc hội khóa $1'],[/\bNQ-/g,'Nghị quyết '],[/KT-XH/g,'kinh tế, xã hội'],[/\bVBHN-VPQH\b/g,'văn bản hợp nhất của Văn phòng Quốc hội'],[/\bCT-TTg\b/g,'chỉ thị của Thủ tướng']];
const tmNorm=t=>TMAB.reduce((x,[a,b])=>x.replace(a,b),String(t));
function tmQ(){
 if(!S.tmq||!run||run.type!=='stage'||!TM.on())return;const q=run.qs[run.i];
 if(run.picked==null)TM.text('q',tmNorm(q.q+(/[.?!:]\s*$/.test(q.q)?' ':'. ')+run.ord[run.i].map((oi,k)=>'ABCD'[k]+'. '+q.a[oi]).join('. ')));
 else TM.text('q',tmNorm((run.picked===0?'Chính xác. ':'Chưa đúng. ')+q.why));
}
if(SYN){tmLoadV();try{SYN.addEventListener('voiceschanged',()=>{tmLoadV();if(tab==='me'&&!run)render()})}catch(e){}}
/* ---------- Nhạc nền ----------
   Một tệp nhạc lặp lại (assets/audio/nhac-nen.mp3: tự soạn, tổng hợp bằng tools/tao_nhac_nen.py). Chỉ bắt đầu sau lần chạm ở màn chào,
   nhỏ lại khi có thuyết minh hoặc đang trả lời câu hỏi, tắt hẳn khi thi thử, ở Đấu trường, khi xem phim và khi rời trang. */
let entered=false;
/* Danh sách nhạc nền (bản đầu là mặc định); người chơi chọn ở tab Hồ sơ, lưu ở S.nhacK */
const NHDS=TMD&&TMD.nhacDs&&TMD.nhacDs.length?TMD.nhacDs:(TMD&&TMD.nhac?[{k:'0',tep:TMD.nhac,ten:TMD.nhacTen,nhan:TMD.nhacTen,moTa:TMD.nhacMoTa}]:[]);
const nhChon=()=>NHDS.find(x=>x.k===S.nhacK)||NHDS[0]||null;
const NH={src:NHDS.length?NHDS[0].tep:'',cur:null,hong:{},buf:null,node:null,g:null,el:null,busy:false,t0:0,off:0,
 pick(){const c=nhChon(),u=c&&!this.hong[c.tep]?c.tep:'';if(u===this.cur)return;this.stop();if(this.el){try{this.el.pause()}catch(e){}this.el=null}this.buf=null;this.off=0;this.busy=false;this.cur=u;this.src=u},
 factor(){const rt=run&&ov.classList.contains('on')?run.type:'',c=nhChon();if(/^(exam|arena)$/.test(rt))return 0;
  /* bài hát có lời: tắt hẳn khi đang thuyết minh hay kể chuyện để hai giọng không đè nhau */
  if(c&&c.coLoi&&(TM.key||rt==='kc'))return 0;if(rt==='kc')return .3;return (/^(stage|tq|qt|mem|pic|bmq)$/.test(rt)?.45:1)*(TM.key?.3:1)},
 want(){return !!this.src&&entered&&S.snd&&S.music!==false&&!document.hidden&&!$('#cine').classList.contains('on')&&this.factor()>0},
 sync(){
  this.pick();
  if(!this.want()){this.stop();return}
  const lv=.5*this.factor();
  if(!/^https?:$/.test(location.protocol)){ /* mở bằng tệp: không tải được dữ liệu để giải mã, dùng thẻ audio */
   if(!this.el){this.el=new Audio(this.src);this.el.loop=true}
   this.el.volume=lv;if(this.el.paused){const pr=this.el.play();if(pr&&pr.catch)pr.catch(()=>{})}return}
  const a=ac();if(!a)return;
  if(!this.buf){if(this.busy)return;this.busy=true;const u=this.src;fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>a.decodeAudioData(b,ok,no))).then(b=>{if(u!==this.cur)return;this.buf=b;this.busy=false;this.sync()}).catch(()=>{if(u!==this.cur)return;this.busy=false;this.hong[u]=1;this.src=''});return}
  if(!this.node){const n=a.createBufferSource(),g=a.createGain();n.buffer=this.buf;n.loop=true;g.gain.value=.0001;n.connect(g);g.connect(a.destination);n.start(0,this.off%this.buf.duration);this.t0=a.currentTime;this.node=n;this.g=g}
  const t=a.currentTime;this.g.gain.cancelScheduledValues(t);this.g.gain.setValueAtTime(Math.max(.0001,this.g.gain.value),t);this.g.gain.linearRampToValueAtTime(lv,t+.9)},
 stop(){
  if(this.el&&!this.el.paused)this.el.pause();
  if(!this.node)return;const a=AC,n=this.node,g=this.g;this.node=null;this.g=null;if(!a)return;
  this.off+=a.currentTime-this.t0;const t=a.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(Math.max(.0001,g.gain.value),t);g.gain.linearRampToValueAtTime(.0001,t+.5);try{n.stop(t+.55)}catch(e){}}};
/* ---------- Chuyện kể dọc sông Mã ----------
   Một câu chuyện lịch sử kể liền mạch (data/thuyet-minh.json, mục "chuyen"): hết đoạn này tự sang đoạn sau, ống kính 3D ghé chặng
   mà đoạn đang nhắc tới. Có tiếng thì đọc, tắt tiếng thì chữ tự chạy theo tốc độ đọc. run={type:'kc',i,on,tok,held,done}. */
const KCD=TMD&&TMD.chuyen&&TMD.chuyen.doan&&TMD.chuyen.doan.length?TMD.chuyen.doan:null,KCC=[];
let KCW=0,kcT=0,kcF=0,kcWL=null,kcWP=false;
if(KCD)KCD.forEach((d,i)=>{d.w=d.loi.split(/\s+/).length;KCW+=d.w;if(d.ch||!i)KCC.push({t:d.ch||TMD.chuyen.ten,a:i,b:i,st:d.st});else KCC[KCC.length-1].b=i;d.c=KCC.length-1});
const PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7z M13 5h4v14h-4z" fill="currentColor"/></svg>';
const kcMin=w=>Math.max(1,Math.round(w/3.7/60)); /* giọng thu sẵn đọc khoảng 3,5 đến 3,9 tiếng mỗi giây */
const kcPlace=st=>st>=0?STAGES[st].n:'Dọc sông Mã';
const kcBtn=(i,l,cls)=>KCD?`<button class="tmb ${cls||''}" data-act="kc" data-v="${i}">${PLAY}<span>${l}</span></button>`:'';
const kcSt=i=>{const k=KCD?KCD.findIndex(d=>d.st===i):-1;return k<0?'':kcBtn(k,'Nghe chuyện kể về nơi này')};
function kcOpen(i){if(!KCD)return;stopRun();run={type:'kc',i:Math.max(0,Math.min(KCD.length-1,+i||0)),on:true,tok:0,held:false,done:false,fly:0};openOv();$('#ovb').scrollTop=0;kcScroll(true);kcPlay()}
/* Giữ màn hình sáng trong lúc kể (nếu trình duyệt hỗ trợ) */
function kcLock(on){try{if(on){if(!kcWL&&!kcWP&&navigator.wakeLock&&!document.hidden){kcWP=true;navigator.wakeLock.request('screen').then(l=>{kcWP=false;kcWL=l;l.addEventListener('release',()=>{if(kcWL===l)kcWL=null});if(!run||run.type!=='kc'||!run.on)kcLock(false)}).catch(()=>{kcWP=false})}}else if(kcWL){const l=kcWL;kcWL=null;l.release().catch(()=>{})}}catch(e){}}
function kcFly(){clearInterval(kcF);const r=run;if(!g3||!r||r.type!=='kc'||KCD[r.i].st>=0)return;kcF=setInterval(()=>{if(run!==r||KCD[r.i].st>=0){clearInterval(kcF);return}if(r.on){r.fly=Math.min(1,(r.fly||0)+.004);G3.flyTo(r.fly)}},250)}
function kcScroll(now){const e=document.querySelector('#ovb .kcp.on');if(e)e.scrollIntoView({block:'center',behavior:now||RM?'auto':'smooth'})}
function kcBarHtml(){
 const r=run,d=KCD[r.i],rem=KCD.slice(r.i).reduce((a,x)=>a+x.w,0),voice=TM.on()&&TM.can(d.k);
 return `<div class="kcpg" role="progressbar" aria-label="Tiến độ câu chuyện" aria-valuemin="0" aria-valuemax="${KCD.length}" aria-valuenow="${r.done?KCD.length:r.i+1}"><i style="width:${Math.round((r.done?KCD.length:r.i+.5)/KCD.length*100)}%"></i></div>
 <div class="kcbt"><button class="hnav" data-act="kc-ch" data-v="-1" aria-label="Về đầu chương, chương trước" ${r.i?'':'disabled'}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
 <button class="btn" data-act="kc-tog">${r.on?PAUSE+'Tạm dừng':PLAY+(r.done?'Nghe lại từ đầu':'Nghe tiếp')}</button>
 <button class="hnav" data-act="kc-ch" data-v="1" aria-label="Sang chương sau" ${d.c<KCC.length-1?'':'disabled'}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
 <div class="kcst">${r.done?'Đã hết câu chuyện.':`Đoạn ${r.i+1}/${KCD.length} · còn khoảng ${kcMin(rem)} phút`}${voice?'':(TM.on()?' · thiết bị chưa có giọng đọc, chữ tự chạy':` · đang tắt tiếng, chữ tự chạy <button data-act="kc-snd">Bật tiếng</button>`)}</div>`;
}
function kcBar(){const e=$('#kcbar');if(e&&run&&run.type==='kc')e.innerHTML=kcBarHtml()}
function kcLight(){const r=run;document.querySelectorAll('#ovb .kcp').forEach(e=>{const i=+e.dataset.v;e.className='kcp'+(i===r.i?' on':i<r.i?' past':'')});kcBar();kcScroll()}
/* Vẽ lại sau khi đổi đoạn: sang chương khác hoặc chặng khác thì vẽ cả màn (đổi ảnh, góc máy), còn không chỉ đổi chỗ tô sáng */
function kcShow(o,full){const r=run,n=KCD[r.i];if(full||n.c!==o.c||n.st!==o.st){renderOv();if(r.i===KCC[n.c].a)$('#ovb').scrollTop=0;else kcScroll(true)}else kcLight()}
function kcPlay(){
 const r=run;if(!r||r.type!=='kc')return;clearTimeout(kcT);r.on=true;r.done=false;r.held=false;r.auto=false;const tok=++r.tok,i=r.i,d=KCD[i];
 if(S.kc!==i){S.kc=i;save()}
 const live=()=>run===r&&r.tok===tok&&r.on;
 const nx=()=>{if(!live())return;if(i>=KCD.length-1){r.on=false;r.done=true;S.kc=0;save();kcLock(false);renderOv();toEnd();return}r.i=i+1;kcShow(d);kcPlay()};
 const quiet=()=>{if(live())kcT=setTimeout(nx,Math.max(4500,d.w*330))};
 kcLock(true);kcFly();TM.play(d.k,ok=>ok?nx():quiet(),'kc');kcBar();
}
function kcPause(auto){const r=run;if(!r||r.type!=='kc'||!r.on)return;r.on=false;r.auto=!!auto;clearTimeout(kcT);if(TM.key==='kc'&&TM.a&&!TM.a.paused&&!TM.a.ended){try{TM.a.pause();r.held=true}catch(e){}}if(!r.held)TM.stop();kcLock(false);kcBar()}
function kcResume(){
 const r=run;if(!r||r.type!=='kc'||r.on)return;
 if(r.done){kcJump(0);return}
 if(r.held&&TM.key==='kc'&&TM.a){r.held=false;r.auto=false;r.on=true;kcLock(true);const p=TM.a.play();if(p&&p.catch)p.catch(()=>{});kcBar();return}
 kcPlay();
}
function kcJump(i){const r=run;if(!r||r.type!=='kc')return;const o=KCD[r.i],was=r.done;r.i=Math.max(0,Math.min(KCD.length-1,+i||0));r.done=false;r.on=true;kcShow(o,was);kcPlay()}
document.addEventListener('visibilitychange',()=>{const kc=run&&run.type==='kc';if(document.hidden){if(kc)kcPause(true);else TM.stop()}else if(kc&&run.auto&&!run.on)kcResume();NH.sync()});
function burst(n){
 if(RM)return;const fx=$('#fx');let h='';
 for(let i=0;i<(n||9);i++){const a=Math.random()*360,d=90+Math.random()*130,x=Math.cos(a*Math.PI/180)*d,y=Math.sin(a*Math.PI/180)*d;h+=`<svg viewBox="-22 -10 42 20" style="--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px;--a:${a.toFixed(0)}deg;animation-delay:${(Math.random()*.12).toFixed(2)}s"><path d="${BIRD}" fill="#f5d98f" stroke="#f5d98f" stroke-width="1.2" stroke-linecap="round"/></svg>`}
 const w=document.createElement('div');w.innerHTML=h;fx.appendChild(w);setTimeout(()=>w.remove(),1500);
}

/* ---------- Thông báo ---------- */
const tq=[];let tbusy=false;
function toast(m){tq.push(m);if(!tbusy)nextToast()}
function nextToast(){const m=tq.shift();const el=$('#toast');if(!m){tbusy=false;return}tbusy=true;el.textContent=m;el.classList.add('on');setTimeout(()=>{el.classList.remove('on');setTimeout(nextToast,260)},1700)}
function addXP(n){if(n<=0)return;ensureWeek();const b=level(S.xp).i;S.xp+=n;S.week.xp+=n;const a=level(S.xp).i;if(a>b){toast('Lên cấp: '+LEVELS[a][1]);SFX.win()}save();renderTop()}
function award(id){if(S.badges.includes(id))return;const b=BADGES.find(x=>x.id===id);if(!b)return;S.badges.push(id);toast('Huy hiệu mới: '+b.n);save()}
function touchStreak(){const t=today();if(S.last===t)return;S.streak=S.last===yday()?S.streak+1:1;S.last=t;if(S.streak>=3)award('chuyencan');save();renderTop()}
function daily(id){ensureDaily();if(S.daily.done[id])return;S.daily.done[id]=true;const t=DAILY.find(x=>x.id===id);toast('Xong nhiệm vụ: +'+t.xp+' XP');addXP(t.xp)}
function mark(q,ok){S.answered++;if(ok){S.correct++;S.ok[q.id]=1;delete S.wr[q.id];if(nOk()>=100)award('tramcau')}else if(!S.ok[q.id])S.wr[q.id]=1}

/* ---------- Khung chính ---------- */
function renderTop(){
 const L=level(S.xp);
 $('#top').innerHTML=`${av(S.role||'xa',42)}<div class="who"><div class="nm">${esc(S.name||'Khách tham quan')}</div><div class="lvl">${L.name}, ${fmt(S.xp)} XP</div><div class="xpbar" title="${L.nx?'Còn '+fmt(L.nx-S.xp)+' XP lên cấp':'Cấp cao nhất'}"><i style="width:${L.p}%"></i></div></div><div class="streak" title="Chuỗi ngày học">${FLAME}<span>${S.streak}</span></div><button class="ib" data-act="snd" aria-label="${S.snd?'Tắt âm thanh':'Bật âm thanh'}" aria-pressed="${S.snd}">${SND(S.snd)}</button>`;
}
function renderNav(){$('#nav').className='bot'+(NAV.length>5?' n6':'');$('#nav').innerHTML=NAV.map(([id,n,ic])=>`<button data-act="tab" data-v="${id}" ${tab===id?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>${n}</button>`).join('')}
function render(){
 if(heroT){clearInterval(heroT);heroT=null}
 setWide();renderTop();renderNav();const m=$('#main');m.innerHTML=({map:tabMap,arena:tabArena,mini:tabMini,bm:tabBm,disan:tabDisan,me:tabMe})[tab]();bindMe();sync3d();NH.sync();
 if(tab==='map'&&!g3&&!RM&&HERO.length>1){heroT=setInterval(()=>{const ps=document.querySelectorAll('.hero img.ph');if(!ps.length)return;ps[heroI%ps.length].classList.remove('on');heroI=(heroI+1)%ps.length;ps[heroI].classList.add('on');const c=$('#hcap');if(c)c.textContent=hcap(HERO[heroI])},6000)}
}
const hcap=s=>(CRED[s.img]&&CRED[s.img].cap)||s.cap;
let HERO=['thanhho','samson','puluong','hacthanh','lamkinh','batrieu'].filter(k=>CRED[k]).map(k=>STAGES.find(s=>s.img===k));

function indCard(ind){
 const pos=g=>Math.max(0,Math.min(100,(g-6)/6*100));
 return `<div class="card"><div class="indtop"><div><div class="lab">Chỉ số số hóa của cơ quan ảo</div><div class="big">${pct(ind.grdp)}</div></div><div class="goal">Mục tiêu năm<b>11%</b></div></div>
 <div class="track"><i style="width:${pos(ind.grdp)}%"></i><b class="ten" style="left:${pos(10)}%"></b><b style="left:${pos(11)}%"></b></div>
 <div class="scale"><span style="left:0">6%</span><span style="left:${pos(10)}%">10%</span><span style="left:100%">12%</span></div>
 <div class="rows">${[['kc','Kỷ cương pháp luật'],['hl','Hài lòng cử tri'],['ns','Ngân sách, phát triển']].map(([k,n])=>`<div class="row"><span>${n}</span><div class="bar"><i style="width:${ind[k]}%"></i></div><b>${ind[k]}</b></div>`).join('')}</div>
 <p class="hint">Mỗi ngôi sao giành được giúp cơ quan ảo số hóa thêm. Đưa chỉ số chạm vạch đỏ 11% để nhận huy hiệu Vượt đích.</p></div>`;
}
function riverSVG(){
 const n=STAGES.length,H=n*130;let d='';
 for(let i=0;i<n;i++){const x=i%2?86:14,y=i*130+58;if(!i)d=`M${x},${y}`;else{const px=(i-1)%2?86:14,py=(i-1)*130+58;d+=` C${px},${py+70} ${x},${y-70} ${x},${y}`}}
 return `<svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="rv" d="${d}"/><path class="rw" d="${d}"/></svg>`;
}
function tabMap(){
 ensureDaily();const ind=indicators(),nx=nextNode();
 const st=(s,i)=>{const un=isOpen(i,1),cur=nx&&nx[0]===i;
  const pills=[1,2,3].map(m=>{const o=isOpen(i,m),v=stv(s.id,m);return `<span class="pill ${v?'on':''}">${LV[m-1]} ${o?[0,1,2].map(k=>star(k<v)).join(''):LOCK}</span>`}).join('');
  return `<button class="st ${i%2?'r':''} ${un?'':'lock'} ${cur?'cur':''}" data-act="stage" data-v="${i}" aria-label="Chặng ${i+1}: ${s.n}, ${s.t}${un?'':' (chưa mở)'}"><span class="med">${pic(s.img)}<span class="no">${i+1}</span></span><span class="stc"><span class="eb">${s.t}</span><h3>${s.n}</h3><span class="lv">${pills}</span></span></button>`};
 return `${g3?(wide?`<div class="pad" style="padding-top:16px"><h1>Hành trình</h1><p class="sub">Kéo ngang sa bàn hoặc chạm vào di tích để chọn chặng, rồi bấm Vào chặng.</p></div>`:`<div class="hero h3d" id="hero3d"></div>`):`<div class="hero">${HERO.length?HERO.map((s,i)=>`<img class="ph ${i===heroI%HERO.length?'on':''}" src="${img(s.img)}" alt="${i===0?esc(s.cap):''}">`).join(''):art('hamrong','ph on')}
 <svg class="sun" viewBox="0 0 200 200" aria-hidden="true">${drum(100,100,96,true)}</svg>
 ${HERO.length?`<span class="cap" id="hcap">${hcap(HERO[heroI%HERO.length])}</span>`:''}<span class="voi">${voi(84)}</span>
 <div class="tt"><h1>Nghị trường số</h1><p>Hành trình công chức số: tin học, chuyển đổi số, AI</p></div></div>`}
 <div class="cta pad">${nx?`<button class="btn" data-act="play" data-v="${nx[0]}-${nx[1]}">${PLAY}Chơi tiếp: ${STAGES[nx[0]].n}</button>`:`<button class="btn" data-act="tab" data-v="arena">Vào Đấu trường</button>`}<button class="btn ghost" data-act="cine">${PLAY}Phim giới thiệu</button></div>
 ${KCD||tmBtn('loidau')?`<div class="pad kcrow" style="margin-top:-6px">${kcBtn('',(S.kc?'Nghe tiếp chuyện kể':'Nghe chuyện kể dọc sông Mã')+' <small>· '+kcMin(KCW)+' phút</small>','kcb')}${tmBtn('loidau','Nghe lời nói đầu')}</div>`:''}
 ${thiThu()}
 <div class="facts pad"><div class="stat"><b>${fmt(NQ)}</b><span>Câu hỏi</span></div><div class="stat"><b>10</b><span>Chặng di sản</span></div><div class="stat"><b>${totalStars()}/90</b><span>Sao đã đạt</span></div></div>
 <section class="sec"><h2>Cơ quan số của bạn</h2>${indCard(ind)}</section>
 <section class="sec"><h2>Nhiệm vụ hôm nay</h2><div class="card">${DAILY.map(t=>{const d=S.daily.done[t.id];return `<div class="dl ${d?'done':''}"><i>${d?CHECK:''}</i><span>${t.n}</span><b>+${t.xp} XP</b></div>`}).join('')}</div></section>
 <section class="sec"><h2>Dọc dòng sông Mã</h2><p class="sub" style="margin:-4px 0 14px">Mười chặng, mỗi chặng ba cấp độ: Dễ, Vừa, Khó, đều mở sẵn, chọn chặng và cấp nào cũng được. Đúng từ ${PASS}/${RUN} câu để vượt cấp.</p><div class="jmap">${riverSVG()}${STAGES.map(st).join('')}</div></section>`;
}
const thiThu=()=>`<section class="sec"><div class="thithu" id="thiThu"><div class="tk">Phần thi chính</div><h2>Thi thử <b>${EXN} câu</b></h2><p>${EXP} phút, đủ ${Object.keys(CHUDE).length} chủ đề, 4 mức khó. Đề ưu tiên câu hỏi gắn với công việc của bạn: ${esc(TK?TK.chucVu:'')}. Nộp bài là xếp Mức 1 đến Mức 4, kết quả lưu vào tài khoản.</p>
 <div class="ts"><span>Cao nhất<b>${S.mucBest?'Mức '+S.mucBest:'Chưa có'}</b></span><span>Số lần thi<b>${S.exams}</b></span></div><button class="btn full" data-act="exam-start">${PLAY}Vào thi thử</button></div></section>`;
function tabArena(){
 ensureWeek();
 const rows=TEAMS.map(t=>({...t,p:t.p+(t.id===S.team?S.week.xp:0),me:t.id===S.team})).sort((a,b)=>b.p-a.p);const mx=rows[0].p;
 const pool=arenaLv?BANK.filter(q=>q.m===arenaLv).length:NQ,nw=wrongQs().length;
 return `<div class="pad" style="padding-top:16px"><h1>Thi đấu</h1><p class="sub">Thi thử xếp mức trình độ và Đấu trường tốc độ.</p></div>
 ${thiThu()}
 <section class="sec card"><div class="game"><div class="arena-art" style="width:72px;margin:0"><svg viewBox="0 0 200 200" aria-hidden="true">${drum(100,100,96,true)}<circle cx="100" cy="100" r="46" fill="#0c2421" stroke="#f5d98f" stroke-width="3"/></svg><div style="font-size:22px">60</div></div><div><h3>Đấu trường 60 giây</h3><p>Trả lời nhanh, giữ chuỗi đúng để nhân điểm: chuỗi 3 nhân 1,5; chuỗi 5 nhân 2.</p></div></div>
 <div class="seg" role="group" aria-label="Chọn cấp độ câu hỏi">${['Tất cả'].concat(LV).map((n,i)=>`<button data-act="alv" data-v="${i}" aria-pressed="${arenaLv===i}">${n}</button>`).join('')}</div>
 <div class="stats mt"><div class="stat"><b>${fmt(S.arenaBest)}</b><span>Kỷ lục</span></div><div class="stat"><b>${S.arenaPlays}</b><span>Lượt chơi</span></div><div class="stat"><b>${fmt(pool)}</b><span>Câu trong kho</span></div></div>
 <button class="btn full mt" data-act="arena-start">${PLAY}Bắt đầu 60 giây</button></section>
 <section class="sec card"><div class="game"><div class="gm"><svg viewBox="0 0 24 24" aria-hidden="true">${GLY.book}</svg></div><div><h3>Ôn câu sai</h3><p>Luyện lại tối đa 10 câu bạn từng trả lời sai, kèm giải thích và căn cứ. Trả lời đúng thì câu rời khỏi sổ.</p><div class="lab">Trong sổ: ${nw} câu</div></div></div><button class="btn full mt" data-act="prac-start" ${nw?'':'disabled'}>${nw?'Ôn ngay':'Sổ câu sai đang trống'}</button></section>
 <section class="sec"><h2>Bảng xếp hạng tuần</h2><div class="card"><div class="rk">${rows.map((r,i)=>`<div class="rr ${r.me?'me':''}"><span class="pos">${i+1}</span><div><div class="n">${r.n}${r.me?' (đội của bạn)':''}</div><div class="bar"><i style="width:${Math.round(r.p/mx*100)}%"></i></div></div><span class="p">${fmt(r.p)}</span></div>`).join('')}</div></div>
 <p class="hint">Điểm các đội là dữ liệu minh họa; bản chính thức sẽ đồng bộ điểm từ máy chủ của cơ quan. Tuần này bạn góp ${fmt(S.week.xp)} XP.</p></section>`;
}
function tabMini(){
 return `<div class="pad" style="padding-top:16px"><h1>Trò chơi</h1><p class="sub">Mỗi lượt chỉ 2 đến 3 phút.</p></div>
 <section class="sec card game"><div class="gm"><svg viewBox="0 0 24 24" aria-hidden="true">${GLY.bins}</svg></div><div><h3>Việc này thuộc lĩnh vực nào?</h3><p>Đưa 8 việc (rút từ kho ${CARDS.length} thẻ) về đúng lĩnh vực: tin học văn phòng, chuyển đổi số, an toàn thông tin hay trí tuệ nhân tạo.</p><div class="lab">Kỷ lục: ${S.tqBest}/8</div><button class="btn sm mt" data-act="tq-start">Chơi ngay</button></div></section>
 <section class="sec card game"><div class="gm"><svg viewBox="0 0 24 24" aria-hidden="true">${GLY.steps}</svg></div><div><h3>Xếp đúng quy trình</h3><p>Chạm các bước theo đúng thứ tự. Càng ít bước sai, càng nhiều XP.</p><div class="row2">${PROCS.map((p,i)=>`<button class="btn sm ghost" data-act="qt-start" data-v="${i}">${p.n}</button>`).join('')}</div><div class="lab mt">${(n=>n?'Đã chơi '+n+'/'+PROCS.length+' quy trình, '+PROCS.filter((p,i)=>S.qtBest[i]===0).length+' quy trình không sai bước nào':'Chưa có lượt chơi')(PROCS.filter((p,i)=>S.qtBest[i]!=null).length)}</div></div></section>
 ${BM?bmGameCard():''}
 <section class="sec card game"><div class="gm"><svg viewBox="0 0 24 24" aria-hidden="true">${GLY.cards}</svg></div><div><h3>Lật thẻ di sản</h3><p>Tìm 6 cặp tranh di tích, thắng cảnh xứ Thanh. Lật càng ít lượt càng giỏi.</p><div class="lab">${S.memBest?'Ít lượt nhất: '+S.memBest:'Chưa có lượt chơi'}</div><button class="btn sm mt" data-act="mem-start">Chơi ngay</button></div></section>
 ${GAL.filter(g=>!g.nq).length>=8?`<section class="sec card game"><div class="gm"><svg viewBox="0 0 24 24" aria-hidden="true">${GLY.img}</svg></div><div><h3>Ảnh này ở đâu?</h3><p>Nhìn ảnh tư liệu thật, đoán đúng địa danh xứ Thanh. 8 ảnh mỗi lượt.</p><div class="lab">${S.picBest?'Kỷ lục: '+S.picBest+'/8':'Chưa có lượt chơi'}</div><button class="btn sm mt" data-act="pic-start">Chơi ngay</button></div></section>`:''}`;
}
function figure(s){const L=galOf(s.img);if(!L.length)return '';return `<h3 style="margin-top:20px">Ảnh tư liệu <span class="lab">(${L.length} ảnh, chạm để xem lớn)</span></h3><div class="strip">${L.map(([g,i])=>`<button data-act="photo" data-v="${i}" data-l="${s.img}" aria-label="Xem ảnh: ${esc(g.cap)}"><img src="${g.th}" alt="" loading="lazy"><span>${esc(g.cap)}</span></button>`).join('')}</div>`}
const GTABS=[['all','Tất cả']].concat(STAGES.map(s=>[s.img,s.n]),[['th','Xứ Thanh']]);
function openLb(i,l){const key=l==='grid'?galF:(l||'all');lbList=key==='all'?GAL.map((g,k)=>k):galOf(key).map(x=>x[1]);lbI=Math.max(0,lbList.indexOf(+i));renderLb();$('#lb').classList.add('on')}
function renderLb(){const g=GAL[lbList[lbI]];if(!g)return;$('#lb').innerHTML=`<div class="lbh"><button class="x" data-act="lb-close" aria-label="Đóng">${XI}</button><div class="t">${esc(g.pl)}</div><div class="lab">${lbI+1}/${lbList.length}</div></div><div class="lbi"><img src="${g.src}" alt="${esc(g.cap)}">${lbList.length>1?`<button class="lbn p" data-act="lb-go" data-v="-1" aria-label="Ảnh trước"><svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button class="lbn n" data-act="lb-go" data-v="1" aria-label="Ảnh sau"><svg class="ic" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>`:''}</div><div class="lbc">${esc(g.cap)}<small>Ảnh: ${esc(g.author)} · ${esc(g.lic)} · <a href="${esc(g.page)}" target="_blank" rel="noopener">Wikimedia Commons</a></small></div>`}
function lbGo(d){if(!lbList.length)return;lbI=(lbI+(+d)+lbList.length)%lbList.length;renderLb()}
function closeLb(){$('#lb').classList.remove('on');$('#lb').innerHTML='';lbI=-1}
function tabDisan(){
 return `<div class="pad" style="padding-top:16px"><h1>Thẻ di sản</h1><p class="sub">Vượt cấp Dễ của mỗi chặng để mở một thẻ. Đã sưu tầm ${S.cards.length}/10.</p></div>
 <section class="sec"><div class="hgrid">${STAGES.map((s,i)=>{const has=S.cards.includes(s.id);return `<button class="hc ${has?'':'lock'}" data-act="card" data-v="${i}" aria-label="${s.n}${has?'':' (chưa mở)'}">${pic(s.img)}${has?'':`<span class="lk">${LOCK}</span>`}<span class="cp"><b>${s.n}</b><span>${has?s.cap:'Chặng '+(i+1)+': '+s.t}</span></span></button>`}).join('')}</div></section>
 ${GAL.length?`<section class="sec"><h2>Thư viện ảnh xứ Thanh</h2><p class="sub" style="margin:-4px 0 0">${GAL.length} ảnh tư liệu từ Wikimedia Commons, kèm tác giả và giấy phép. Chạm vào ảnh để xem lớn.</p>
 <div class="chips2" role="group" aria-label="Lọc ảnh theo địa danh">${GTABS.filter(([k])=>k==='all'||galOf(k).length).map(([k,n])=>`<button data-act="galf" data-v="${k}" aria-pressed="${galF===k}">${n}</button>`).join('')}</div>
 <div class="pgrid">${(galF==='all'?GAL.map((g,i)=>[g,i]):galOf(galF)).map(([g,i])=>`<button data-act="photo" data-v="${i}" data-l="grid" aria-label="Xem ảnh: ${esc(g.cap)}"><img src="${g.th}" alt="" loading="lazy"></button>`).join('')}</div></section>`:''}`;
}
function tabMe(){
 const L=level(S.xp),r=ROLES.find(x=>x.id===S.role),tm=TEAMS.find(x=>x.id===S.team);
 return `<div class="pad" style="padding-top:16px"><h1>Hồ sơ của bạn</h1></div>
 <section class="sec card"><div class="prof">${av(S.role||'xa',92)}<div><h3>${esc(S.name||'Khách tham quan')}</h3><div class="tp">${r?r.n:'Chưa chọn nhân vật'}</div><div class="tp">${tm?tm.n:''}</div><div class="lvl mt">${L.name}</div><div class="xpbar" style="margin-top:4px;background:#0a211e"><i style="width:${L.p}%"></i></div></div></div>
 <p class="hint" id="tkTin">Tài khoản <b>${esc(TK?TK.u:'')}</b>${TK?' · '+esc(TK.chucVu):''}. ${guiLoi?(TK.het?'Phiên đăng nhập đã hết hạn: đăng xuất rồi đăng nhập lại để lưu tiến trình lên máy chủ.':'Chưa gửi được tiến trình lên máy chủ, sẽ tự gửi lại khi có mạng.'):'Tiến trình được lưu trên máy chủ, đăng nhập ở máy khác vẫn học tiếp được.'}</p>
 <div class="row2"><button class="btn sm ghost" data-act="onb-open">Đổi nhân vật hoặc đội</button><button class="btn sm ghost" data-act="dx">Đăng xuất</button></div>${TK&&TK.macDinh?'<p class="hint">Bạn đang dùng mật khẩu mặc định. <a href="/#/kiemtra" target="_blank" rel="noopener" style="color:var(--gold2)">Đổi mật khẩu tại phân hệ Kiểm tra trình độ</a>.</p>':''}</section>
 <section class="sec"><h2>Thống kê</h2><div class="stats"><div class="stat"><b>${nOk()}/${NQ}</b><span>Câu đã nắm</span></div><div class="stat"><b>${S.answered?Math.round(S.correct/S.answered*100):0}%</b><span>Tỷ lệ đúng</span></div><div class="stat"><b>${S.streak}</b><span>Ngày liên tiếp</span></div></div></section>
 <section class="sec"><h2>Huy hiệu ${S.badges.length}/${BADGES.length}</h2><div class="card bdg">${BADGES.map(b=>`<div class="bd ${S.badges.includes(b.id)?'':'off'}" title="${b.d}"><div class="m">${b.ico?`<svg viewBox="0 0 48 48" style="stroke:none">${ICON[b.ico]}</svg>`:`<svg viewBox="0 0 24 24">${GLY[b.g]}</svg>`}</div><span>${b.n}</span></div>`).join('')}</div></section>
 <section class="sec"><h2>Tùy chọn</h2><div class="card">
 <div class="sw"><div>Âm thanh trống hội<small>Tiếng trống, tiếng chuông khi trả lời. Tắt mục này thì thuyết minh cũng tắt.</small></div><button class="tog" role="switch" aria-checked="${S.snd}" data-act="snd" aria-label="Âm thanh"></button></div>
 <div class="sw"><div>Thuyết minh bằng giọng nói<small>Lời chào, chuyện kể dọc sông Mã, lời dẫn từng chặng di sản, lời báo kết quả. ${tmStatus()}</small></div><button class="tog" role="switch" aria-checked="${S.tm!=='off'}" data-act="tm-tog" aria-label="Thuyết minh bằng giọng nói"></button></div>
 ${TMD&&S.tm!=='off'&&tmMay().length>1&&tmNguoi().every(g=>tmCo(g)<Object.keys(TMD.muc).length)?`<div class="seg g2" role="group" aria-label="Chọn giọng thuyết minh" style="margin:0 0 12px">${tmMay().map(g=>`<button data-act="tm-g" data-v="${g}" aria-pressed="${S.tmg===g}">${esc(TMD.giong[g].nhan)}</button>`).join('')}</div>`:''}
 ${NHDS.length?`<div class="sw"><div>Nhạc nền<small>${esc((nhChon()||{}).ten||'Nhạc nền')}. Nhỏ lại khi có thuyết minh và khi trả lời câu hỏi; tắt khi thi thử và ở Đấu trường.</small></div><button class="tog" role="switch" aria-checked="${S.music!==false}" data-act="nhac" aria-label="Nhạc nền"></button></div>
 ${NHDS.length>1&&S.music!==false?`<div class="seg g2" role="group" aria-label="Chọn nhạc nền" style="margin:0 0 12px">${NHDS.map(x=>`<button data-act="nhac-k" data-v="${esc(x.k)}" aria-pressed="${(nhChon()||{}).k===x.k}">${esc(x.nhan||x.ten)}</button>`).join('')}</div>`:''}`:''}
 <div class="sw"><div>Đọc câu hỏi và giải thích<small>Ở Hành trình và Ôn câu sai. Dùng giọng đọc tiếng Việt của thiết bị nên chất lượng tùy máy; văn bản có nhiều số hiệu có thể đọc chưa trôi chảy.</small></div><button class="tog" role="switch" aria-checked="${!!S.tmq}" data-act="tm-q" aria-label="Đọc câu hỏi và giải thích"></button></div>
 <div class="sw" style="display:block"><div>Đồ họa<small>${g3?'Đang chạy 3D ('+(G3.quality()==='low'?'tiết kiệm':'chất lượng cao')+').':S.gfx==='off'?'Đang dùng giao diện 2D.':'Máy này chưa chạy được 3D, game đang dùng giao diện 2D.'} Máy yếu nên chọn 3D tiết kiệm hoặc 2D.</small></div><div class="seg g4" role="group" aria-label="Chế độ đồ họa">${[['auto','Tự động'],['high','3D cao'],['low','3D nhẹ'],['off','2D']].map(([k,n])=>`<button data-act="gfx" data-v="${k}" aria-pressed="${(S.gfx||'auto')===k}">${n}</button>`).join('')}</div></div>
 </div><div class="btns mt"><button class="btn ghost full" data-act="credits">Tác giả, nguồn câu hỏi và nguồn ảnh</button>
 <div class="row2"><button class="btn ghost" data-act="backup">Sao lưu tiến trình</button><button class="btn ghost" data-act="restore">Khôi phục</button></div><input type="file" id="rsf" accept="application/json,.json" hidden>
 ${confirmReset?`<div class="card"><p style="margin:0 0 10px">Xóa toàn bộ XP, huy hiệu và tiến trình của tài khoản này? Kết quả các bài thi thử đã nộp vẫn giữ.</p><div class="row2"><button class="btn red" data-act="reset-yes">Xóa tiến trình</button><button class="btn ghost" data-act="reset-no">Giữ lại</button></div></div>`:`<button class="btn ghost full" data-act="reset">Chơi lại từ đầu</button>`}</div></section>
 <p class="note tacgia">Nghị trường số – Hành trình công chức số<br>Tác giả: Hà Ngọc Sơn, Phó Chánh Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa</p>`;
}
const bmGameCard=()=>`<section class="sec card game"><div class="gm"><svg viewBox="0 0 24 24" aria-hidden="true">${GLY.org}</svg></div><div><h3>Ai giữ cương vị nào?</h3><p>8 câu về lãnh đạo HĐND tỉnh, Đoàn ĐBQH và Văn phòng, theo Cổng thông tin điện tử của cơ quan.</p><div class="lab">${S.bmBest?'Kỷ lục: '+S.bmBest+'/8':'Chưa có lượt chơi'}</div><button class="btn sm mt" data-act="bmq-start">Chơi ngay</button></div></section>`;
function bmGrid(kind,all){
 const B=BMP[kind],q=all?'':fold(bmQ.trim());
 const L=B.db.filter(p=>(all||!bmDv||p.dv===bmDv)&&(!q||fold(p.ten).includes(q)||fold(p.cv).includes(q)));
 return L.length?L.map(p=>`<button class="pc" data-act="bm-p" data-v="${kind}-${p.id}">${pf(p,1)}<b>${esc(p.ten)}</b><small>${p.dv?'Đơn vị số '+p.dv:''}</small></button>`).join(''):'<p class="hint" style="grid-column:1/-1;margin:0">Không tìm thấy đại biểu phù hợp.</p>';
}
const bmDvText=()=>bmDv&&BM.hdnd.dv[bmDv]?'Đơn vị bầu cử số '+bmDv+'. '+BM.hdnd.dv[bmDv]+'.':'Chạm vào một đại biểu để xem chức vụ và đơn vị bầu cử.';
function tabBm(){
 if(!BM)return `<div class="pad" style="padding-top:16px"><h1>Bộ máy</h1><p class="sub">Chưa nạp được dữ liệu bộ máy.</p></div>`;
 const H=BM.hdnd,Q=BM.dbqh,V=BM.vp,C=BM.coquan||{};
 const stats=B=>`<div class="stats"><div class="stat"><b>${B.tk.tong}</b><span>Đại biểu</span></div><div class="stat"><b>${B.tk.nu}</b><span>Đại biểu nữ</span></div><div class="stat"><b>${B.tk.dv}</b><span>Đơn vị bầu cử</span></div></div>`;
 const people=L=>`<div class="card bml">${L.map(x=>`<div><b>${esc(x.ten)}</b><small>${esc(x.cv)}</small></div>`).join('')}</div>`;
 const kr=(kind,k,mx)=>`<button class="kr" data-act="bm-k" data-v="${kind}-${k.k}" ${k.n?'':'disabled'} aria-label="Khóa ${k.k}, ${k.nk}${k.n?', '+k.n+' đại biểu':', chưa có danh sách'}"><span><b>Khóa ${k.k}</b><small>${k.nk}</small></span><span class="bar"><i style="width:${Math.round(k.n/mx*100)}%"></i></span><span class="n">${k.n||'–'}</span></button>`;
 let h=`<div class="pad" style="padding-top:16px"><h1>Bộ máy dân cử</h1><p class="sub">Tổ chức, nhân sự của Đoàn ĐBQH, HĐND tỉnh và Văn phòng, theo Cổng thông tin điện tử dbndthanhhoa.gov.vn ngày ${BM.ngay}.</p>${tmBtn('bomay','Nghe giới thiệu')}
 <div class="seg bm4" role="group" aria-label="Chọn nội dung">${[['hd','HĐND tỉnh'],['qh','Đoàn ĐBQH'],['vp','Văn phòng'],['nk','Nhiệm kỳ']].map(([k,n])=>`<button data-act="bm-tab" data-v="${k}" aria-pressed="${bmTab===k}">${n}</button>`).join('')}</div></div>`;
 if(bmTab==='hd')h+=`<section class="sec"><h2>HĐND tỉnh khóa ${H.khoa}</h2><p class="sub" style="margin:-4px 0 12px">Nhiệm kỳ ${H.nk}. Số liệu đếm theo danh sách đang đăng trên Cổng, có thể khác số đại biểu được bầu đầu nhiệm kỳ; trong đó ${H.tk.dtts} đại biểu là người dân tộc thiểu số.</p>${stats(H)}</section>
 <section class="sec"><h2>Thường trực HĐND tỉnh</h2><div class="plist">${H.tt.map(p=>prow('hd',p,p.vt)).join('')}</div></section>
 ${bmGameCard()}
 <section class="sec"><h2>Các Ban của HĐND tỉnh</h2><div class="plist">${H.ban.map(b=>`<div class="card"><h3 style="margin-bottom:10px">${b.n}</h3><div class="bml">${b.tv.map(x=>`<div><b>${esc(x.ten)}</b><small>${esc(x.cv)}</small></div>`).join('')}</div></div>`).join('')}</div>${H.ban.some(b=>b.tv.length<5)?'<p class="hint">Ban nào Cổng chưa đăng trang riêng thì mới ghi Trưởng Ban, Phó Trưởng Ban và Ủy viên hoạt động chuyên trách theo danh bạ của Cổng.</p>':''}</section>
 <section class="sec"><h2>${H.tk.tong} đại biểu</h2><div class="bmf"><input type="text" id="bmS" placeholder="Tìm tên, chức vụ" value="${esc(bmQ)}" autocomplete="off" aria-label="Tìm đại biểu theo tên hoặc chức vụ"><select id="bmD" aria-label="Lọc theo đơn vị bầu cử"><option value="0">Mọi đơn vị</option>${Object.keys(H.dv).filter(k=>k!=='0').map(k=>`<option value="${k}" ${bmDv===+k?'selected':''}>Đơn vị số ${k}</option>`).join('')}</select></div>
 <p class="hint" id="bmT">${esc(bmDvText())}</p><div class="pgd" id="bmG">${bmGrid('hd')}</div></section>`;
 else if(bmTab==='qh')h+=`<section class="sec"><h2>Đoàn ĐBQH khóa ${Q.khoa}</h2><p class="sub" style="margin:-4px 0 12px">Nhiệm kỳ ${Q.nk}. Số liệu đếm theo danh sách đang đăng trên Cổng; trong đó ${Q.tk.dtts} đại biểu là người dân tộc thiểu số.</p>${stats(Q)}</section>
 ${Q.db.some(p=>p.vt)?`<section class="sec"><h2>Lãnh đạo Đoàn</h2><div class="plist">${Q.db.filter(p=>p.vt).map(p=>prow('qh',p,p.vt)).join('')}</div></section>`:''}
 <section class="sec"><h2>${Q.tk.tong} đại biểu Quốc hội</h2><p class="sub" style="margin:-4px 0 0">Chạm vào một đại biểu để xem chức vụ và đơn vị bầu cử.</p><div class="pgd">${bmGrid('qh',true)}</div></section>
 ${Q.nv.length?`<section class="sec"><details class="card"><summary>Chức năng, nhiệm vụ của Đoàn ĐBQH tỉnh</summary><ol>${Q.nv.map(x=>`<li>${esc(x)}.</li>`).join('')}</ol><p class="credit">Theo trang Giới thiệu trên Cổng thông tin điện tử của Đoàn.</p></details></section>`:''}`;
 else if(bmTab==='vp')h+=`<section class="sec"><h2>Văn phòng</h2><div class="card"><h3 style="margin-bottom:8px">${esc(V.ten)}</h3><p style="margin:0;font-size:15px">${esc(V.vitri)}</p>${V.cancu?`<p class="credit">Trích Điều 1 Quy chế làm việc của Văn phòng, ban hành kèm theo ${esc(V.cancu.split(' về việc')[0])}.</p>`:''}</div></section>
 <section class="sec"><h2>Lãnh đạo Văn phòng</h2>${people(V.ld)}</section>
 <section class="sec"><h2>Các phòng</h2><div class="plist">${V.phong.map(p=>`<div class="card"><h3 style="margin-bottom:10px">${esc(p.n)}</h3>${p.ns.length?`<div class="bml">${p.ns.map(x=>`<div><b>${esc(x.ten)}</b><small>${esc(x.cv)}</small></div>`).join('')}</div>`:'<p class="hint" style="margin:0">Cổng chưa ghi nhân sự của phòng này.</p>'}</div>`).join('')}</div><p class="hint">Nhân sự các phòng ghi theo danh bạ trên Cổng; game không đăng số điện thoại cá nhân.</p></section>
 <section class="sec"><h2>Liên hệ cơ quan</h2><div class="card bml">${C.diachi?`<div><small>Địa chỉ</small>${esc(C.diachi)}</div>`:''}${C.dt?`<div><small>Điện thoại</small>${esc(C.dt)}</div>`:''}${C.email?`<div><small>Thư điện tử</small>${esc(C.email)}</div>`:''}<div><small>Cổng thông tin điện tử</small><a href="${esc(BM.nguon)}" target="_blank" rel="noopener">dbndthanhhoa.gov.vn</a></div></div></section>`;
 else{const mq=Math.max(...BM.khoa.qh.map(k=>k.n),1),mh=Math.max(...BM.khoa.hd.map(k=>k.n),1);
 h+=`<section class="sec"><h2>Đại biểu Quốc hội</h2><p class="sub" style="margin:-4px 0 12px">Đại biểu Quốc hội bầu tại Thanh Hóa từ khóa I. Chạm vào một khóa để xem danh sách.</p><div class="card">${BM.khoa.qh.map(k=>kr('qh',k,mq)).join('')}</div></section>
 <section class="sec"><h2>HĐND tỉnh</h2><p class="sub" style="margin:-4px 0 12px">Cổng hiện đăng danh sách đại biểu HĐND tỉnh từ khóa ${BM.khoa.hd[0].k}.</p><div class="card">${BM.khoa.hd.map(k=>kr('hd',k,mh)).join('')}</div>
 <p class="hint">Con số là số người có tên trong danh sách trên Cổng, có thể khác số đại biểu được bầu đầu nhiệm kỳ. Khóa để gạch ngang là khóa Cổng chưa đăng danh sách. Năm của từng khóa là phần game bổ sung để tiện theo dõi.</p></section>`}
 return h+`<p class="note">Nhân sự thay đổi theo thời gian; nội dung mục này chụp từ Cổng ngày ${BM.ngay}. Bản mới nhất và tiểu sử đầy đủ xem tại <a href="${esc(BM.nguon)}" target="_blank" rel="noopener">dbndthanhhoa.gov.vn</a>. Ảnh chân dung: Cổng thông tin điện tử Đoàn ĐBQH và HĐND tỉnh Thanh Hóa.</p>`;
}
function bindMe(){const bs=$('#bmS'),bd=$('#bmD');if(bs)bs.addEventListener('input',()=>{bmQ=bs.value;$('#bmG').innerHTML=bmGrid('hd')});if(bd)bd.addEventListener('change',()=>{bmDv=+bd.value;$('#bmG').innerHTML=bmGrid('hd');$('#bmT').textContent=bmDvText()});
 const f=$('#rsf');if(f)f.addEventListener('change',()=>{if(f.files&&f.files[0])restore(f.files[0])})}
/* Sao lưu, khôi phục tiến trình bằng một tệp .json (dùng khi đổi máy hoặc đổi trình duyệt) */
function backup(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'nghitruongso-cds',v:1,at:new Date().toISOString(),S})],{type:'application/json'}));
 a.download='nghi-truong-so-'+today()+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Đã lưu tệp sao lưu');
}
function restore(file){
 const r=new FileReader();
 r.onload=()=>{try{const d=JSON.parse(r.result),o=d&&d.app==='nghitruongso-cds'?d.S:null;if(!o||typeof o.xp!=='number'||typeof o.stars!=='object')throw 0;S=Object.assign(fresh(),o,{name:TK.hoTen,moc:Date.now()});save();confirmReset=false;render();toast('Đã khôi phục tiến trình')}catch(e){toast('Tệp sao lưu không hợp lệ')}};
 r.readAsText(file);
}

/* ---------- Phim giới thiệu, chọn nhân vật ---------- */
function openCine(first){
 $('#cineS').innerHTML=`<h2>Nghị trường số</h2><video id="vid" src="assets/video/gioi-thieu.mp4" poster="assets/video/gioi-thieu.jpg" playsinline controls preload="metadata"></video><p>46 giây dọc sông Mã qua mười di sản xứ Thanh.</p><div class="row2"><button class="btn ghost" data-act="cine-play">${PLAY}Xem phim</button><button class="btn" data-act="cine-close">${first?'Vào nghị trường':'Đóng'}</button></div>`;
 $('#cine').classList.add('on');NH.sync();
}
function closeCine(){const v=$('#vid');if(v){try{v.pause()}catch(e){}}$('#cine').classList.remove('on');$('#cineS').innerHTML='';NH.sync();if(!S.intro){S.intro=true;save()}if(!S.role)openOnb()}
function openOnb(){onb={role:S.role||'xa',name:S.name,team:S.team||'xa'};renderOnb();$('#onb').classList.add('on')}
function renderOnb(){
 $('#onbS').innerHTML=`<h2 id="onbT" style="color:var(--gold2)">Chọn nhân vật của bạn</h2><p class="sub">Voi Đồng sẽ đồng hành, giải thích sau mỗi câu trả lời.</p>
 <div class="roles">${ROLES.map(r=>`<button class="role" data-act="onb-role" data-v="${r.id}" aria-pressed="${onb.role===r.id}">${av(r.id,64)}<b>${r.n}</b><small>${r.d}</small></button>`).join('')}</div>
 <label for="onbTeam">Thi đua cho đội</label><select id="onbTeam">${TEAMS.map(t=>`<option value="${t.id}" ${onb.team===t.id?'selected':''}>${t.n}</option>`).join('')}</select>
 <button class="btn full mt" data-act="onb-done">Bắt đầu hành trình</button>`;
 $('#onbTeam').addEventListener('change',e=>{onb.team=e.target.value});
}

/* ---------- Lớp chơi ---------- */
const ov=$('#ov');
function stopRun(){if(run&&run.iv)clearInterval(run.iv)}
function openOv(){TM.stop();if(!run||run.type!=='kc'){clearTimeout(kcT);clearInterval(kcF);kcLock(false)}ov.classList.add('on');renderOv()}
function closeOv(){
 const r=run;stopRun();TM.stop();run=null;ov.classList.remove('on');
 if(r&&(r.type==='result'||r.type==='stage')&&!r.prac){const nx=nextNode();selSt=nx?nx[0]:r.idx}else if(r&&(r.type==='info'||r.type==='card'))selSt=r.idx;
 else if(r&&r.type==='kc'){clearTimeout(kcT);clearInterval(kcF);kcLock(false);const st=KCD[r.i].st;if(st>=0)selSt=st}
 render();
}
function head(t,right){$('#ovh').innerHTML=`<button class="x" data-act="close" aria-label="Đóng">${XI}</button><div class="t">${t}</div><div class="qc">${right||''}</div>`}
function ansBtns(q,ord,picked,act,cut){return `<div class="answers">${ord.map((oi,k)=>{let c='';if(picked!=null){if(oi===0)c='ok';else if(oi===picked)c='bad'}else if(cut&&cut.includes(oi))c='cut';return `<button class="ans ${c}" data-act="${act}" data-v="${oi}" ${picked!=null||c==='cut'?'disabled':''}><span class="k">${'ABCD'[k]}</span><span>${esc(q.a[oi])}</span></button>`}).join('')}</div>`}
function fb(ok,text,cc){return `<div class="fb in">${voi(76)}<div class="bubble"><b>${ok?'Chính xác!':'Chưa đúng.'}</b>${text}${cc?`<span class="cc">${esc(cc)}</span>`:''}</div></div>`}
const toEnd=()=>requestAnimationFrame(()=>{const b=$('#ovb');b.scrollTo({top:b.scrollHeight,behavior:RM?'auto':'smooth'})});
const starsOf=ok=>ok>=RUN?3:ok>=RUN-1?2:ok>=PASS?1:0;
const mmss=ms=>{const s=Math.ceil(ms/1000);return p2(Math.floor(s/60))+':'+p2(s%60)};

function renderOv(){if(!run)return;renderOvBody();sync3d();NH.sync()}
function renderOvBody(){
 const b=$('#ovb'),strip=g3&&!wide;b.className='ovb';
 if(run.type==='info'){
  const s=STAGES[run.idx],n=(BYCD[s.id]||[]).length;b.className='ovb flush';
  head('Chặng '+(run.idx+1)+': '+s.n,'');
  b.innerHTML=`${strip?'':`<div class="photo">${pic(s.img)}<div class="pt"><span class="eb">${s.t}</span><h2>${s.n}</h2></div></div>`}
  <div class="pad"><p class="lore">${s.lore}</p><div class="kcrow">${tmBtn('c'+run.idx)}${kcSt(run.idx)}</div>
  <div class="lvl-list">${[1,2,3].map(m=>{const o=isOpen(run.idx,m),v=stv(s.id,m),c=(BYCD[s.id]||[]).filter(q=>q.m===m),k=c.filter(q=>S.ok[q.id]).length,bs=S.best[s.id+m];
   return `<button class="lvb ${o?'open':''}" data-act="play" data-v="${run.idx}-${m}" ${o?'':'disabled'}><span><b>Cấp ${LV[m-1]}</b><small>${o?`Đã nắm ${k}/${c.length} câu${bs!=null?', lượt tốt nhất '+bs+'/'+RUN:''}`:(m===1?'Vượt cấp Dễ ở chặng trước để mở':'Vượt cấp '+LV[m-2]+' để mở')}</small></span><span class="stars">${o?[0,1,2].map(i=>star(i<v)).join(''):LOCK}</span></button>`}).join('')}</div>
  <p class="hint">Kho câu hỏi của chặng: ${n} câu. Mỗi lượt ${RUN} câu, ưu tiên câu bạn chưa gặp hoặc từng trả lời sai.</p>${figure(s)}</div>`;
 }else if(run.type==='stage'){
  const st=run.st,q=run.qs[run.i],p=run.picked;
  head(run.prac?'Ôn câu sai':st.n+' · Cấp '+LV[run.m-1],(run.i+1)+'/'+run.qs.length);
  b.innerHTML=`<div class="dots">${run.qs.map((x,k)=>`<i class="${k<run.res.length?(run.res[k]?'ok':'bad'):k===run.i?'cur':''}"></i>`).join('')}</div>
  <div class="hud"><span class="tag">Chuỗi <b>${run.combo}</b></span><span class="tag">XP <b>+${run.xp}</b></span><span class="sp"></span>
  <button class="life" data-act="l5050" ${run.l50||p!=null?'disabled':''} aria-label="Trợ giúp 50:50, bỏ hai phương án sai">50:50</button><button class="life" data-act="lhint" ${run.lh||p!=null?'disabled':''} aria-label="Trợ giúp: xem căn cứ pháp lý">Căn cứ</button></div>
  <div class="qcard"><svg class="wm" viewBox="0 0 200 200" aria-hidden="true">${drum(100,100,96,false)}</svg><div class="qn"><span>${STAGES[SIDX[q.cd]].t}</span>${q.l==='th'?'<span>· Tình huống</span>':''}</div><p>${esc(q.q)}</p></div>
  ${run.hint&&p==null?`<div class="hintbox">Gợi ý của Voi Đồng: câu này thuộc ${esc(q.cc)}</div>`:''}
  ${ansBtns(q,run.ord[run.i],p,'ans',run.cut)}
  ${p!=null?fb(p===0,(p===0?'':'Đáp án đúng: '+esc(q.a[0])+'. ')+esc(q.why),q.cc)+`<button class="btn full mt" data-act="next">${run.i<run.qs.length-1?'Câu tiếp theo':'Xem kết quả'}</button>`:''}`;
 }else if(run.type==='result'){
  const st=run.st,s=run.s,pass=s>=1,nx=run.next;
  const msg=run.ok===RUN?'Xuất sắc! Trọn vẹn cả lượt.':s===2?'Rất tốt. Thêm một câu nữa là trọn ba sao.':pass?'Đã vượt cấp. Chơi lại để lấy thêm sao.':'Cần đúng từ '+PASS+'/'+RUN+' câu để vượt cấp. Xem lại phần giải thích rồi thử lại nhé!';
  head('Kết quả · '+st.n,'');
  b.innerHTML=`<div class="res"><svg class="medal" viewBox="0 0 180 180" aria-hidden="true">${drum(90,90,86,pass)}<circle cx="90" cy="90" r="34" fill="#0c2421" stroke="#f5d98f" stroke-width="2"/><g transform="translate(66,66)">${ICON[st.img]}</g></svg>
  <div class="stars">${[0,1,2].map(k=>star(k<s,k<s?'pop':'')).join('')}</div><h2 style="margin:0">Đúng ${run.ok}/${RUN} câu</h2><p class="sub" style="margin:0">${msg}</p>
  <div class="gain"><div class="stat"><b>+${run.xp}</b><span>XP</span></div><div class="stat"><b>${pct(run.after.grdp)}</b><span>Chỉ số số hóa</span></div><div class="stat"><b>${run.maxc}</b><span>Chuỗi dài nhất</span></div></div>
  ${run.newCard?`<button class="hc" style="width:min(240px,70%)" data-act="card" data-v="${run.idx}">${pic(st.img)}<span class="cp"><b>Thẻ di sản mới</b><span>${st.n}: ${st.cap}</span></span></button>`:''}
  <div class="btns">${nx?`<button class="btn" data-act="play" data-v="${nx[0]}-${nx[1]}">${nx[0]===run.idx?'Lên cấp '+LV[nx[1]-1]:'Chặng tiếp: '+STAGES[nx[0]].n}</button>`:''}<button class="btn ghost" data-act="play" data-v="${run.idx}-${run.m}">Chơi lại lượt này</button><button class="btn ghost" data-act="close">Về bản đồ</button></div></div>`;
 }else if(run.type==='arena'){
  const c=run.cur,mult=run.combo>=5?2:run.combo>=3?1.5:1;
  head('Đấu trường 60 giây'+(arenaLv?' · '+LV[arenaLv-1]:''),'');
  b.innerHTML=`<div class="ahud"><div><div class="lab">Điểm</div><div class="s">${run.score}</div></div><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="#0c2421" stroke="#234f47" stroke-width="9"/><circle id="arc" cx="60" cy="60" r="52" fill="none" stroke="#f5d98f" stroke-width="9" stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="${(326.7*(1-run.left/60000)).toFixed(1)}"/></svg><div id="atm">${Math.ceil(run.left/1000)}</div></div><div><div class="lab" style="text-align:right">Chuỗi</div><div class="s combo">${run.combo}${mult>1?' ×'+String(mult).replace('.',','):''}</div></div></div>
  <div class="qcard ${run.flash==='bad'?'shake':''}"><svg class="wm" viewBox="0 0 200 200" aria-hidden="true">${drum(100,100,96,false)}</svg><div class="qn">Câu ${run.n+1} · ${STAGES[SIDX[c.q.cd]].t}</div><p>${esc(c.q.q)}</p></div>
  ${ansBtns(c.q,c.ord,c.picked,'aans')}`;
 }else if(run.type==='arenaEnd'){
  head('Hết giờ!','');
  b.innerHTML=`<div class="res"><div class="arena-art" style="width:180px"><svg viewBox="0 0 200 200" aria-hidden="true">${drum(100,100,96,true)}<circle cx="100" cy="100" r="44" fill="#0c2421" stroke="#f5d98f" stroke-width="2"/></svg><div style="font-size:40px">${run.score}</div></div>
  <h2 style="margin:0">${run.newBest?'Kỷ lục mới!':'Điểm của bạn'}</h2>
  <div class="gain"><div class="stat"><b>${run.ok}/${run.n}</b><span>Câu đúng</span></div><div class="stat"><b>${run.maxc}</b><span>Chuỗi dài nhất</span></div><div class="stat"><b>+${run.xp}</b><span>XP</span></div></div>
  ${run.miss.length?`<div class="card" style="text-align:left;width:100%"><h3>Ôn lại câu sai</h3>${run.miss.slice(0,4).map(q=>`<div class="rev"><b>${esc(q.q)}</b><span class="y">${esc(q.a[0])}</span><br><span class="lab">${esc(q.cc)}</span></div>`).join('')}</div>`:''}
  <div class="btns"><button class="btn" data-act="arena-start">Chơi lại</button><button class="btn ghost" data-act="close">Thoát</button></div></div>`;
 }else if(run.type==='exam'){
  const q=run.qs[run.i],p=run.ans[run.i],done=run.ans.filter(x=>x!=null).length;
  head('Thi thử '+EXN+' câu',`<span id="extm">${mmss(run.left)}</span>`);
  b.innerHTML=`<div class="hud" style="margin-top:0"><span class="tag">Câu <b>${run.i+1}</b>/${run.qs.length}</span><span class="tag">Đã làm <b>${done}</b></span><span class="sp"></span><span class="tag">${STAGES[SIDX[q.cd]].n} · Mức ${q.mk}</span></div>
  <div class="qcard"><svg class="wm" viewBox="0 0 200 200" aria-hidden="true">${drum(100,100,96,false)}</svg><div class="qn">${esc(CHUDE[q.k]||STAGES[SIDX[q.cd]].t)}</div><p>${esc(q.q)}</p></div>
  <div class="answers">${run.ord[run.i].map((oi,k)=>`<button class="ans ${p===oi?'pick':''}" data-act="ex-ans" data-v="${oi}"><span class="k">${'ABCD'[k]}</span><span>${esc(q.a[oi])}</span></button>`).join('')}</div>
  <div class="row2 mt"><button class="btn ghost" data-act="ex-go" data-v="${run.i-1}" ${run.i?'':'disabled'}>Câu trước</button><button class="btn ghost" data-act="ex-go" data-v="${run.i+1}" ${run.i<run.qs.length-1?'':'disabled'}>Câu sau</button></div>
  <div class="exgrid" aria-label="Danh sách câu">${run.qs.map((x,k)=>`<button class="${run.ans[k]!=null?'a':''} ${k===run.i?'c':''}" data-act="ex-go" data-v="${k}" aria-label="Câu ${k+1}${run.ans[k]!=null?', đã làm':''}">${k+1}</button>`).join('')}</div>
  ${run.confirm?`<div class="card mt"><p style="margin:0 0 10px">${done<run.qs.length?'Bạn còn '+(run.qs.length-done)+' câu chưa làm. ':''}Nộp bài ngay?</p><div class="row2"><button class="btn" data-act="ex-submit">Nộp bài</button><button class="btn ghost" data-act="ex-cancel">Làm tiếp</button></div></div>`:`<button class="btn full mt" data-act="ex-ask">Nộp bài</button>`}`;
 }else if(run.type==='examEnd'){
  const pass=run.muc>=1;head('Kết quả thi thử','');
  const lvl=[1,2,3,4].map(m=>{const x=run.bm[m]||{ok:0,n:0};return `<div class="row"><span>Mức ${m}</span><div class="bar"><i style="width:${x.n?Math.round(x.ok/x.n*100):0}%"></i></div><b>${x.ok}/${x.n}</b></div>`}).join('');
  const cds=Object.keys(CHUDE).map(k=>{const x=run.bk[k]||{ok:0,n:0};return `<div class="row"><span>${esc(CHUDE[k])}</span><div class="bar"><i style="width:${x.n?Math.round(x.ok/x.n*100):0}%"></i></div><b>${x.ok}/${x.n}</b></div>`}).join('');
  b.innerHTML=`<div class="res">${voi(130)}<h2 style="margin:0">${EXM[run.muc]}</h2><p class="sub" style="margin:0">${run.ok}/${run.n} câu đúng. ${pass?'Mức được xếp theo nguyên tắc tích lũy: đúng từ 60% số câu ở mọi mức từ 1 đến mức đó.':'Chưa đúng đủ 60% số câu Mức 1. Ôn lại các câu sai bên dưới rồi thi lại.'}</p>
  <p class="hint" id="exLuu" style="margin:0">${esc(run.luu)}${run.guiLai?' <button class="btn sm ghost" data-act="ex-gui">Gửi lại</button>':''}</p>
  <div class="gain"><div class="stat"><b>+${run.xp}</b><span>XP</span></div><div class="stat"><b>${mmss(run.used)}</b><span>Thời gian</span></div><div class="stat"><b>${S.mucBest?'Mức '+S.mucBest:'—'}</b><span>Cao nhất</span></div></div>
  <div class="card" style="width:100%;text-align:left"><h3>Theo mức trình độ</h3><div class="rows">${lvl}</div></div>
  <div class="card" style="width:100%;text-align:left"><h3>Theo ${Object.keys(CHUDE).length} chủ đề</h3><div class="rows">${cds}</div></div>
  ${run.miss.length?`<div class="card" style="text-align:left;width:100%"><h3>Xem lại ${run.miss.length} câu chưa đúng</h3>${run.miss.map(x=>`<div class="rev"><b>${esc(x.q.q)}</b>${x.p!=null?`<span class="n">${esc(x.q.a[x.p])}</span><br>`:'<span class="lab">Chưa trả lời</span><br>'}<span class="y">${esc(x.q.a[0])}</span><br>${esc(x.q.why)}<br><span class="lab">${esc(x.q.cc)}</span></div>`).join('')}</div>`:''}
  <div class="btns"><button class="btn" data-act="exam-start">Thi đề khác</button><button class="btn ghost" data-act="cert">Tải phiếu kết quả (ảnh PNG)</button><button class="btn ghost" data-act="close">Thoát</button></div></div>`;
 }else if(run.type==='pracEnd'){
  const left=wrongQs().length;head('Ôn câu sai','');
  b.innerHTML=`<div class="res">${voi(140)}<h2 style="margin:0">Đúng ${run.ok}/${run.n} câu</h2><p class="sub" style="margin:0">${left?'Sổ câu sai còn '+left+' câu. Ôn thêm một lượt nữa nhé.':'Sổ câu sai đã trống. Rất tốt!'}</p>
  <div class="gain"><div class="stat"><b>+${run.xp}</b><span>XP</span></div><div class="stat"><b>${run.maxc}</b><span>Chuỗi dài nhất</span></div><div class="stat"><b>${left}</b><span>Còn trong sổ</span></div></div>
  <div class="btns">${left?`<button class="btn" data-act="prac-start">Ôn tiếp</button>`:''}<button class="btn ghost" data-act="close">Thoát</button></div></div>`;
 }else if(run.type==='tq'){
  const cd=run.cards[run.i],p=run.picked;
  head('Ai có thẩm quyền?',(run.i+1)+'/8');
  b.innerHTML=`<div class="dots">${run.cards.map((x,k)=>`<i class="${k<run.res.length?(run.res[k]?'ok':'bad'):k===run.i?'cur':''}"></i>`).join('')}</div>
  <div class="tqcard">${cd.t}</div>
  <div class="bins">${BINS.map(x=>{let c='';if(p!=null){if(x.id===cd.b)c='ok';else if(x.id===p)c='bad'}return `<button class="bin ${c}" data-act="tq-bin" data-v="${x.id}" ${p!=null?'disabled':''}>${x.n}<small>${x.s}</small></button>`}).join('')}</div>
  ${p!=null?fb(p===cd.b,(p===cd.b?'':'Thuộc lĩnh vực '+BINS.find(x=>x.id===cd.b).n+'. ')+cd.why,'')+`<button class="btn full mt" data-act="tq-next">${run.i<7?'Thẻ tiếp theo':'Xem kết quả'}</button>`:''}`;
 }else if(run.type==='tqEnd'){
  head('Kết quả','');
  b.innerHTML=`<div class="res">${voi(150)}<h2 style="margin:0">Đúng ${run.ok}/8 thẻ</h2><p class="sub" style="margin:0">${run.ok===8?'Phân biệt rõ từng lĩnh vực.':'Xem lại các thẻ sai để phân biệt tin học văn phòng, chuyển đổi số, an toàn thông tin và AI.'}</p><div class="gain"><div class="stat"><b>+${run.xp}</b><span>XP</span></div><div class="stat"><b>${S.tqBest}/8</b><span>Kỷ lục</span></div><div class="stat"><b>${run.ok===8?'Đạt':'Chưa'}</b><span>Huy hiệu</span></div></div><div class="btns"><button class="btn" data-act="tq-start">Chơi lại</button><button class="btn ghost" data-act="close">Thoát</button></div></div>`;
 }else if(run.type==='qt'){
  const P=PROCS[run.p],done=run.placed.length===P.s.length;
  head(P.n,run.placed.length+'/'+P.s.length);
  b.innerHTML=`<p class="sub" style="margin:0">Chạm các bước theo đúng thứ tự từ đầu đến cuối.</p>
  <div class="placed">${run.placed.map(i=>`<div><em>${i+1}</em><span>${P.s[i]}</span></div>`).join('')}</div>
  ${done?`<div class="res mt">${fb(run.mis===0,run.mis===0?'Không sai bước nào.':'Bạn sai '+run.mis+' lần. Hãy nhớ trình tự này.',P.cc||'')}<div class="gain"><div class="stat"><b>+${run.xp}</b><span>XP</span></div><div class="stat"><b>${run.mis}</b><span>Lần sai</span></div><div class="stat"><b>${S.qtBest[run.p]}</b><span>Ít nhất</span></div></div><div class="btns"><button class="btn" data-act="qt-start" data-v="${(run.p+1)%PROCS.length}">Quy trình tiếp: ${PROCS[(run.p+1)%PROCS.length].n}</button><button class="btn ghost" data-act="close">Thoát</button></div></div>`:`<div class="pool">${run.pool.filter(i=>!run.placed.includes(i)).map(i=>`<button class="step ${run.wrong===i?'shake':''}" data-act="qt-step" data-v="${i}">${P.s[i]}</button>`).join('')}</div><p class="lab mt">Số lần sai: ${run.mis}</p>`}`;
 }else if(run.type==='mem'){
  const done=run.found.length===6;
  head('Lật thẻ di sản','Lượt '+run.moves);
  b.innerHTML=`<p class="sub" style="margin:0">${run.note||'Lật hai thẻ giống nhau để ghép cặp.'}</p>
  <div class="mem">${run.deck.map((c,i)=>{const up=run.open.includes(i)||run.found.includes(c.k);return `<button class="mc ${up?'up':''} ${run.found.includes(c.k)?'done':''}" data-act="mem-flip" data-v="${i}" aria-label="${up?c.n:'Thẻ úp số '+(i+1)}"><span class="in"><span class="b"><svg viewBox="0 0 100 100" aria-hidden="true">${drum(50,50,46,false)}</svg></span><span class="f">${pic(c.k)}<span>${c.n}</span></span></span></button>`}).join('')}</div>
  ${done?`<div class="res mt"><div class="gain"><div class="stat"><b>+${run.xp}</b><span>XP</span></div><div class="stat"><b>${run.moves}</b><span>Số lượt</span></div><div class="stat"><b>${S.memBest}</b><span>Ít nhất</span></div></div><div class="btns"><button class="btn" data-act="mem-start">Chơi lại</button><button class="btn ghost" data-act="close">Thoát</button></div></div>`:''}`;
 }else if(run.type==='pic'){
  const r=run,g=GAL[r.items[r.i]],p=r.picked;
  head('Ảnh này ở đâu?',(r.i+1)+'/'+r.items.length);
  b.innerHTML=`<div class="dots">${r.items.map((x,k)=>`<i class="${k<r.res.length?(r.res[k]?'ok':'bad'):k===r.i?'cur':''}"></i>`).join('')}</div>
  <div class="picq"><img src="${g.src}" alt="Ảnh cần đoán địa danh"></div>
  <div class="answers">${r.opts[r.i].map((o,k)=>{let c='';if(p!=null){if(o===g.pl)c='ok';else if(o===p)c='bad'}return `<button class="ans ${c}" data-act="pic-ans" data-v="${esc(o)}" ${p!=null?'disabled':''}><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`}).join('')}</div>
  ${p!=null?fb(p===g.pl,(p===g.pl?'':'Đây là '+esc(g.pl)+'. ')+esc(g.cap)+'.','')+`<p class="credit">Ảnh: ${esc(g.author)} · ${esc(g.lic)} · Wikimedia Commons</p><button class="btn full mt" data-act="pic-next">${r.i<r.items.length-1?'Ảnh tiếp theo':'Xem kết quả'}</button>`:''}`;
 }else if(run.type==='picEnd'){
  head('Kết quả','');
  b.innerHTML=`<div class="res">${voi(140)}<h2 style="margin:0">Đúng ${run.ok}/${run.n} ảnh</h2><p class="sub" style="margin:0">${run.ok>=7?'Tinh mắt lắm! Bạn thuộc xứ Thanh như lòng bàn tay.':'Ghé thư viện ảnh ở mục Di sản để ngắm kỹ hơn rồi thử lại nhé.'}</p><div class="gain"><div class="stat"><b>+${run.xp}</b><span>XP</span></div><div class="stat"><b>${S.picBest}/8</b><span>Kỷ lục</span></div><div class="stat"><b>${run.ok>=7?'Đạt':'Chưa'}</b><span>Huy hiệu</span></div></div><div class="btns"><button class="btn" data-act="pic-start">Chơi lại</button><button class="btn ghost" data-act="tab-disan">Xem thư viện ảnh</button><button class="btn ghost" data-act="close">Thoát</button></div></div>`;
 }else if(run.type==='card'){
  const s=STAGES[run.idx];b.className='ovb flush';head('Thẻ di sản','');
  b.innerHTML=`${strip?'':`<div class="photo">${pic(s.img)}<div class="pt"><span class="eb">Chặng ${run.idx+1} · ${s.t}</span><h2>${s.n}</h2></div></div>`}<div class="pad"><p class="lore">${s.lore}</p><div class="kcrow">${tmBtn('c'+run.idx)}${kcSt(run.idx)}</div>${figure(s)}<div class="btns mt"><button class="btn" data-act="stage" data-v="${run.idx}">Đến chặng ${s.n}</button><button class="btn ghost" data-act="close">Đóng</button></div></div>`;
 }else if(run.type==='bmp'){
  const kind=run.kind,B=BMP[kind],p=bmFind(kind,run.id),same=p.dv?B.db.filter(x=>x.dv===p.dv&&x.id!==p.id):[];
  const bans=kind==='hd'?BM.hdnd.ban.map(x=>{const m=x.tv.find(y=>y.ten===p.ten);return m?x.n+' ('+m.cv.split(';')[0]+')':''}).filter(Boolean):[];
  head(kind==='qh'?'Đại biểu Quốc hội':'Đại biểu HĐND tỉnh','');
  b.innerHTML=`<div class="bmh">${pf(p)}<div><span class="eb">${kind==='qh'?'Quốc hội':'HĐND tỉnh'} khóa ${B.khoa} · ${B.nk}</span><h3>${esc(p.ten)}</h3><p>${esc(bmRole(kind,p))}</p></div></div>
  <div class="card mt bml"><div><small>Chức vụ, nghề nghiệp</small>${esc(p.cv)}</div>${bans.length?`<div><small>Tham gia</small>${esc(bans.join('; '))}</div>`:''}${p.dv?`<div><small>Đơn vị bầu cử số ${p.dv}</small>${B.dv[p.dv]?esc(B.dv[p.dv]):'Cổng chưa ghi địa bàn của đơn vị này.'}</div>`:''}</div>
  ${same.length?`<h3 style="margin-top:22px">Cùng đơn vị bầu cử số ${p.dv}</h3><div class="plist mt">${same.map(x=>prow(kind,x,bmRole(kind,x))).join('')}</div>`:''}
  <p class="credit">Thông tin và ảnh: Cổng thông tin điện tử Đoàn ĐBQH và HĐND tỉnh Thanh Hóa, ngày ${BM.ngay}. <a href="${esc(BM.nguon)}/portal/Home/${kind==='qh'?'danh-sach-dai-bieu-qh':'danh-sach-dai-bieu'}/detail.aspx?v=${p.id}" target="_blank" rel="noopener">Xem tiểu sử trên Cổng</a></p>
  <button class="btn ghost full mt" data-act="close">Đóng</button>`;
 }else if(run.type==='bmk'){
  const K=BM.khoa[run.kind].find(x=>x.k===run.k);
  head((run.kind==='qh'?'Quốc hội':'HĐND tỉnh')+' khóa '+K.k,K.n+' đại biểu');
  b.innerHTML=`<span class="eb">Nhiệm kỳ ${K.nk}</span><h3 style="margin:4px 0 4px;font-size:22px">${run.kind==='qh'?'Đại biểu Quốc hội bầu tại Thanh Hóa':'Đại biểu HĐND tỉnh Thanh Hóa'}</h3><p class="sub">${K.n} đại biểu có tên trong danh sách trên Cổng, trong đó ${K.nu} nữ. Chức vụ ghi theo Cổng.</p>
  <div class="card mt bml">${K.db.map(([t,c],i)=>`<div><b>${i+1}. ${esc(t)}</b>${c?`<small>${esc(c)}</small>`:''}</div>`).join('')}</div><button class="btn ghost full mt" data-act="close">Đóng</button>`;
 }else if(run.type==='bmq'){
  const r=run,it=r.qs[r.i],pk=r.picked;
  head('Ai giữ cương vị nào?',(r.i+1)+'/'+r.qs.length);
  b.innerHTML=`<div class="dots">${r.qs.map((x,k)=>`<i class="${k<r.res.length?(r.res[k]?'ok':'bad'):k===r.i?'cur':''}"></i>`).join('')}</div>
  <div class="bmq ${it.p?'':'np'}">${it.p?pf(it.p):''}<p>${esc(it.q)}</p></div>${ansBtns(it,r.ord[r.i],pk,'bmq-ans')}
  ${pk!=null?fb(pk===0,esc(it.why),'')+`<button class="btn full mt" data-act="bmq-next">${r.i<r.qs.length-1?'Câu tiếp theo':'Xem kết quả'}</button>`:''}`;
 }else if(run.type==='bmqEnd'){
  head('Kết quả','');
  b.innerHTML=`<div class="res">${voi(140)}<h2 style="margin:0">Đúng ${run.ok}/${run.n} câu</h2><p class="sub" style="margin:0">${run.ok>=run.n-1?'Bạn nắm rất chắc bộ máy dân cử của tỉnh.':'Xem lại mục Bộ máy rồi thử lần nữa nhé.'}</p><div class="gain"><div class="stat"><b>+${run.xp}</b><span>XP</span></div><div class="stat"><b>${S.bmBest}/${run.n}</b><span>Kỷ lục</span></div><div class="stat"><b>${run.ok>=run.n-1?'Đạt':'Chưa'}</b><span>Huy hiệu</span></div></div><div class="btns"><button class="btn" data-act="bmq-start">Chơi lại</button><button class="btn ghost" data-act="tab-bm">Xem mục Bộ máy</button><button class="btn ghost" data-act="close">Thoát</button></div></div>`;
 }else if(run.type==='kc'){
  const r=run,d=KCD[r.i],c=KCC[d.c],im=d.st>=0?STAGES[d.st].img:'hamrong';b.className='ovb flush kc';
  head(esc(TMD.chuyen.ten),(d.c+1)+'/'+KCC.length);
  b.innerHTML=`<div class="kcx">${strip?'':`<div class="photo">${pic(im)}<div class="pt"><span class="eb">Chương ${d.c+1}/${KCC.length} · ${kcPlace(d.st)}</span><h2>${esc(c.t)}</h2></div></div>`}
  <div class="pad">${KCD.slice(c.a,c.b+1).map((x,k)=>{const i=c.a+k;return `<p class="kcp${r.done||i<r.i?' past':i===r.i?' on':''}" data-act="kc-go" data-v="${i}">${esc(x.loi)}</p>`}).join('')}
  ${r.done?`<div class="card kcend"><b>Con đò đã cập bến.</b><p class="sub">Bạn vừa đi trọn ${KCC.length} chương của câu chuyện. Giờ là hành trình của bạn.</p><div class="row2 mt"><button class="btn ghost" data-act="kc-go" data-v="0">Nghe lại từ đầu</button><button class="btn" data-act="close">Vào hành trình</button></div></div>`:''}
  <details class="card kcml"><summary>Mục lục: ${KCC.length} chương, khoảng ${kcMin(KCW)} phút</summary>${KCC.map((x,k)=>`<button class="kcc" data-act="kc-go" data-v="${x.a}" aria-current="${k===d.c}"><span>${k+1}. ${esc(x.t)}</span><small>${kcPlace(x.st)}</small></button>`).join('')}</details>
  <p class="hint">Chạm vào một đoạn để nghe từ đoạn đó. Lời kể soạn từ các bài Wikipedia tiếng Việt lưu trong kho mã của game; chi tiết truyền thuyết được nói rõ là tương truyền.</p></div></div>
  <div class="kcbar" id="kcbar">${kcBarHtml()}</div>`;
 }else if(run.type==='credits'){
  head('Tác giả và nguồn','');
  const docs=['Ngân hàng '+fmt(NQ)+' câu của phân hệ “Kiểm tra trình độ tin học, chuyển đổi số, AI” (hệ thống hdndthkpi): 16 chủ đề × 4 mức','Nhóm Hệ thống quản lý văn bản và hồ sơ công việc của tỉnh: soạn theo tài liệu hướng dẫn dành cho Chuyên viên, Văn thư đăng trên dangnhap.thanhhoa.gov.vn và tên chức năng trên giao diện qlvbdh.thanhhoa.gov.vn','Nhóm Tin học: máy tính và quản lý tệp; soạn thảo và thể thức Nghị định 30/2020/NĐ-CP; Excel và trình chiếu; Internet, thư điện tử, làm việc trực tuyến','Nhóm Chuyển đổi số: nhận thức chuyển đổi số; văn bản điện tử, chữ ký số, nền tảng dùng chung; an toàn thông tin, bí mật nhà nước, dữ liệu cá nhân; dữ liệu phục vụ tham mưu','Nhóm Trí tuệ nhân tạo: kiến thức nền; kỹ thuật ra lệnh; ứng dụng trong tham mưu; an toàn, đạo đức và trách nhiệm','Báo Thanh Hóa điện tử; Wikipedia tiếng Việt (phần lịch sử, văn hóa của 10 chặng di sản)'];
  b.innerHTML=`<h3>Tác giả</h3><div class="card mt"><b>Hà Ngọc Sơn</b><div class="lab" style="margin-top:2px">Phó Chánh Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa</div></div>
  <h3 style="margin-top:22px">Nguồn câu hỏi</h3><p class="sub">Câu hỏi dùng chung với phân hệ Kiểm tra trình độ của hệ thống; mỗi câu có giải thích và ghi chủ đề, mức trình độ. Ở Hành trình, Mức 1 là cấp Dễ, Mức 2 là cấp Vừa, Mức 3 và Mức 4 là cấp Khó. Game chỉ để tự học, tự đánh giá; kết quả không thay việc đánh giá, xếp loại cán bộ.</p><div class="card mt">${docs.map(d=>`<div class="crd">${d}</div>`).join('')}</div>
  <h3 class="mt" style="margin-top:22px">Đồ họa 3D, tranh và ảnh</h3><p class="sub">Sa bàn 3D và mười cụm mô hình di sản được dựng riêng cho game bằng mã, là hình cách điệu chứ không theo đúng tỷ lệ; dùng thư viện three.js (giấy phép MIT). Mười bức tranh phong cách sơn mài của các chặng được vẽ riêng cho game. Ảnh tư liệu lấy từ Wikimedia Commons, dùng theo giấy phép ghi kèm; ảnh đã được cắt và thu nhỏ.</p><div class="card mt">${STAGES.map(s=>{const c=CRED[s.img];return c?`<div class="crd"><b>${s.n}</b>: ${esc(c.title)}. Tác giả: ${esc(c.author)}. Giấy phép: ${esc(c.lic)}. <a href="${esc(c.page)}" target="_blank" rel="noopener">Trang gốc</a></div>`:''}).join('')}</div>
  ${GAL.length?`<h3 style="margin-top:22px">Thư viện ảnh (${GAL.length} ảnh)</h3><div class="card mt">${GAL.map(g=>`<div class="crd"><b>${esc(g.pl)}</b>: ${esc(g.cap)}. Tác giả: ${esc(g.author)}. Giấy phép: ${esc(g.lic)}. <a href="${esc(g.page)}" target="_blank" rel="noopener">Trang gốc</a></div>`).join('')}</div>`:''}
  ${BM?`<h3 style="margin-top:22px">Mục Bộ máy</h3><p class="sub">Thông tin tổ chức, nhân sự và ảnh chân dung đại biểu lấy từ Cổng thông tin điện tử Đoàn ĐBQH và HĐND tỉnh Thanh Hóa (dbndthanhhoa.gov.vn) ngày ${BM.ngay}; ảnh đã được cắt và thu nhỏ. Game chỉ đăng họ tên, chức vụ, đơn vị bầu cử. Năm của các khóa là phần game bổ sung, không lấy từ danh sách trên Cổng.</p>`:''}
  ${TMD?`<h3 style="margin-top:22px">Thuyết minh bằng giọng nói</h3><p class="sub">${tmNguoi().length?tmNguoi().map(g=>'Lời thuyết minh và chuyện kể do '+esc(TMD.giong[g].ten)+' đọc và thu âm'+(TMD.giong[g].quyen?' ('+esc(TMD.giong[g].quyen)+')':'')+'. ').join('')+(tmNguoi().some(g=>tmCo(g)<Object.keys(TMD.muc).length)?'Những đoạn chưa thu được đọc bằng giọng máy '+esc(TMD.may)+' (mã nguồn mở, giấy phép Apache 2.0, tác giả Phạm Nguyễn Ngọc Bảo).':''):TM.hasClips()?'Lời thuyết minh được tổng hợp sẵn bằng '+esc(TMD.may)+', mô hình giọng nói tiếng Việt mã nguồn mở (giấy phép Apache 2.0) của tác giả Phạm Nguyễn Ngọc Bảo; đây là giọng máy, không phải giọng người thật.':'Lời thuyết minh hiện được đọc bằng giọng tiếng Việt có sẵn của thiết bị, nên mỗi máy nghe một khác; đây là giọng máy, không phải giọng người thật.'} Lời đọc soạn theo đúng lời dẫn của từng chặng.</p>`:''}
  ${NHDS.length?`<h3 style="margin-top:22px">Nhạc nền</h3><div class="card mt">${NHDS.map(x=>`<div class="crd"><b>${esc(x.nhan||x.ten)}</b>: ${esc(x.moTa||x.ten||'')}</div>`).join('')}</div>`:''}
  ${KCD?`<h3 style="margin-top:22px">${esc(TMD.chuyen.ten)}</h3><p class="sub">Lời kể soạn riêng cho game từ các bài Wikipedia tiếng Việt lưu trong thư mục nguon của kho mã (giấy phép CC BY-SA 4.0), mượn năm chặng của hò sông Mã làm mạch dẫn. Chuyện kể để gợi hứng thú tìm hiểu, chưa qua thẩm định của cơ quan chuyên môn về lịch sử.</p>`:''}
  <p class="hint">Phim giới thiệu dựng từ các tranh, ảnh trên; nhạc và tiếng trống được tổng hợp bằng máy.</p>`;
 }
}

/* ---------- Hành trình ---------- */
function openInfo(i){stopRun();run={type:'info',idx:+i};openOv();$('#ovb').scrollTop=0;tmAuto('c'+(+i))}
function pickRun(cd,m){
 const all=BYCD[cd]||[],pool=all.filter(q=>q.m===m);
 const wr=shuffle(pool.filter(q=>S.wr[q.id]&&!S.ok[q.id])),fr=shuffle(pool.filter(q=>!S.ok[q.id]&&!S.wr[q.id])),dn=shuffle(pool.filter(q=>S.ok[q.id]));
 let r=wr.slice(0,3).concat(fr,wr.slice(3),dn).slice(0,RUN);
 if(r.length<RUN)r=r.concat(shuffle(all.filter(q=>!r.includes(q))).slice(0,RUN-r.length));
 return shuffle(r);
}
function startStage(v){
 const [i,m]=String(v).split('-').map(Number);if(!isOpen(i,m)){openInfo(i);return}
 const st=STAGES[i],qs=pickRun(st.id,m);if(!qs.length){toast('Chưa nạp được kho câu hỏi');return}
 stopRun();run={type:'stage',st,idx:i,m,i:0,qs,res:[],picked:null,combo:0,maxc:0,xp:0,l50:false,lh:false,cut:null,hint:false,ord:qs.map(q=>shuffle([0,1,2,3]))};
 SFX.drum();openOv();$('#ovb').scrollTop=0;if(g3)G3.react('drum');tmQ();
}
/* Ôn câu sai: lượt luyện từ sổ câu từng trả lời sai, không tính sao */
const wrongQs=()=>BANK.filter(q=>S.wr[q.id]&&!S.ok[q.id]);
function startPrac(){
 const qs=shuffle(wrongQs()).slice(0,10);if(!qs.length){toast('Sổ câu sai đang trống');return}
 stopRun();run={type:'stage',prac:true,st:{n:'Ôn câu sai'},idx:SIDX[qs[0].cd],m:0,i:0,qs,res:[],picked:null,combo:0,maxc:0,xp:0,l50:false,lh:false,cut:null,hint:false,ord:qs.map(q=>shuffle([0,1,2,3]))};
 SFX.drum();openOv();$('#ovb').scrollTop=0;tmQ();
}
function answerStage(v){
 if(run.picked!=null)return;const q=run.qs[run.i],ok=+v===0;run.picked=+v;run.res.push(ok);const was=!!S.ok[q.id];mark(q,ok);
 if(ok){run.combo++;run.maxc=Math.max(run.maxc,run.combo);let g=run.prac?6:was?3:[10,15,20][run.m-1];if(run.hint)g=Math.ceil(g/2);if(run.combo>=3)g+=5;run.xp+=g;addXP(g);if(run.combo>=5)award('chuoi5');SFX.ok();burst(run.combo>=3?12:7)}else{run.combo=0;SFX.bad()}
 if(g3)G3.react(ok?'ok':'bad');
 save();renderOv();toEnd();tmQ();
}
function nextStageQ(){
 if(run.i<run.qs.length-1){run.i++;run.picked=null;run.cut=null;run.hint=false;if(run.prac)run.idx=SIDX[run.qs[run.i].cd];renderOv();$('#ovb').scrollTop=0;tmQ();return}
 if(run.prac){const ok=run.res.filter(Boolean).length;touchStreak();save();run={type:'pracEnd',ok,n:run.qs.length,xp:run.xp,maxc:run.maxc};renderOv();$('#ovb').scrollTop=0;return}
 const st=run.st,ok=run.res.filter(Boolean).length,s=starsOf(ok),k=st.id+run.m,prev=S.stars[k]||0;
 let bonus=0;if(s>prev){bonus=(s-prev)*15;S.stars[k]=s}
 S.best[k]=Math.max(S.best[k]||0,ok);
 let newCard=false;if(s>=1&&run.m===1&&!S.cards.includes(st.id)){S.cards.push(st.id);newCard=true}
 if(bonus)addXP(bonus);
 const after=indicators();
 if(s>=1&&run.m===1)award('s_'+st.id);if([1,2,3].every(m=>stv(st.id,m)>=1))award('thongthao');
 if(S.cards.length>=10)award('disan');if(after.grdp>=9.995)award('haiconso');if(after.grdp>=10.995)award('vuotdich');
 if(s>=1){touchStreak();daily('stage');SFX.win();burst(16)}
 save();
 let next=null;if(s>=1){if(run.m<3)next=[run.idx,run.m+1];if(run.m===1&&run.idx+1<STAGES.length&&stv(STAGES[run.idx+1].id,1)<1)next=[run.idx+1,1]}
 run={type:'result',st,idx:run.idx,m:run.m,ok,s,xp:run.xp+bonus,maxc:run.maxc,after,newCard,next};
 renderOv();$('#ovb').scrollTop=0;if(g3&&s>=1)G3.react('win');
 const rr=run;setTimeout(()=>{if(run===rr)TM.play(s>=3?'basao':s>=1?'dat':'chuadat')},s>=1?900:250);
}
function life50(){if(run.type!=='stage'||run.l50||run.picked!=null)return;run.l50=true;run.cut=shuffle([1,2,3]).slice(0,2);SFX.tap();renderOv()}
function lifeHint(){if(run.type!=='stage'||run.lh||run.picked!=null)return;run.lh=true;run.hint=true;SFX.tap();renderOv()}

/* ---------- Đấu trường ---------- */
const arenaPool=()=>shuffle(arenaLv?BANK.filter(q=>q.m===arenaLv):BANK);
function pickArena(){if(!run.pool.length)run.pool=arenaPool();const q=run.pool.pop();run.cur={q,ord:shuffle([0,1,2,3]),picked:null}}
function startArena(){
 if(!NQ){toast('Chưa nạp được kho câu hỏi');return}
 stopRun();run={type:'arena',pool:arenaPool(),score:0,ok:0,n:0,combo:0,maxc:0,miss:[],left:60000,t0:Date.now(),lock:false,flash:''};
 pickArena();SFX.drum();openOv();TM.play('dau');
 const r=run;r.iv=setInterval(()=>{if(run!==r){clearInterval(r.iv);return}r.left=Math.max(0,60000-(Date.now()-r.t0));const a=document.getElementById('arc'),t=document.getElementById('atm');if(a)a.setAttribute('stroke-dashoffset',(326.7*(1-r.left/60000)).toFixed(1));if(t)t.textContent=Math.ceil(r.left/1000);if(g3)G3.flyTo(1-r.left/60000);if(!r.left)endArena()},100);
}
function answerArena(v){
 const r=run;if(r.lock||r.type!=='arena')return;r.lock=true;const q=r.cur.q,ok=+v===0;r.cur.picked=+v;r.n++;mark(q,ok);
 if(ok){r.ok++;r.combo++;r.maxc=Math.max(r.maxc,r.combo);const m=r.combo>=5?2:r.combo>=3?1.5:1;r.score+=Math.round(10*m);r.flash='ok';if(r.combo>=5)award('chuoi5');SFX.ok()}else{r.combo=0;r.flash='bad';r.miss.push(q);SFX.bad()}
 renderOv();
 setTimeout(()=>{if(run!==r||r.type!=='arena')return;r.lock=false;r.flash='';pickArena();renderOv()},ok?420:950);
}
function endArena(){
 const r=run;clearInterval(r.iv);S.arenaPlays++;const newBest=r.score>S.arenaBest;if(newBest)S.arenaBest=r.score;
 const xp=Math.round(r.score/4);addXP(xp);if(r.ok>=8)award('thantoc');if(r.ok>=5)daily('arena');if(r.n)touchStreak();save();SFX.drum();
 run={type:'arenaEnd',score:r.score,ok:r.ok,n:r.n,maxc:r.maxc,miss:r.miss,xp,newBest};renderOv();TM.play('hetgio');
}

/* ---------- THI THỬ: đề chuẩn 48 câu, 50 phút, cùng bộ ra đề với phân hệ Kiểm tra trình độ (data/kiem-tra.js chép từ src/lib/kiemTra.js).
   Đề ưu tiên câu gắn chức danh của người thi; nộp bài thì máy chủ chấm lại và lưu vào tài khoản. ---------- */
const EXN=48,EXP=50,EXT=EXP*60000,EXM=['Chưa đạt chuẩn','Mức 1 · Cơ bản','Mức 2 · Trung bình','Mức 3 · Khá','Mức 4 · Nâng cao'];
const DEQ=BANK.map(q=>({id:q.id,cd:q.k,m:q.mk,dt:q.dt})),BYID={};BANK.forEach(q=>{BYID[q.id]=q});
const CHUDE=(window.NTS_BANK&&window.NTS_BANK.chude)||{};
const nguong=n=>n<=0?Infinity:n<=2?Math.ceil(n/2):Math.ceil(.6*n);
function mucDat(bm){let d=0;for(const m of [1,2,3,4]){const x=bm[m];if(!x||!x.n)continue;if(x.ok>=nguong(x.n))d=m;else break}return d}
function startExam(){
 if(!NQ){toast('Chưa nạp được kho câu hỏi');return}
 const KT=window.NTS_KT;if(!KT){toast('Chưa nạp xong bộ ra đề, thử lại sau vài giây');return}
 const hat=KT.taoHat(),nhom=TK&&TK.nhom||'',de=KT.taoDe(DEQ,'chuan',hat,nhom),qs=de.cau.map(c=>BYID[c.id]);
 stopRun();run={type:'exam',hat,nhom,qs,ord:de.cau.map(c=>c.thuTu),ans:qs.map(()=>null),i:0,left:EXT,t0:Date.now(),confirm:false};
 openOv();$('#ovb').scrollTop=0;TM.play('thi');
 const r=run;r.iv=setInterval(()=>{if(run!==r){clearInterval(r.iv);return}r.left=Math.max(0,EXT-(Date.now()-r.t0));const t=document.getElementById('extm');if(t)t.textContent=mmss(r.left);if(!r.left)submitExam()},500);
}
function examAns(v){if(run.type!=='exam')return;run.ans[run.i]=+v;SFX.tap();if(run.i<run.qs.length-1&&!run.confirm)run.i++;renderOv();$('#ovb').scrollTop=0}
function examGo(v){const k=+v;if(run.type!=='exam'||k<0||k>=run.qs.length)return;run.i=k;renderOv();$('#ovb').scrollTop=0}
function submitExam(){
 const r=run;clearInterval(r.iv);let ok=0;const by={},bm={},bk={},miss=[];
 r.qs.forEach((q,k)=>{const p=r.ans[k],y=p===0;if(p!=null)mark(q,y);(bm[q.mk]=bm[q.mk]||{ok:0,n:0}).n++;(bk[q.k]=bk[q.k]||{ok:0,n:0}).n++;if(y){ok++;by[q.cd]=(by[q.cd]||0)+1;bm[q.mk].ok++;bk[q.k].ok++}else miss.push({q,p})});
 const muc=mucDat(bm),n=r.qs.length,pass=muc>=1;
 S.exams++;S.examBest=Math.max(S.examBest,ok);S.mucBest=Math.max(S.mucBest||0,muc);const xp=ok*4+muc*15;addXP(xp);if(muc>=3)award('sathach');if(pass){SFX.win();burst(16)}touchStreak();save();
 const than={loai:'chuan',nguon:'game',hat:r.hat,nhom:r.nhom,cau:r.qs.map(q=>q.id),batDau:r.t0,lamTrong:Math.round((EXT-r.left)/1000),traLoi:{}};r.qs.forEach((q,k)=>{if(r.ans[k]!=null)than.traLoi[q.id]=r.ans[k]});
 run={type:'examEnd',ok,n,by,bm,bk,muc,miss,xp,used:EXT-r.left,than,luu:'Đang lưu kết quả lên máy chủ…'};guiThi(run);renderOv();$('#ovb').scrollTop=0;if(g3&&pass)G3.react('win');
 const rr=run;setTimeout(()=>{if(run===rr)TM.play(pass?'thidat':'thichua')},pass?900:250);
}
function guiThi(e){
 e.guiLai=false;
 fetch('/api/kiemtra',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(e.than)}).then(x=>x.json().then(j=>{
  if(j.luu)e.luu='Đã lưu kết quả vào tài khoản của bạn trên máy chủ.';else{e.luu='Chưa lưu được: '+(j.error||j.ly||'lỗi máy chủ');e.guiLai=x.status===401||x.status>=500||x.ok}
 })).catch(()=>{e.luu='Chưa lưu được kết quả do mất kết nối.';e.guiLai=true}).then(()=>{if(run===e)renderOv()});
}
/* Phiếu kết quả thi thử: vẽ ra ảnh PNG để người học lưu lại hoặc gửi cho ban tổ chức lớp tập huấn */
function saveCert(){
 if(!run||run.type!=='examEnd')return;
 const W=1400,H=990,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),pass=run.muc>=1,d=new Date();
 x.fillStyle='#f9f1df';x.fillRect(0,0,W,H);
 const dc=window.NTS_MODELS&&NTS_MODELS.drumCanvas?NTS_MODELS.drumCanvas(512):null;if(dc){x.globalAlpha=.13;x.drawImage(dc,W/2-340,H/2-330,680,680);x.globalAlpha=1}
 x.fillStyle='#74140f';x.fillRect(0,0,W,30);x.fillRect(0,H-30,W,30);x.fillRect(0,0,30,H);x.fillRect(W-30,0,30,H);
 x.fillStyle='#d9a441';for(let i=30;i<W-30;i+=40)[15,H-15].forEach(y=>{x.beginPath();x.moveTo(i+20,y-11);x.lineTo(i+33,y);x.lineTo(i+20,y+11);x.lineTo(i+7,y);x.closePath();x.fill()});
 for(let i=30;i<H-30;i+=40)[15,W-15].forEach(px=>{x.beginPath();x.moveTo(px,i+9);x.lineTo(px+11,i+20);x.lineTo(px,i+31);x.lineTo(px-11,i+20);x.closePath();x.fill()});
 x.strokeStyle='#d9a441';x.lineWidth=4;x.strokeRect(52,52,W-104,H-104);x.lineWidth=1.5;x.strokeRect(62,62,W-124,H-124);
 const F='"Be Vietnam Pro",system-ui,sans-serif',D='Phudu,"Be Vietnam Pro",system-ui,sans-serif';
 const T=(t,y,f,col)=>{x.font=f;x.fillStyle=col||'#1d1509';x.textAlign='center';x.fillText(t,W/2,y,W-200)};
 T('NGHỊ TRƯỜNG SỐ',160,'800 46px '+D,'#8e1c15');
 T('Hành trình công chức số: tin học, chuyển đổi số, AI',204,'500 24px '+F,'#5a4722');
 T('PHIẾU KẾT QUẢ THI THỬ',318,'800 58px '+D,'#74140f');
 T('Ghi nhận',392,'400 26px '+F,'#5a4722');
 T(S.name||'Người học',472,'700 60px '+F);
 const r=ROLES.find(q=>q.id===S.role),tm=TEAMS.find(q=>q.id===S.team);
 T([r&&r.n,tm&&tm.n].filter(Boolean).join(' · '),520,'400 24px '+F,'#5a4722');
 T('đã hoàn thành bài thi thử '+run.n+' câu về tin học, chuyển đổi số và trí tuệ nhân tạo',598,'400 28px '+F);
 T(EXM[run.muc].toUpperCase()+' · '+run.ok+'/'+run.n+' câu đúng',690,'800 56px '+D,pass?'#1f6f4a':'#8e1c15');
 T('Thời gian làm bài '+mmss(run.used)+' · Ngày '+p2(d.getDate())+'/'+p2(d.getMonth()+1)+'/'+d.getFullYear()+' · Đạt mức k khi đúng từ 60% số câu ở mọi mức từ 1 đến k',752,'400 24px '+F,'#5a4722');
 T('Phiếu do trò chơi học tập tạo ra để người học tự theo dõi, không phải văn bản của cơ quan, tổ chức.',H-92,'400 20px '+F,'#7a6a45');
 const a=document.createElement('a');a.download='phieu-thi-thu-'+today()+'.png';a.href=c.toDataURL('image/png');document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500);toast('Đã tạo phiếu kết quả');
}

/* ---------- Trò chơi nhỏ ---------- */
function startTq(){stopRun();run={type:'tq',cards:shuffle(CARDS).slice(0,8),i:0,res:[],picked:null};openOv();$('#ovb').scrollTop=0}
function binTq(v){if(run.picked!=null)return;const ok=v===run.cards[run.i].b;run.picked=v;run.res.push(ok);S.answered++;if(ok){S.correct++;SFX.ok()}else SFX.bad();save();renderOv();toEnd()}
function nextTq(){
 if(run.i<7){run.i++;run.picked=null;renderOv();$('#ovb').scrollTop=0;return}
 const ok=run.res.filter(Boolean).length,xp=ok*5;S.tqBest=Math.max(S.tqBest,ok);addXP(xp);if(ok===8)award('thamquyen');daily('mini');touchStreak();save();
 run={type:'tqEnd',ok,xp};renderOv();$('#ovb').scrollTop=0;
}
function startQt(p){stopRun();run={type:'qt',p:+p,pool:shuffle(PROCS[+p].s.map((x,k)=>k)),placed:[],mis:0,wrong:null,xp:0};openOv();$('#ovb').scrollTop=0}
function stepQt(v){
 const i=+v;if(i===run.placed.length){run.placed.push(i);run.wrong=null;SFX.ok()}else{run.mis++;run.wrong=i;SFX.bad()}
 if(run.placed.length===PROCS[run.p].s.length){run.xp=Math.max(5,20-3*run.mis);addXP(run.xp);const b=S.qtBest[run.p];S.qtBest[run.p]=b==null?run.mis:Math.min(b,run.mis);if(run.mis===0)award('quytrinh');daily('mini');touchStreak();save()}
 renderOv();if(run.placed.length===PROCS[run.p].s.length)toEnd();
}
function startPic(){
 const by={};GAL.forEach((g,i)=>{if(!g.nq)(by[g.pl]=by[g.pl]||[]).push(i)});const places=Object.keys(by);if(places.length<4)return;
 const items=shuffle(places).slice(0,8).map(pl=>shuffle(by[pl])[0]);
 const opts=items.map(i=>shuffle([GAL[i].pl].concat(shuffle(places.filter(x=>x!==GAL[i].pl)).slice(0,3))));
 stopRun();run={type:'pic',items,opts,i:0,res:[],picked:null};openOv();$('#ovb').scrollTop=0;
}
function ansPic(v){if(run.type!=='pic'||run.picked!=null)return;const g=GAL[run.items[run.i]],ok=v===g.pl;run.picked=v;run.res.push(ok);S.answered++;if(ok){S.correct++;SFX.ok();burst(7)}else SFX.bad();save();renderOv();toEnd()}
function nextPic(){
 if(run.i<run.items.length-1){run.i++;run.picked=null;renderOv();$('#ovb').scrollTop=0;return}
 const ok=run.res.filter(Boolean).length,n=run.items.length,xp=ok*5+(ok===n?10:0);S.picBest=Math.max(S.picBest||0,ok);addXP(xp);if(ok>=7)award('matxu');daily('mini');touchStreak();save();if(ok>=7){SFX.win();burst(14)}
 run={type:'picEnd',ok,n,xp};renderOv();$('#ovb').scrollTop=0;
}
/* Trò "Ai giữ cương vị nào?": câu hỏi sinh từ dữ liệu bộ máy nên luôn khớp với mục Bộ máy */
function bmPool(){
 const H=BM.hdnd,Q=BM.dbqh,V=BM.vp,P=[],src='Theo Cổng thông tin điện tử Đoàn ĐBQH và HĐND tỉnh Thanh Hóa ngày '+BM.ngay+': ';
 const pick=(ok,pool,ex)=>{const o=shuffle([...new Set(pool)].filter(x=>x!==ok&&!(ex||[]).includes(x))).slice(0,3);return o.length===3?[ok].concat(o):null};
 const add=(q,a,why,p)=>{if(a&&new Set(a).size===4)P.push({q,a,why,p:p||null})};
 const ttN=H.tt.map(p=>p.ten),ttV=H.tt.map(p=>p.vt),pct=H.tt.filter(p=>/Phó Chủ tịch/.test(p.vt)).map(p=>p.ten);
 H.tt.forEach(p=>{const w=src+p.ten+', '+p.cv+'.';
  add(`Ai là ${p.vt} Thanh Hóa khóa ${H.khoa}, nhiệm kỳ ${H.nk}?`,pick(p.ten,ttN,/Phó Chủ tịch/.test(p.vt)?pct:[]),w);
  add(`Đại biểu ${p.ten} giữ cương vị nào trong Thường trực HĐND tỉnh khóa ${H.khoa}?`,pick(p.vt,ttV,/Phó Chủ tịch/.test(p.vt)?ttV.filter(v=>/Phó Chủ tịch/.test(v)):[]),w,p)});
 const qhN=Q.db.map(p=>p.ten),qhL=Q.db.filter(p=>p.vt).map(p=>p.ten);
 Q.db.filter(p=>p.vt).forEach(p=>add(`Ai là ${p.vt} Thanh Hóa khóa ${Q.khoa}?`,pick(p.ten,qhN,qhL),src+p.ten+', '+p.cv+'.'));
 const pho=[];H.ban.forEach(x=>x.tv.forEach(y=>{if(/^Phó Trưởng Ban|chuyên trách/.test(y.cv))pho.push(y.ten)}));
 H.ban.forEach(x=>{const ph=x.tv.filter(y=>/^Phó Trưởng Ban/.test(y.cv));if(ph.length===1)add(`Ai là Phó Trưởng ${x.n} HĐND tỉnh Thanh Hóa khóa ${H.khoa}?`,pick(ph[0].ten,pho,x.tv.map(y=>y.ten)),src+ph[0].ten+', Phó Trưởng '+x.n+' HĐND tỉnh.')});
 const chanh=V.ld.find(x=>/Chánh Văn phòng/.test(x.cv)&&!/Phó Chánh/.test(x.cv)),vpN=V.ld.filter(x=>x!==chanh).map(x=>x.ten);
 V.phong.forEach(p=>p.ns.forEach(x=>{if(/phòng/i.test(x.cv))vpN.push(x.ten)}));
 if(chanh)add(`Ai là Chánh ${V.ten}?`,pick(chanh.ten,vpN),src+chanh.ten+', '+chanh.cv+'.');
 const d1='Điều 1 Quy chế làm việc của Văn phòng: "'+V.vitri+'"';
 if(/tương đương Sở/.test(V.vitri))add('Theo Quy chế làm việc của Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa, Văn phòng là cơ quan như thế nào?',['Cơ quan tương đương Sở','Cơ quan tương đương phòng thuộc Sở','Đơn vị sự nghiệp công lập thuộc UBND tỉnh','Cơ quan chuyên môn thuộc UBND tỉnh'],d1);
 if(/chỉ đạo trực tiếp của Trưởng đoàn, Phó Trưởng đoàn đại biểu Quốc hội và Thường trực Hội đồng nhân dân tỉnh/.test(V.vitri))add('Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa chịu sự lãnh đạo, chỉ đạo trực tiếp của ai?',['Trưởng đoàn, Phó Trưởng đoàn ĐBQH và Thường trực HĐND tỉnh','Chủ tịch UBND tỉnh','Chánh Văn phòng UBND tỉnh','Giám đốc Sở Nội vụ'],d1);
 if(H.ban.length===4&&H.ban.some(x=>x.n==='Ban Dân tộc'))add(`HĐND tỉnh Thanh Hóa khóa ${H.khoa} có những Ban nào?`,[H.ban.map(x=>x.n).join(', '),'Ban Pháp chế, Ban Kinh tế - Ngân sách, Ban Văn hóa - Xã hội, Ban Đô thị','Ban Pháp chế, Ban Kinh tế, Ban Ngân sách, Ban Văn hóa - Xã hội','Ban Pháp chế, Ban Kinh tế - Xã hội, Ban Dân tộc, Ban Đô thị'],src+'Thường trực HĐND tỉnh có bốn Ủy viên là Trưởng Ban của '+H.ban.map(x=>x.n).join(', ')+'.');
 const num=(n,ds,dv)=>[n].concat(ds.map(d=>n+d)).map(x=>x+' '+dv);
 if(H.nk)add(`HĐND tỉnh Thanh Hóa khóa ${H.khoa} thuộc nhiệm kỳ nào?`,[H.nk].concat(['2021 - 2026','2025 - 2030','2027 - 2032','2024 - 2029'].filter(x=>x!==H.nk).slice(0,3)),src+'HĐND tỉnh Thanh Hóa khóa '+H.khoa+', nhiệm kỳ '+H.nk+'.');
 if(H.tk.dv>6)add(`Theo danh sách trên Cổng, đại biểu HĐND tỉnh khóa ${H.khoa} được bầu ở bao nhiêu đơn vị bầu cử?`,num(H.tk.dv,[-3,-1,3],'đơn vị'),src+'các đại biểu HĐND tỉnh khóa '+H.khoa+' ứng cử tại '+H.tk.dv+' đơn vị bầu cử.');
 if(Q.tk.dv>3)add(`Theo danh sách trên Cổng, đại biểu Quốc hội khóa ${Q.khoa} của tỉnh Thanh Hóa được bầu ở bao nhiêu đơn vị bầu cử?`,num(Q.tk.dv,[-2,-1,2],'đơn vị'),src+'các đại biểu Quốc hội khóa '+Q.khoa+' ứng cử tại '+Q.tk.dv+' đơn vị bầu cử trong tỉnh.');
 return P;
}
function startBmq(){
 if(!BM)return;const qs=shuffle(bmPool()).slice(0,8);if(qs.length<4){toast('Chưa đủ dữ liệu bộ máy');return}
 stopRun();run={type:'bmq',qs,ord:qs.map(()=>shuffle([0,1,2,3])),i:0,res:[],picked:null};openOv();$('#ovb').scrollTop=0;
}
function ansBmq(v){if(!run||run.type!=='bmq'||run.picked!=null)return;const ok=+v===0;run.picked=+v;run.res.push(ok);S.answered++;if(ok){S.correct++;SFX.ok();burst(7)}else SFX.bad();if(g3)G3.react(ok?'ok':'bad');save();renderOv();toEnd()}
function nextBmq(){
 if(run.i<run.qs.length-1){run.i++;run.picked=null;renderOv();$('#ovb').scrollTop=0;return}
 const ok=run.res.filter(Boolean).length,n=run.qs.length,xp=ok*5+(ok===n?10:0);S.bmBest=Math.max(S.bmBest||0,ok);addXP(xp);if(ok>=n-1)award('bomay');daily('mini');touchStreak();save();if(ok>=n-1){SFX.win();burst(14)}
 run={type:'bmqEnd',ok,n,xp};renderOv();$('#ovb').scrollTop=0;
}
function startMem(){
 const six=shuffle(STAGES).slice(0,6),deck=shuffle(six.concat(six).map(s=>({k:s.img,n:s.n,id:s.id})));
 stopRun();run={type:'mem',deck,open:[],found:[],moves:0,lock:false,xp:0,note:''};openOv();$('#ovb').scrollTop=0;
}
function flipMem(v){
 const r=run,i=+v;if(r.type!=='mem'||r.lock||r.open.includes(i)||r.found.includes(r.deck[i].k))return;
 r.open.push(i);SFX.flip();
 if(r.open.length===2){
  r.moves++;const [a,b]=r.open;
  if(r.deck[a].k===r.deck[b].k){r.found.push(r.deck[a].k);r.open=[];const s=STAGES[SIDX[r.deck[a].id]];r.note=s.n+': '+s.cap+'.';SFX.ok();
   if(r.found.length===6){r.xp=Math.max(8,30-2*Math.max(0,r.moves-6));addXP(r.xp);S.memBest=S.memBest?Math.min(S.memBest,r.moves):r.moves;if(r.moves<=10)award('tinhmat');daily('mini');touchStreak();save();SFX.win();burst(14)}
  }else{r.lock=true;setTimeout(()=>{if(run!==r)return;r.open=[];r.lock=false;renderOv()},850)}
 }
 renderOv();if(r.found.length===6)toEnd();
}

/* ---------- Sự kiện ---------- */
const ACT={
 tab:v=>{TM.stop();tab=v;confirmReset=false;SFX.tap();render();$('#main').scrollTop=0},
 pin:v=>{const i=+v;if(run)return;if(i===selSt)openInfo(i);else goSel(i)},
 'g-prev':()=>goSel(selSt-1),'g-next':()=>goSel(selSt+1),'g-enter':()=>openInfo(selSt),
 gfx:v=>{const was=S.gfx||'auto';if(v===was)return;S.gfx=v;save();if((v==='off')!==(was==='off')||(!g3&&v!=='off')){location.reload();return}if(g3)G3.setQuality(v==='low'?'low':'high');render()},
 'prac-start':()=>startPrac(),backup:()=>backup(),restore:()=>{const f=$('#rsf');if(f)f.click()},cert:()=>saveCert(),
 stage:v=>openInfo(v),play:startStage,ans:answerStage,next:nextStageQ,close:closeOv,l5050:life50,lhint:lifeHint,
 alv:v=>{arenaLv=+v;render()},
 'arena-start':startArena,aans:answerArena,
 'exam-start':startExam,'ex-ans':examAns,'ex-go':examGo,'ex-ask':()=>{run.confirm=true;renderOv();toEnd()},'ex-cancel':()=>{run.confirm=false;renderOv()},'ex-submit':submitExam,'ex-gui':()=>{if(run&&run.type==='examEnd'){run.luu='Đang lưu kết quả lên máy chủ…';guiThi(run);renderOv()}},
 'tq-start':startTq,'tq-bin':binTq,'tq-next':nextTq,
 'qt-start':startQt,'qt-step':stepQt,
 'mem-start':startMem,'mem-flip':flipMem,
 card:v=>{const i=+v;if(!S.cards.includes(STAGES[i].id)){openInfo(i);return}stopRun();run={type:'card',idx:i};openOv();$('#ovb').scrollTop=0},
 credits:()=>{stopRun();run={type:'credits'};openOv();$('#ovb').scrollTop=0},
 tm:v=>{if(TM.key===v){TM.stop();return}if(!S.snd){S.snd=true;save();renderTop()}tmHeard[v]=1;if(!(v==='loidau'?tmLoiDau():TM.play(v)))toast('Thiết bị này chưa có giọng đọc tiếng Việt')},
 vao:v=>{if(entered)return;if(v==='im')S.snd=false;else if(v==='tieng')S.snd=true;save();entered=true;const c=$('#chaoM');c.classList.add('off');setTimeout(()=>c.remove(),500);renderTop();SFX.drum();NH.sync();
  if(!S.role){if(!S.intro){S.intro=true;save()}openOnb()}else tmHello()},
 nhac:()=>{S.music=S.music===false;save();NH.sync();render()},
 'nhac-k':v=>{if(!NHDS.some(x=>x.k===v))return;S.nhacK=v;S.music=true;save();NH.sync();render()},
 'tm-tog':()=>{S.tm=S.tm==='off'?'on':'off';save();if(S.tm==='off')TM.stop();render()},
 'tm-g':v=>{if(!TMD||!TMD.giong[v])return;S.tmg=v;save();render();TM.play('thu')},
 'tm-q':()=>{S.tmq=!S.tmq;save();render()},
 kc:v=>kcOpen(v===''||v==null?(S.kc||0):v),'kc-go':v=>kcJump(v),'kc-tog':()=>{if(!run||run.type!=='kc')return;if(run.on)kcPause();else kcResume()},
 'kc-ch':v=>{const r=run;if(!r||r.type!=='kc')return;const c=KCD[r.i].c;if(+v<0)kcJump(r.i>KCC[c].a||!c?KCC[c].a:KCC[c-1].a);else if(c<KCC.length-1)kcJump(KCC[c+1].a)},
 'kc-snd':()=>{S.snd=true;if(S.tm==='off')S.tm='on';save();renderTop();if(run&&run.type==='kc')kcPlay()},
 snd:()=>{S.snd=!S.snd;save();if(S.snd)SFX.drum();else TM.stop();NH.sync();if(tab==='me'&&!run)render();else renderTop()},
 cine:()=>openCine(false),'cine-close':closeCine,
 photo:(v,b)=>openLb(v,b&&b.dataset.l),'lb-close':closeLb,'lb-go':lbGo,
 galf:v=>{galF=v;const y=$('#main').scrollTop;render();$('#main').scrollTop=y},
 'pic-start':startPic,'pic-ans':ansPic,'pic-next':nextPic,
 'bm-tab':v=>{bmTab=v;SFX.tap();render();$('#main').scrollTop=0},
 'bm-p':v=>{const [k,id]=String(v).split('-');if(!bmFind(k,id))return;stopRun();run={type:'bmp',kind:k,id:+id};openOv();$('#ovb').scrollTop=0},
 'bm-k':v=>{const [k,kk]=String(v).split('-');if(!BM||!BM.khoa[k])return;stopRun();run={type:'bmk',kind:k,k:kk};openOv();$('#ovb').scrollTop=0},
 'bmq-start':startBmq,'bmq-ans':ansBmq,'bmq-next':nextBmq,
 'tab-bm':()=>{closeOv();tab='bm';render();$('#main').scrollTop=0},
 'tab-disan':()=>{closeOv();tab='disan';render();$('#main').scrollTop=0},
 'cine-play':()=>{const v=$('#vid');if(v){v.muted=!S.snd;const p=v.play();if(p&&p.catch)p.catch(()=>{})}},
 'onb-open':openOnb,
 'onb-role':v=>{onb.role=v;document.querySelectorAll('.role').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))},
 'onb-done':()=>{S.role=onb.role;S.team=onb.team;save();$('#onb').classList.remove('on');render();SFX.drum();toast('Chào mừng '+S.name+'!');if(tmLoiDau()){S.hello=today();save()}},
 dx:async()=>{guiTienDo(true);try{await fetch('/api/taikhoan',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"viec":"dangxuat"}'})}catch(e){}try{localStorage.removeItem(KU)}catch(e){}location.reload()},
 reset:()=>{confirmReset=true;render()},
 'reset-no':()=>{confirmReset=false;render()},
 'reset-yes':()=>{const snd=S.snd;S=fresh();S.snd=snd;S.intro=true;S.moc=Date.now();S.name=TK.hoTen;confirmReset=false;save();tab='map';render();openOnb()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;if(b.tagName==='A')e.preventDefault();const f=ACT[b.dataset.act];if(f)f(b.dataset.v,b)});
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG')t.classList.add('gone')},true);
document.addEventListener('keydown',e=>{
 if($('#lb').classList.contains('on')){if(e.key==='Escape')closeLb();else if(e.key==='ArrowLeft')lbGo(-1);else if(e.key==='ArrowRight')lbGo(1);return}
 const typing=e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
 if(entered&&!run&&g3&&tab==='map'&&!typing&&!$('#onb').classList.contains('on')&&!$('#cine').classList.contains('on')){if(e.key==='ArrowLeft')goSel(selSt-1);else if(e.key==='ArrowRight')goSel(selSt+1)}
 if(!run||!ov.classList.contains('on'))return;
 if(e.key==='Escape'){closeOv();return}
 if(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(run.type==='kc'){if(e.key===' '&&!(e.target&&e.target.closest&&e.target.closest('button,summary'))){e.preventDefault();ACT['kc-tog']()}else if(e.key==='ArrowRight')ACT['kc-ch'](1);else if(e.key==='ArrowLeft')ACT['kc-ch'](-1);return}
 const k='abcd'.indexOf(e.key.toLowerCase());
 if(k>=0&&(run.type==='stage'||run.type==='arena'||run.type==='exam'||run.type==='pic'||run.type==='bmq')){const bs=document.querySelectorAll('#ovb .ans');if(bs[k]&&!bs[k].disabled)bs[k].click()}
 if(e.key==='Enter'){const n=document.querySelector('#ovb [data-act="next"],#ovb [data-act="tq-next"],#ovb [data-act="pic-next"],#ovb [data-act="bmq-next"]');if(n){e.preventDefault();n.click()}}
});

/* ---------- Điều phối 3D: đặt khung sa bàn đúng chỗ, chọn góc máy theo màn hình đang mở ---------- */
const V3D={info:2,card:2,kc:2,stage:1,result:1,arena:1}; /* màn hình có dải 3D trên điện thoại; 2 = dải cao */
function setWide(){wide=g3&&window.innerWidth>=1000;document.body.classList.toggle('wide',wide)}
function sync3d(){
 if(!g3)return;
 const rt=run&&ov.classList.contains('on')?run.type:null,strip=!wide&&rt?V3D[rt]:0,o3=$('#ov3d');
 o3.className='ov3d'+(strip?' on':'')+(strip===2?' tall':'');
 G3.mount(wide?$('#stage'):strip?o3:(!rt&&tab==='map')?$('#hero3d'):null);
 const onSt=rt==='info'||rt==='card'||rt==='stage'||rt==='result';let mode='map',i=selSt;
 if(rt){if(onSt){mode='focus';i=run.idx}else if(rt==='kc'){const st=KCD[run.i].st;if(st>=0){mode='focus';i=st}else mode='fly'}else if(rt==='arena')mode='fly';else if(/^(exam|tq|qt|bm)/.test(rt)){mode='focus';i=STAGES.length-1}else mode='idle'}
 else if(tab==='bm'&&BM){mode='focus';i=STAGES.length-1}
 else if(tab!=='map')mode='idle';
 G3.setView(mode,i);G3.setFree(wide||mode!=='map');if(rt==='kc'&&mode==='fly')G3.flyTo(run.fly||0);
 const nx=nextNode();
 G3.setStates(STAGES.map((s,k)=>({open:isOpen(k,1),stars:stv(s.id,1)+stv(s.id,2)+stv(s.id,3),cur:!!nx&&nx[0]===k})));
 G3.select(selSt);
 if(onSt||(rt==='kc'&&mode==='focus'))G3.setMascot(i,false);else G3.setMascot(nx?nx[0]:STAGES.length-1,mode==='map');
 renderHud();
}
function renderHud(){
 if(!g3)return;const rt=run&&ov.classList.contains('on')?run.type:null;let h='';
 const brand=`<div class="hbrand"><h1>Nghị trường số</h1><p>Hành trình công chức số: tin học, chuyển đổi số, AI</p></div>`;
 const capb=(i,more)=>{const s=STAGES[i];return `<div class="hbot"><div class="hcapb"><span class="eb">Chặng ${i+1} · ${s.t}</span><h2>${s.n}</h2>${more?`<p>${s.cap}</p>`:''}</div></div>`};
 if(rt==='kc'){const d=KCD[run.i];h=`<span></span><div class="hbot"><div class="hcapb"><span class="eb">Chương ${d.c+1}/${KCC.length} · ${kcPlace(d.st)}</span><h2>${esc(KCC[d.c].t)}</h2></div></div>`}
 else if(rt){
  if(rt==='info'||rt==='card')h='<span></span>'+capb(run.idx,wide);
  else if(wide&&(rt==='stage'||rt==='result'))h='<span></span>'+capb(run.idx,true);
  else if(wide)h=`<div class="htop">${brand}</div>`;
 }else if(tab==='map'){
  const i=selSt,s=STAGES[i],un=isOpen(i,1);
  const pills=[1,2,3].map(m=>{const o=isOpen(i,m),v=stv(s.id,m);return `<span class="pill ${v?'on':''}">${LV[m-1]} ${o?[0,1,2].map(k=>star(k<v)).join(''):LOCK}</span>`}).join('');
  h=`<div class="htop">${brand}${KCD?`<button class="hbtn" data-act="kc" data-v="" aria-label="Nghe chuyện kể dọc sông Mã">${PLAY}Kể chuyện</button>`:''}</div>
  <div class="hbot"><div class="hsel"><button class="hnav" data-act="g-prev" aria-label="Chặng trước" ${i?'':'disabled'}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
  <div class="hinfo"><span class="eb">Chặng ${i+1}/10 · ${s.t}</span><h3>${s.n}</h3></div>
  <button class="hnav" data-act="g-next" aria-label="Chặng sau" ${i<STAGES.length-1?'':'disabled'}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
  <div class="hgo"><span class="lv">${pills}</span><button class="btn sm" data-act="g-enter">${un?'Vào chặng':'Xem chặng'}</button></div></div>`;
 }else if(wide&&tab==='bm'&&BM)h=`<div class="htop">${brand}</div><div class="hbot"><div class="hcapb"><span class="eb">Địa chỉ cơ quan</span><h2>${esc((BM.coquan.diachi||'Phường Hạc Thành').split(',')[0].replace(/^p/,'P'))}</h2><p>Đoàn ĐBQH và HĐND tỉnh Thanh Hóa</p></div></div>`;
 else if(wide)h=`<div class="htop">${brand}</div>`;
 if(h!==hudC){hudC=h;G3.hud.innerHTML=h}
}
function goSel(i){if(!g3||i<0||i>=STAGES.length)return;selSt=i;SFX.tap();G3.select(i);renderHud()}
/* Chụp mô hình 3D làm hình đại diện cho huy hiệu chặng, thẻ di sản và linh vật */
function makeThumbs(){
 let i=0;const step=()=>{
  if(!g3)return;
  if(i<STAGES.length){const u=G3.thumb(i,360,360);if(u)THUMB[STAGES[i].img]=u;i++;setTimeout(step,40);return}
  const u=G3.thumb('voi',256,256);if(u)THUMB.voi=u;
  if(!run){const y=$('#main').scrollTop;render();$('#main').scrollTop=y}
 };step();
}
function boot3d(){
 const sp=$('#splash'),done=()=>{if(sp){sp.classList.add('off');setTimeout(()=>sp.remove(),600)}};
 if(!G3||!G3.init||S.gfx==='off'){done();return}
 requestAnimationFrame(()=>setTimeout(()=>{
  g3=G3.init({stages:STAGES.map(s=>({n:s.n})),quality:S.gfx||'auto',reduced:RM,onSelect:i=>{selSt=i;SFX.tap();renderHud()},onEnter:i=>{if(!run)openInfo(i)},onQuality:()=>{if(tab==='me'&&!run)render()}});
  if(g3){const nx=nextNode();selSt=nx?nx[0]:0;G3.select(selSt);G3.setMascot(selSt,false);render();if(run&&ov.classList.contains('on'))renderOv();setTimeout(makeThumbs,700)}
  done();
 },30));
}
let rzT=0;
window.addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{if(!g3)return;if((window.innerWidth>=1000)!==wide){render();if(run&&ov.classList.contains('on'))renderOv()}},150)});

/* ---------- Khởi động ---------- */
/* Phải đăng nhập mới vào được. Mất mạng thì người đã đăng nhập trước đó trên máy này vẫn học tiếp. */
async function hoiTK(){
 try{const x=await fetch('/api/taikhoan');if(!/json/.test(x.headers.get('content-type')||''))return{loi:'Máy chủ chưa có chức năng đăng nhập.'};const j=await x.json();
  if(j.tk)return j;try{localStorage.removeItem(KU)}catch(e){}return{loi:x.ok?'':j.error}
 }catch(e){let t=null;try{t=JSON.parse(localStorage.getItem(KU)||'null')}catch(e2){}return t&&t.u?{tk:t}:{loi:'Không kết nối được máy chủ. Lần đầu trên máy này cần có mạng để đăng nhập.'}}
}
function manDN(loi){
 return new Promise(xong=>{
  $('#chaoM').innerHTML=`<form class="cm dn" id="dnF"><svg class="dr" viewBox="0 0 200 200" aria-hidden="true">${drum(100,100,96,true)}</svg><h1>Nghị trường số</h1><p>Đăng nhập để vào học và thi thử</p>
  <label for="dnU">Tên đăng nhập</label><input type="text" id="dnU" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required><small>Tên + chữ cái đầu của họ, đệm. Ví dụ: Nguyễn Văn An là annv. Không dùng email.</small>
  <label for="dnM">Mật khẩu</label><input type="password" id="dnM" autocomplete="current-password" required><div class="dnl" id="dnL" role="alert">${esc(loi||'')}</div><button class="btn full" id="dnB">Đăng nhập</button><small>Quên mật khẩu: liên hệ Quản trị của Văn phòng.<br><a href="/#/okr?login=1" style="color:inherit">Quản trị đăng nhập bằng email tại hệ thống chính</a></small></form>`;
  const sp=$('#splash');if(sp)sp.remove();
  $('#dnF').addEventListener('submit',async e=>{e.preventDefault();const b=$('#dnB');b.disabled=true;$('#dnL').textContent='';
   try{const x=await fetch('/api/taikhoan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({viec:'dangnhap',u:$('#dnU').value.trim().toLowerCase(),mk:$('#dnM').value})});const j=await x.json();if(x.ok&&j.tk){xong(j.lanDau?await hoiDoiMK(j.tk,$('#dnM').value):j.tk);return}$('#dnL').textContent=j.error||'Không đăng nhập được.'}
   catch(err){$('#dnL').textContent='Không kết nối được máy chủ.'}b.disabled=false});
 });
}
/* Lần đầu đăng nhập: hỏi có đổi mật khẩu không (không đòi độ khó). Trả tài khoản sau khi đổi hoặc bỏ qua. */
function hoiDoiMK(t,cu){
 return new Promise(xong=>{
  $('#chaoM').innerHTML=`<form class="cm dn" id="mkF"><svg class="dr" viewBox="0 0 200 200" aria-hidden="true">${drum(100,100,96,true)}</svg><h1>Đổi mật khẩu?</h1><p>Đây là lần đầu <b>${esc(t.hoTen)}</b> đăng nhập và đang dùng mật khẩu mặc định. Bạn có muốn đổi không? Đặt mật khẩu nào cũng được.</p>
  <input type="text" value="${esc(t.u)}" autocomplete="username" readonly hidden><label for="mk1">Mật khẩu mới</label><input type="password" id="mk1" autocomplete="new-password" maxlength="72" required><label for="mk2">Nhập lại mật khẩu mới</label><input type="password" id="mk2" autocomplete="new-password" maxlength="72" required><div class="dnl" id="mkL" role="alert"></div><button class="btn full" id="mkB">Đổi mật khẩu</button><button type="button" class="btn full ghost" id="mkS">Không đổi, vào luôn</button></form>`;
  $('#mkS').addEventListener('click',()=>xong(t));
  $('#mkF').addEventListener('submit',async e=>{e.preventDefault();const m=$('#mk1').value;if(m!==$('#mk2').value){$('#mkL').textContent='Hai lần nhập chưa giống nhau.';return}const b=$('#mkB');b.disabled=true;$('#mkL').textContent='';
   try{const x=await fetch('/api/taikhoan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({viec:'doimk',cu,moi:m})});const j=await x.json();if(x.ok&&j.tk){xong(j.tk);return}$('#mkL').textContent=j.error||'Chưa đổi được mật khẩu.'}
   catch(err){$('#mkL').textContent='Không kết nối được máy chủ.'}b.disabled=false});
 });
}
async function start(){
 const h=await hoiTK();await moKho(h.tk||await manDN(h.loi));
 $('#bgart').innerHTML=drum(180,260,300,false)+drum(1430,760,340,false);
 if(ARTS){const ad=$('#adefs');if(ad)ad.innerHTML=ARTS.defs}
 /* Ảnh ngoài (Commons) bị chặn ở một số nơi nhúng trang: thử một ảnh, nếu không nạp được thì chỉ dùng ảnh có sẵn trong kho */
 const rem=GAL_ALL.find(g=>/^https?:/.test(g.th));
 if(rem){const t=new Image();let done=false;const fail=()=>{if(done)return;done=true;GAL=GAL_ALL.filter(g=>!/^https?:/.test(g.src));HERO=HERO.filter(s=>!(CRED[s.img]&&CRED[s.img].url));heroI=0;if(!run)render()};t.onload=()=>{done=true};t.onerror=fail;setTimeout(()=>{if(!t.complete||!t.naturalWidth)fail()},15000);t.src=rem.th}
 render();
 $('#chaoM').innerHTML=`<div class="cm"><svg class="dr" viewBox="0 0 200 200" aria-hidden="true">${drum(100,100,96,true)}</svg><h1>Nghị trường số</h1><p>Hành trình công chức số: tin học, chuyển đổi số, AI</p><button class="btn" data-act="vao" data-v="" id="vaoB">${PLAY}Vào nghị trường</button><button class="im" data-act="vao" data-v="${S.snd?'im':'tieng'}">${S.snd?'Vào và tắt tiếng':'Vào và bật tiếng'}</button><small>${S.snd?'Có lời thuyết minh và nhạc nền.':'Âm thanh đang tắt.'}<br>Tác giả: Hà Ngọc Sơn, Phó Chánh Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa</small></div>`;
 try{$('#vaoB').focus({preventScroll:true})}catch(e){}
 boot3d();
 if(/^https?:$/.test(location.protocol)){const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.appendChild(l)}
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
start();
}
