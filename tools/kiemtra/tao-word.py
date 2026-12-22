# Sinh tệp Word "Bộ câu hỏi" (câu hỏi ở trước, đáp án + giải thích ở cuối) cho nút tải về ở #/kiemtra.
# Chạy lại MỖI KHI SỬA src/lib/kiemTraNganHang.js:  python3 tools/kiemtra/tao-word.py
# Cần: python-docx, node, LibreOffice (soffice) + pdftotext để tính số trang của mục lục (dựng hai lượt).
import json,random,re,subprocess,os,shutil,tempfile
from docx import Document
from docx.shared import Pt,Cm,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH as AL
from docx.oxml import OxmlElement as E, parse_xml
from docx.oxml.ns import qn,nsdecls
GOC=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
JS='''const [a,b,c]=await Promise.all(['kiemTraNganHang','kiemTra','kiemTraTaiKhoan'].map(x=>import(process.argv[1]+'/src/lib/'+x+'.js')));
process.stdout.write(JSON.stringify({N:a.NGAN_HANG,LINH_VUC:b.LINH_VUC,CHU_DE:b.CHU_DE,MUC:b.MUC,NHOM_CD:c.NHOM_CD}))'''
D=json.loads(subprocess.run(['node','--input-type=module','-e',JS,GOC],check=True,capture_output=True,text=True).stdout);N=D['N']
TEN='Bo-cau-hoi-on-tap-nang-luc-so.docx';TAM=tempfile.mkdtemp();OUT=os.path.join(TAM,TEN)
F='Times New Roman';XAM=RGBColor(0x59,0x59,0x59)
fmt=lambda n:f'{n:,}'.replace(',','.')
def dung(trang):
  d=Document();s=d.sections[0]
  s.page_width,s.page_height=Cm(21),Cm(29.7);s.top_margin=s.bottom_margin=Cm(2);s.left_margin=Cm(3);s.right_margin=Cm(2);s.footer_distance=s.header_distance=Cm(1)
  s.different_first_page_header_footer=True
  st=d.styles
  def kieu(n,sz,b=False,i=False,bf=0,af=0,kn=False,al=None,ls=1.05,color=None):
    x=st[n] if n in [q.name for q in st] else st.add_style(n,1)
    x.font.name=F;rp=x.element.get_or_add_rPr();rf=rp.find(qn('w:rFonts'))
    for k in list(rf.attrib):del rf.attrib[k]
    for k in('ascii','hAnsi','cs','eastAsia'):rf.set(qn('w:'+k),F)
    x.font.size=Pt(sz);x.font.bold=b;x.font.italic=i;x.font.color.rgb=color or RGBColor(0,0,0)
    p=x.paragraph_format;p.space_before=Pt(bf);p.space_after=Pt(af);p.keep_with_next=kn;p.line_spacing=ls;p.widow_control=True
    if al is not None:p.alignment=al
    return x
  kieu('Normal',13,af=6,ls=1.15)
  l=E('w:lang');l.set(qn('w:val'),'vi-VN');st['Normal'].element.get_or_add_rPr().append(l)
  kieu('Heading 1',16,True,bf=0,af=12,kn=True,al=AL.CENTER)
  kieu('Heading 2',14,True,bf=6,af=6,kn=True)
  kieu('Heading 3',13,True,True,bf=12,af=4,kn=True)
  kieu('Câu hỏi',12.5,bf=9,af=2,kn=True,al=AL.JUSTIFY)
  x=kieu('Phương án',12.5,af=1,kn=True);x.paragraph_format.left_indent=Cm(1.3);x.paragraph_format.first_line_indent=Cm(-.6);x.paragraph_format.tab_stops.add_tab_stop(Cm(1.3));
  x=kieu('Đáp án',12,bf=0,af=4,al=AL.JUSTIFY);x.paragraph_format.keep_together=True
  for n in('TOC 1','TOC 2'):
    x=kieu(n,12.5,n=='TOC 1',bf=5 if n=='TOC 1' else 0,af=1);x.paragraph_format.tab_stops.add_tab_stop(Cm(16),2,1)
    if n=='TOC 2':x.paragraph_format.left_indent=Cm(.6);x.paragraph_format.right_indent=Cm(1)
  P=lambda t='',k=None,**r:(lambda p:(p.add_run(t) if t else None,p)[1])(d.add_paragraph(style=k))
  def fld(p,ins,kq,**k):
    for t,v in(('begin',0),('i',ins),('separate',0),('t',kq),('end',0)):
      r=p.add_run()
      if t=='i':e=E('w:instrText');e.set(qn('xml:space'),'preserve');e.text=v;r._r.append(e)
      elif t=='t':r.text=v
      else:e=E('w:fldChar');e.set(qn('w:fldCharType'),t);r._r.append(e)
  def giua(t,sz,b=False,i=False,bf=0,af=0):
    p=P();p.alignment=AL.CENTER;p.paragraph_format.space_before=Pt(bf);p.paragraph_format.space_after=Pt(af);r=p.add_run(t);r.font.size=Pt(sz);r.bold=b;r.italic=i;return p
  # Bìa
  giua('VĂN PHÒNG ĐOÀN ĐẠI BIỂU QUỐC HỘI VÀ',14,True);p=giua('HỘI ĐỒNG NHÂN DÂN TỈNH THANH HÓA',14,True)
  giua('BỘ CÂU HỎI',26,True,bf=190,af=6);giua('KIỂM TRA TRÌNH ĐỘ TIN HỌC,',20,True);giua('CHUYỂN ĐỔI SỐ, TRÍ TUỆ NHÂN TẠO',20,True,af=14)
  giua('Đáp án và giải thích ở phần cuối tài liệu',15,i=True,af=10);giua(f'{fmt(len(N))} câu hỏi · {len(D["CHU_DE"])} chủ đề · 4 mức trình độ',14)
  giua('Thanh Hóa, tháng 12 năm 2026',13,i=True,bf=250)
  # Giới thiệu
  p=P('GIỚI THIỆU');p.alignment=AL.CENTER;p.paragraph_format.page_break_before=True;p.runs[0].bold=True;p.runs[0].font.size=Pt(16);p.paragraph_format.space_after=Pt(12)
  rieng=sum('dt' in q for q in N)
  for t in(f'Bộ câu hỏi dùng để kiểm tra, tự đánh giá trình độ tin học, chuyển đổi số và trí tuệ nhân tạo (AI) của cán bộ, công chức phục vụ hoạt động của Đoàn đại biểu Quốc hội và Hội đồng nhân dân tỉnh. Bộ câu hỏi gồm {fmt(len(N))} câu trắc nghiệm, chia thành 4 phần, {len(D["CHU_DE"])} chủ đề; mỗi chủ đề có câu hỏi ở đủ 4 mức, từ cơ bản đến nâng cao.',
    f'Trong đó, {fmt(rieng)} câu gắn với chức danh, nhiệm vụ cụ thể và có ghi rõ nhóm chức danh ở cuối câu hỏi.',
    'Mỗi câu có 4 phương án, chỉ một phương án đúng. Đáp án và giải thích xếp theo đúng số thứ tự câu ở phần cuối tài liệu; khi đọc trên máy, bấm vào số câu để chuyển nhanh giữa câu hỏi và đáp án. Trên phần mềm, thứ tự phương án được đảo ngẫu nhiên nên có thể khác tài liệu này.',
    'Bốn mức trong tài liệu là độ khó của câu hỏi, dùng để ôn tập; không phải 04 bậc năng lực số theo Kế hoạch số 1819/KH-HĐND ngày 26/11/2026 của Thường trực HĐND tỉnh.'):
    p=P(t);p.alignment=AL.JUSTIFY;p.paragraph_format.first_line_indent=Cm(1)
  p=P('Số câu hỏi theo chủ đề và mức trình độ');p.runs[0].bold=True;p.paragraph_format.space_before=Pt(8);p.paragraph_format.keep_with_next=True
  W=[8.4,1.45,1.75,1.3,1.75,1.35];t=d.add_table(rows=0,cols=6);t.style='Table Grid';t.autofit=False
  for g,wd in zip(t._tbl.tblGrid,W):g.set(qn('w:w'),str(round(wd*567)))
  def dong(v,b=False,nen=None):
    r=t.add_row();r._tr.get_or_add_trPr().append(E('w:cantSplit'))
    for i,(c,x) in enumerate(zip(r.cells,v)):
      c.width=Cm(W[i]);p=c.paragraphs[0];p.paragraph_format.space_after=Pt(1);p.paragraph_format.space_before=Pt(1);p.paragraph_format.line_spacing=1
      if i:p.alignment=AL.CENTER
      q=p.add_run(str(x));q.font.size=Pt(11.5);q.bold=b
      if nen:c._tc.get_or_add_tcPr().append(parse_xml(f'<w:shd {nsdecls("w")} w:val="clear" w:color="auto" w:fill="{nen}"/>'))
      c.vertical_alignment=1
    return r
  r=dong(['Chủ đề']+[m['ngan'] for m in D['MUC']]+['Tổng'],True,'DDE6F0');r._tr.get_or_add_trPr().append(E('w:tblHeader'))
  dem=lambda f:[sum(f(q) and q['m']==m for q in N) for m in(1,2,3,4)]
  for lv in D['LINH_VUC']:
    c=[x['id'] for x in D['CHU_DE'] if x['lv']==lv['id']];v=dem(lambda q:q['cd'] in c);dong([lv['ten']]+v+[sum(v)],True,'F2F2F2')
    for x in D['CHU_DE']:
      if x['lv']==lv['id']:v=dem(lambda q:q['cd']==x['id']);dong([x['ten']]+v+[sum(v)])
  v=dem(lambda q:True);dong(['Tổng cộng']+v+[fmt(sum(v))],True,'DDE6F0')
  # Mục lục
  muc=[];k=0
  for i,lv in enumerate(D['LINH_VUC']):
    muc.append((1,f'PHẦN {["I","II","III","IV"][i]}. {lv["ten"].upper()}',lv['id']))
    for x in D['CHU_DE']:
      if x['lv']==lv['id']:k+=1;muc.append((2,f'Chủ đề {k}. {x["ten"]}',x['id']))
  muc.append((1,'ĐÁP ÁN VÀ GIẢI THÍCH','DA'));k=0
  for x in D['CHU_DE']:k+=1;muc.append((2,f'Đáp án chủ đề {k}. {x["ten"]}','DA'+x['id']))
  p=P('MỤC LỤC');p.alignment=AL.CENTER;p.paragraph_format.page_break_before=True;p.runs[0].bold=True;p.runs[0].font.size=Pt(16)
  for j,(c,ten,id) in enumerate(muc):
    p=d.add_paragraph(style=f'TOC {c}')
    if j==0:
      for tt,v in(('begin',0),('i','TOC \\o "1-2" \\h \\z \\u'),('separate',0)):
        r=p.add_run()
        if tt=='i':e=E('w:instrText');e.set(qn('xml:space'),'preserve');e.text=v
        else:e=E('w:fldChar');e.set(qn('w:fldCharType'),tt)
        r._r.append(e)
    h=E('w:hyperlink');h.set(qn('w:anchor'),'_Toc_'+id);h.set(qn('w:history'),'1');n0=len(p._p);p.add_run(ten);p.add_run('\t');fld(p,f'PAGEREF _Toc_{id} \\h',str(trang.get(id,'1')))
    rs=list(p._p)[n0:]
    p._p.append(h)
    for r in rs:h.append(r)
    if j==len(muc)-1:
      r=p.add_run();e=E('w:fldChar');e.set(qn('w:fldCharType'),'end');r._r.append(e)
  # Câu hỏi
  def nut(p,chu,ten,toi):
    a=E('w:bookmarkStart');nut.n+=1;a.set(qn('w:id'),str(nut.n));a.set(qn('w:name'),ten);b=E('w:bookmarkEnd');b.set(qn('w:id'),str(nut.n))
    h=E('w:hyperlink');h.set(qn('w:anchor'),toi);h.set(qn('w:history'),'1');q=p.add_run(chu);q.bold=True;p._p.append(a);p._p.append(h);h.append(q._r);p._p.append(b)
  nut.n=1000;giai={}
  rng=random.Random(20261222);tui=[];so=0;bid=100;dapan={};ten={x['id']:x['ten'] for x in D['NHOM_CD']}
  for c,t0,id in muc:
    p=d.add_paragraph(t0.replace('HỒ SƠ CÔNG VIỆC','HỒ\u00a0SƠ\u00a0CÔNG\u00a0VIỆC'),style=f'Heading {c}');bid+=1
    truoc=muc[muc.index((c,t0,id))-1] if muc[0]!=(c,t0,id) else None
    if c==1 or (truoc[0]!=1 and id[:2]!='DA'):p.paragraph_format.page_break_before=True
    a=E('w:bookmarkStart');a.set(qn('w:id'),str(bid));a.set(qn('w:name'),'_Toc_'+id);b=E('w:bookmarkEnd');b.set(qn('w:id'),str(bid));p._p.insert(1,a);p._p.append(b)
    if c==1:continue
    if id[:2]=='DA':
      for n1,(m1,v1,g1) in giai[id[2:]]:
        p=d.add_paragraph(style='Đáp án');nut(p,f'Câu {n1}.',f'D{n1}',f'C{n1}');p.add_run(f' {v1}. ').bold=True;p.add_run(g1+' ')
        z=p.add_run('['+m1+']');z.font.size=Pt(9.5);z.font.color.rgb=XAM
      continue
    for M in D['MUC']:
      cau=[q for q in N if q['cd']==id and q['m']==M['m']]
      d.add_paragraph(f'{M["ten"].replace(" — "," – ")} ({len(cau)} câu)',style='Heading 3')
      for q in cau:
        so+=1
        if not tui:tui=[0,1,2,3]*2;rng.shuffle(tui)
        v=tui.pop();sai=q['a'][1:];rng.shuffle(sai);pa=sai[:v]+[q['a'][0]]+sai[v:];dapan[so]=(q['id'],'ABCD'[v])
        p=d.add_paragraph(style='Câu hỏi');nut(p,f'Câu {so}.',f'C{so}',f'D{so}');p.add_run(' '+q['q'])
        if 'dt' in q:
          z=p.add_run(' [Dành cho: '+'; '.join(ten[z] for z in q['dt'])+']');z.font.size=Pt(10);z.font.color.rgb=XAM
        for i,x in enumerate(pa):
          p=d.add_paragraph(style='Phương án');p.add_run(f'{"ABCD"[i]}.\t{x}')
          if i==3:p.paragraph_format.keep_with_next=False
        giai.setdefault(id,[]).append((so,(q['id'],'ABCD'[v],q['g'].strip())))
  p=s.footer.paragraphs[0];p.alignment=AL.CENTER;fld(p,'PAGE','2')
  for r in p.runs:r.font.size=Pt(12)
  cp=d.core_properties;cp.title='Bộ câu hỏi kiểm tra trình độ tin học, chuyển đổi số, trí tuệ nhân tạo (đáp án, giải thích ở cuối)';cp.author='Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa';cp.comments='';cp.language='vi-VN'
  z=d.settings.element.find(qn('w:zoom'));z.set(qn('w:percent'),'100')
  d.save(OUT);return muc
def pdf():
  subprocess.run(['soffice','--headless','--convert-to','pdf','--outdir',TAM,OUT],check=True,capture_output=True)
  return subprocess.run(['pdftotext','-layout',OUT.replace('docx','pdf'),'-'],capture_output=True,text=True).stdout.split('\f')
muc=dung({});T=[re.sub(r'\s+',' ',x) for x in pdf()];tr={}
for c,t,id in muc:
  tr[id]=max(i+1 for i,x in enumerate(T) if (t[:28] in x))
dung(tr);dich=os.path.join(GOC,'public','kiem-tra',TEN);os.makedirs(os.path.dirname(dich),exist_ok=True);shutil.copy(OUT,dich);shutil.rmtree(TAM)
print(dich,fmt(len(N)),'câu',len(T)-1,'trang')
