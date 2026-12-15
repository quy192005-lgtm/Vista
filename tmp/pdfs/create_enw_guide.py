from reportlab.lib import colors
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, KeepTogether, HRFlowable)
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from pathlib import Path

OUT = Path('output/pdf/ENW_Writing_Grammar_Study_Guide.pdf')
pdfmetrics.registerFont(TTFont('Arial', r'C:\Windows\Fonts\arial.ttf'))
pdfmetrics.registerFont(TTFont('Arial-Bold', r'C:\Windows\Fonts\arialbd.ttf'))
pdfmetrics.registerFont(TTFont('Arial-Italic', r'C:\Windows\Fonts\ariali.ttf'))

NAVY=HexColor('#172554'); BLUE=HexColor('#2563EB'); SKY=HexColor('#EAF3FF')
TEAL=HexColor('#0F766E'); MINT=HexColor('#E8F8F3'); ORANGE=HexColor('#EA580C')
PEACH=HexColor('#FFF2E8'); PURPLE=HexColor('#7C3AED'); LAV=HexColor('#F2EDFF')
INK=HexColor('#172033'); MUTED=HexColor('#526079'); LINE=HexColor('#D9E2F0'); WHITE=colors.white

styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name='BodyVN', fontName='Arial', fontSize=9.2, leading=13, textColor=INK, spaceAfter=5))
styles.add(ParagraphStyle(name='SmallVN', fontName='Arial', fontSize=7.8, leading=10.7, textColor=INK))
styles.add(ParagraphStyle(name='H1VN', fontName='Arial-Bold', fontSize=19, leading=23, textColor=NAVY, spaceBefore=3, spaceAfter=9))
styles.add(ParagraphStyle(name='H2VN', fontName='Arial-Bold', fontSize=13.5, leading=17, textColor=BLUE, spaceBefore=7, spaceAfter=6))
styles.add(ParagraphStyle(name='H3VN', fontName='Arial-Bold', fontSize=10.5, leading=13, textColor=TEAL, spaceBefore=5, spaceAfter=4))
styles.add(ParagraphStyle(name='TableVN', fontName='Arial', fontSize=7.6, leading=10.2, textColor=INK))
styles.add(ParagraphStyle(name='TableHead', fontName='Arial-Bold', fontSize=7.8, leading=10, textColor=WHITE, alignment=TA_LEFT))
styles.add(ParagraphStyle(name='Quote', fontName='Arial-Italic', fontSize=9, leading=12.5, textColor=NAVY, leftIndent=8, rightIndent=8))
styles.add(ParagraphStyle(name='CoverTitle', fontName='Arial-Bold', fontSize=28, leading=33, textColor=WHITE, alignment=TA_CENTER))
styles.add(ParagraphStyle(name='CoverSub', fontName='Arial', fontSize=12, leading=17, textColor=WHITE, alignment=TA_CENTER))

def P(text, style='BodyVN'): return Paragraph(text, styles[style])
def cell(text): return P(text, 'TableVN')
def head(text): return P(text, 'TableHead')

def table(headers, rows, widths, accent=BLUE):
    data=[[head(x) for x in headers]]+[[cell(x) for x in row] for row in rows]
    t=Table(data, colWidths=widths, repeatRows=1, hAlign='LEFT')
    t.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),accent),('VALIGN',(0,0),(-1,-1),'TOP'),
        ('GRID',(0,0),(-1,-1),0.45,LINE),('LEFTPADDING',(0,0),(-1,-1),5),
        ('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),5),
        ('BOTTOMPADDING',(0,0),(-1,-1),5),
        ('ROWBACKGROUNDS',(0,1),(-1,-1),[WHITE,HexColor('#F8FAFD')])]))
    return t

def box(title, body, bg=MINT, accent=TEAL):
    inner=[[P(title,'H3VN')],[P(body,'BodyVN')]]
    t=Table(inner, colWidths=[172*mm])
    t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),bg),('BOX',(0,0),(-1,-1),1,accent),
        ('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),
        ('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6)]))
    return t

def bullets(items):
    return [P('• '+x) for x in items]

class NumberedCanvas(canvas.Canvas):
    def __init__(self,*args,**kwargs): canvas.Canvas.__init__(self,*args,**kwargs); self._saved=[]
    def showPage(self): self._saved.append(dict(self.__dict__)); self._startPage()
    def save(self):
        n=len(self._saved)
        for state in self._saved:
            self.__dict__.update(state); self.draw_page(n); canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)
    def draw_page(self,n):
        if self._pageNumber==1: return
        self.saveState(); self.setStrokeColor(LINE); self.line(20*mm,14*mm,190*mm,14*mm)
        self.setFont('Arial',7.5); self.setFillColor(MUTED)
        self.drawString(20*mm,9*mm,'ENW Writing • Grammar Study Guide')
        self.drawRightString(190*mm,9*mm,f'{self._pageNumber} / {n}')
        self.restoreState()

story=[]
# Cover
cover=Table([[P('ENW WRITING','CoverSub')],[Spacer(1,6*mm)],[P('NGỮ PHÁP TRỌNG TÂM','CoverTitle')],
             [Spacer(1,3*mm)],[P('Công thức gọn • Ví dụ song ngữ • Lỗi dễ tránh','CoverSub')],
             [Spacer(1,16*mm)],[P('STUDY GUIDE','CoverSub')]], colWidths=[170*mm], rowHeights=[18*mm,8*mm,30*mm,7*mm,20*mm,25*mm,15*mm])
cover.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),NAVY),('ALIGN',(0,0),(-1,-1),'CENTER'),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('BOX',(0,0),(-1,-1),2,BLUE)]))
story += [Spacer(1,30*mm),cover,Spacer(1,14*mm),box('Cách dùng tài liệu','1) Học công thức. 2) Đọc ví dụ tiếng Anh trước. 3) Tự dịch. 4) Viết một câu mới cùng cấu trúc. 5) Dùng checklist cuối tài liệu để tự sửa bài.',SKY,BLUE),PageBreak()]

story += [P('1. Các thì thường dùng','H1VN'), P('Trong bài luận học thuật, <b>hiện tại đơn</b> thường là lựa chọn mặc định để nêu nhận định chung. Chỉ đổi thì khi có mốc thời gian hoặc mục đích rõ ràng.')]
rows=[
('<b>Hiện tại đơn</b><br/>S + V(s/es)','Quan điểm, sự thật chung, tác động','<i>Competition encourages applicants to improve their skills.</i><br/>Cạnh tranh thúc đẩy ứng viên cải thiện kỹ năng.'),
('<b>Quá khứ đơn</b><br/>S + V2/ed','Sự việc đã kết thúc; có mốc quá khứ','<i>Last semester, our class completed a group project.</i><br/>Học kỳ trước, lớp đã hoàn thành một dự án nhóm.'),
('<b>Hiện tại hoàn thành</b><br/>S + have/has + V3','Thay đổi kéo dài đến hiện tại; since, for, in recent years','<i>AI tools have become more common in education.</i><br/>Công cụ AI đã trở nên phổ biến hơn trong giáo dục.'),
('<b>Hiện tại tiếp diễn</b><br/>S + am/is/are + V-ing','Xu hướng đang diễn ra','<i>More employees are choosing to work from home.</i><br/>Ngày càng nhiều nhân viên chọn làm việc tại nhà.'),
]
story += [table(['Thì & công thức','Khi nào dùng?','Ví dụ'],rows,[37*mm,49*mm,86*mm]),Spacer(1,5*mm),box('Lỗi cần tránh','<b>AI can helps students.</b> ✗ → <b>AI can help students.</b> ✓<br/>Sau modal verb dùng động từ nguyên mẫu. Với mốc đã kết thúc như <i>last semester</i>, dùng quá khứ đơn.',PEACH,ORANGE)]

story += [P('2. Modal verbs - nói đúng mức độ','H1VN'),P('<b>Công thức:</b> S + modal verb + V nguyên mẫu. Bị động: modal + be + V3. Modal verbs giúp tránh khẳng định quá chắc khi bằng chứng chưa đủ.')]
modal=[
('<b>can</b>','Khả năng / lợi ích có thể đạt','<i>Internships can help students gain practical experience.</i>'),
('<b>could</b>','Đề xuất phương án, nhẹ hơn should','<i>Universities could offer evening classes.</i>'),
('<b>may / might</b>','Hệ quả có thể xảy ra; might thường dè dặt hơn','<i>Working long hours may affect academic performance.</i>'),
('<b>should</b>','Khuyến nghị','<i>Schools should teach students to verify online information.</i>'),
('<b>must</b>','Nghĩa vụ / quan điểm rất mạnh','<i>Companies must protect customers’ personal information.</i>'),
('<b>will</b>','Dự đoán hoặc kết quả tin sẽ xảy ra','<i>If the library opens later, students will have more time.</i>'),
('<b>would</b>','Kết quả trong tình huống giả định','<i>If fees were lower, more families would afford the courses.</i>')]
story += [table(['Modal','Mức độ / chức năng','Ví dụ'],modal,[28*mm,57*mm,87*mm],PURPLE),Spacer(1,5*mm),box('Mẹo viết cân bằng','Khi tác động tùy từng người, <b>may</b> thường hợp lý hơn: <i>AI may weaken independent thinking if students rely on it for every assignment.</i> Câu này nêu cả nguy cơ và điều kiện.',LAV,PURPLE)]

story += [PageBreak(),P('3. Câu so sánh','H1VN')]
comp=[('So sánh hơn','adj-er + than / more + adj + than','<i>Working from home can be cheaper than commuting every day.</i>'),('So sánh bằng','as + adj + as','<i>Practical experience can be as valuable as a degree.</i>'),('So sánh nhất','the + adj-est / the most + adj','<i>One of the most effective ways is to reuse containers.</i>'),('Số lượng','fewer + N đếm được / less + N không đếm được','<i>Remote workers have fewer meetings and spend less time commuting.</i>')]
story += [table(['Loại','Cấu trúc','Ví dụ'],comp,[35*mm,60*mm,77*mm]),Spacer(1,4*mm),box('Dùng cho đề “outweigh”','Nêu phép so sánh rồi giải thích tiêu chí: <i>The savings in commuting time are more significant than the loss of spontaneous interaction because...</i>',SKY,BLUE)]

story += [P('4. Câu điều kiện','H1VN')]
conds=[('0 - quan hệ thường đúng','If + hiện tại đơn, hiện tại đơn','<i>If students skip practice, they miss opportunities to improve.</i>'),('1 - khả năng thực tế','If + hiện tại đơn, will/can/may + V','<i>If universities offer internships, students can gain experience.</i>'),('2 - giả định hiện tại/tương lai','If + quá khứ đơn, would/could + V','<i>If transport were cheaper, more people would use it.</i>'),('3 - giả định quá khứ','If + had + V3, would have + V3','<i>If I had planned earlier, I would have had more time.</i>')]
story += [table(['Loại','Công thức','Ví dụ'],conds,[42*mm,58*mm,72*mm],TEAL),Spacer(1,4*mm),box('Ghi nhớ','Ưu tiên loại 1 khi viết giải pháp. Không đặt <b>will</b> trong mệnh đề if ở mẫu thông thường: <i>If schools offer support, students will improve.</i>',MINT,TEAL)]

story += [PageBreak(),P('5. Mệnh đề quan hệ','H1VN')]
rels=[('<b>who</b>','Người','<i>Students who work part-time often have less time to study.</i>'),('<b>that / which</b>','Vật / sự việc','<i>Courses that include projects can prepare students for work.</i>'),('<b>whose</b>','Sở hữu','<i>Students whose families need support may seek part-time work.</i>'),('<b>where</b>','Nơi chốn','<i>Schools should create spaces where students can study together.</i>'),('<b>, which</b>','Bổ sung hệ quả cho cả ý trước','<i>AI provides immediate feedback, which helps students revise.</i>')]
story += [table(['Từ nối','Chỉ','Ví dụ'],rels,[30*mm,42*mm,100*mm],PURPLE),Spacer(1,5*mm),box('Dấu phẩy đổi nghĩa','<i>Students who work part-time...</i> = chỉ nhóm làm thêm. <i>The new library, which opened last month,...</i> = phần giữa hai dấu phẩy chỉ là thông tin bổ sung.',LAV,PURPLE)]

story += [P('6. Although, despite, even if','H1VN')]
links=[('<b>although / though</b>','Mặc dù','S + V','<i>Although the course is difficult, many students enjoy it.</i>'),('<b>even though</b>','Mặc dù, nhấn mạnh hơn','S + V','<i>Even though the course is difficult, many students enjoy it.</i>'),('<b>despite / in spite of</b>','Mặc dù / bất chấp','N hoặc V-ing','<i>Despite the difficulty of the course, many students enjoy it.</i>'),('<b>even if</b>','Ngay cả nếu - giả định','S + V','<i>Even if the course gets harder, I will continue studying.</i>')]
story += [table(['Cụm','Nghĩa','Theo sau','Ví dụ'],links,[35*mm,35*mm,30*mm,72*mm],ORANGE),Spacer(1,4*mm),box('Ba lỗi rất hay gặp','<b>Although ..., but ...</b> ✗ → chỉ dùng một trong hai.<br/><b>Despite the course is difficult</b> ✗ → <i>Despite the difficulty...</i> hoặc <i>Although the course is...</i><br/><b>Even if</b> nói giả định; <b>even though</b> nói sự thật đã/đang có.',PEACH,ORANGE)]

story += [PageBreak(),P('7. Phrasal verbs & cụm động từ','H1VN'),P('Các cụm dưới đây tự nhiên trong bài viết. Tuy nhiên, khi cần giọng trang trọng hơn, có thể dùng từ tương đương ở cột cuối.')]
ph=[('carry out','thực hiện','<i>carry out a survey</i>','conduct'),('set up','thiết lập','<i>set up a mentoring programme</i>','establish'),('point out','chỉ ra','<i>point out problems</i>','identify / highlight'),('bring about','tạo ra','<i>bring about change</i>','cause / generate'),('phase out','loại bỏ dần','<i>phase out single-use plastic</i>','gradually eliminate'),('cut down on','cắt giảm','<i>cut down on food waste</i>','reduce'),('keep up with','theo kịp','<i>keep up with technology</i>','remain current with'),('fall behind','tụt lại','<i>fall behind in class</i>','fail to keep pace'),('make up for','bù đắp','<i>make up for lost contact</i>','compensate for'),('deal with','xử lý','<i>deal with online bullying</i>','address / handle')]
story += [table(['Cụm','Nghĩa','Cách dùng','Trang trọng hơn'],ph,[35*mm,35*mm,57*mm,45*mm],TEAL),Spacer(1,5*mm),box('Vị trí tân ngữ','<i>carry out the survey</i> / <i>carry the survey out</i>; với đại từ: <b>carry it out</b>. Nhưng viết <b>cut down on it</b>, <b>keep up with it</b> vì tân ngữ đứng sau toàn bộ cụm.',MINT,TEAL)]

story += [PageBreak(),P('8. Cấu trúc viết đoạn thân bài','H1VN')]
body=[('Nguyên nhân','because + S + V / because of + N','<i>Students work because they need money.</i>'),('Tác động','lead to / result in + N hoặc V-ing','<i>Long hours can lead to stress.</i>'),('Cách thực hiện','by + V-ing','<i>Students improve by reviewing mistakes.</i>'),('Mục đích','to / in order to + V','<i>Universities offer internships to build experience.</i>'),('Bị động','be + V3','<i>Students should be given clear guidelines.</i>'),('Song song','V, V, and V','<i>Internships build skills, increase confidence, and create contacts.</i>'),('Hòa hợp chủ-vị','Chủ ngữ chính quyết định động từ','<i>One of the main advantages is flexibility.</i>')]
story += [table(['Chức năng','Cấu trúc','Ví dụ'],body,[37*mm,58*mm,77*mm],BLUE),Spacer(1,5*mm),P('Đoạn mẫu phân tích','H2VN'),box('','<i>Although AI can save time, students should check its answers before using them in an essay. AI tools can produce statements that sound correct, even when the information is inaccurate. If students compare an AI-generated answer with their course materials, they may notice these errors before submitting their work. This habit helps them use AI more responsibly.</i><br/><br/><b>Bản đồ cấu trúc:</b> Although = thừa nhận lợi ích • that = mô tả statements • if + may = cách giảm rủi ro.',SKY,BLUE)]

story += [PageBreak(),P('9. Nâng cấp câu văn học thuật','H1VN')]
story += bullets(['Tránh tuyệt đối hóa: dùng <b>may, can, tends to, in many cases</b> khi kết quả không đúng với mọi người.',
'Dùng chủ ngữ rõ: thay <i>This is good</i> bằng <i>This policy can improve access to education.</i>',
'Mỗi câu nên làm một nhiệm vụ: nêu ý, giải thích, ví dụ hoặc kết quả.',
'Ưu tiên động từ chính xác: <i>improve access, reduce costs, address a problem, develop skills</i>.',
'Không lạm dụng phrasal verbs; chọn từ trang trọng khi ngữ cảnh yêu cầu.'])
story += [P('Khung đoạn 4 câu','H2VN'),table(['Vai trò','Khung gợi ý'],[
('1. Topic sentence','<i>One major benefit of X is...</i>'),('2. Explanation','<i>This is because...</i>'),('3. Example','<i>For example,...</i>'),('4. Result / link','<i>Therefore, X can/may...</i>')],[48*mm,124*mm],PURPLE),Spacer(1,7*mm),P('Checklist 60 giây trước khi nộp','H2VN')]
story += bullets(['Sau modal verb đã dùng V nguyên mẫu chưa?', 'Mốc thời gian có khớp với thì không?', 'Although có đi cùng but sai cấu trúc không?', 'Despite có theo sau bằng danh từ/V-ing không?', 'Danh từ đếm được dùng fewer; không đếm được dùng less?', 'Các động từ trong danh sách có song song không?', 'Mỗi đại từ it/they/this có đối tượng tham chiếu rõ không?'])

story += [PageBreak(),P('10. Tự kiểm tra nhanh','H1VN'),P('Chọn hoặc sửa đáp án. Làm trước, sau đó xem đáp án ở cuối trang.')]
qs=['1. AI can (help / helps) students generate ideas.','2. Although online learning is flexible, but it can feel isolating. (Sửa câu)','3. Despite (the high cost / the course is expensive), many students enrol.','4. If public transport were cheaper, more people (will / would) use it.','5. Remote workers may attend (fewer / less) meetings.','6. Viết lại với bị động: Schools should give students clear guidelines.','7. Chọn: Even if / Even though the policy has already reduced waste, it remains unpopular.','8. Điền cụm: Schools can ______ a survey to understand students’ needs.']
story += bullets(qs)+[Spacer(1,8*mm),box('Đáp án','1. help. 2. Bỏ <i>but</i>: <i>Although online learning is flexible, it can feel isolating.</i> 3. the high cost. 4. would. 5. fewer. 6. <i>Students should be given clear guidelines.</i> 7. Even though. 8. carry out.',MINT,TEAL),Spacer(1,10*mm),HRFlowable(width='100%',color=LINE),Spacer(1,4*mm),P('<b>Gợi ý học:</b> Mỗi ngày chọn 2 cấu trúc và viết 3 câu theo chủ đề quen thuộc. Sau một tuần, dùng checklist để sửa lại 1 đoạn văn cũ.','Quote')]

doc=SimpleDocTemplate(str(OUT),pagesize=A4,rightMargin=19*mm,leftMargin=19*mm,topMargin=18*mm,bottomMargin=19*mm,title='Ngữ pháp trọng tâm cho ENW Writing',author='OpenAI Codex')
doc.build(story,canvasmaker=NumberedCanvas)
print(OUT.resolve())
