from pathlib import Path
from xml.sax.saxutils import escape
import re

base = Path(__file__).with_name('create_enw_guide.py')
exec(base.read_text(encoding='utf-8').split('story=[]')[0])
pdfmetrics.registerFontFamily('Arial', normal='Arial', bold='Arial-Bold', italic='Arial-Italic')
OUT = Path('output/pdf/ENW_Writing_100_Tu_Va_Cum_Tu.pdf')
source = Path(r'C:\Users\Lenovo LEGION 5\.codex\attachments\7f552d56-a8b7-47a9-840e-2d8a5bad5eca\Pasted text.txt').read_text(encoding='utf-8-sig')
source = source.replace('There is debate over whether [quan điểm A] or [quan điểm B].', 'Some argue that [quan điểm A], while others believe that [quan điểm B].')
source = source.replace('One way to address this problem is for [ai] to [làm gì].', '[Người hoặc tổ chức] could address this problem by [V-ing].')
source = source.replace('I view this trend negatively because', 'I consider this trend harmful because')
source = source.replace('một mặt nặng hơn', 'một mặt có tác động lớn hơn')
intro, forms = source.split('2. Form điền chỗ trống cho từng dạng')
forms, review = forms.split('3. Cách tự kiểm tra form trước khi viết')
sections = re.split(r'(?m)^([A-F]\. .+)$', forms)
styles['BodyVN'].fontSize = 10.5
styles['BodyVN'].leading = 15
styles['TableVN'].fontSize = 10
styles['TableVN'].leading = 12.5

def lines(block):
    return [s.strip() for s in block.splitlines() if s.strip()]

def paragraphs(block):
    return [P(escape(s)) for s in lines(block)]

def footer(c, doc):
    c.setStrokeColor(LINE)
    c.line(19*mm, 14*mm, 191*mm, 14*mm)
    c.setFont('Arial', 8)
    c.setFillColor(MUTED)
    c.drawString(19*mm, 9*mm, 'ENW WRITING  /  KHUNG BÀI LUẬN')
    c.drawRightString(191*mm, 9*mm, str(doc.page))

parts = lines(intro)
story = [P('ENW WRITING', 'H3VN'), P('Khung viết 6 dạng bài luận', 'H1VN'),
         P('Từ cách đọc đề đến câu mẫu điền chỗ trống cho từng dạng.'),
         Spacer(1, 8*mm), P('Khung chung dễ nhớ', 'H2VN'),
         table(['Phần', 'Viết gì?'], [tuple(map(escape, s.split('\t'))) for s in parts[2:6]], [34*mm, 138*mm]),
         Spacer(1, 6*mm), box(parts[6], escape(parts[7]), MINT, TEAL),
         Spacer(1, 3*mm), P(escape(parts[8])), Spacer(1, 6*mm),
         P('Tra nhanh theo dạng đề', 'H2VN')]
for i, title in enumerate(sections[1::2]):
    story.append(P(f'<b>Trang {2+i//2}</b> &nbsp; {escape(title)}'))

templates = [
    ['[Viết lại nhận định]. <b>In my view,</b> [lập trường] because [lý do 1] and [lý do 2].',
     '<b>To begin with,</b> [lý do 1]. <b>This is because</b> [giải thích]. <b>For example,</b> [ví dụ].',
     '<b>In addition,</b> [lý do 2]. [Giải thích]. <b>As a result,</b> [kết quả].',
     '<b>Overall,</b> I agree that [nhắc lại lập trường] because [lý do cốt lõi].'],
    ['Some argue that [A], <b>while</b> others believe that [B]. <b>In my view,</b> [lập trường].',
     '<b>On the one hand,</b> supporters of [A] argue that [lý do]. <b>For instance,</b> [ví dụ].',
     '<b>On the other hand,</b> supporters of [B] argue that [lý do]. [Giải thích]. <b>In my view,</b> [bên thuyết phục hơn và lý do].',
     '<b>All things considered,</b> I find [A hoặc B] more convincing because [lý do].'],
    ['[Viết lại xu hướng]. This trend can [lợi ích], <b>but</b> it can also [bất lợi].',
     'One advantage is that [lợi ích]. <b>For example,</b> [ai hưởng lợi và bằng cách nào].',
     '<b>However,</b> a drawback is that [bất lợi]. <b>As a result,</b> [hệ quả với nhóm bị ảnh hưởng].',
     '<b>Overall,</b> [xu hướng] offers [lợi ích] <b>while</b> also creating [bất lợi].'],
    ['[Viết lại vấn đề]. One major cause is [nguyên nhân]. [Ai] could address it <b>by</b> [V-ing].',
     'One major cause is [nguyên nhân]. <b>For instance,</b> [tình huống]. <b>As a result,</b> [vấn đề phát sinh].',
     '[Ai] could address this problem <b>by</b> [V-ing]. <b>For example,</b> [cách thực hiện]. This would [kết quả].',
     '<b>In conclusion,</b> [vấn đề] can be reduced <b>if</b> [ai thực hiện giải pháp gì].'],
    ['[Viết lại xu hướng]. <b>In my view,</b> this is a negative development because [tác hại 1] and [tác hại 2].',
     '<b>To begin with,</b> this trend can [tác hại 1]. <b>For instance,</b> [ví dụ].',
     '<b>In addition,</b> it may [tác hại 2]. [Giải thích]. <b>As a result,</b> [hệ quả].',
     '<b>On balance,</b> I consider this trend harmful because [tác động chính].'],
    ['[Viết lại tình huống]. People [hành động] mainly because [đáp án 1], <b>and</b> I believe [đáp án 2].',
     'One reason is that [đáp án 1]. <b>For example,</b> [ví dụ cụ thể].',
     '<b>In my view,</b> [đáp án 2]. <b>This is because</b> [giải thích]. <b>For instance,</b> [ví dụ].',
     '<b>Overall,</b> [tóm tắt đáp án 1], <b>and</b> [tóm tắt đáp án 2].'],
]
for i, (title, body) in enumerate(zip(sections[1::2], sections[2::2])):
    if i % 2 == 0:
        story.extend([PageBreak(), P('CÂU MẪU THEO DẠNG ĐỀ', 'H3VN')])
    accent, tint = [(BLUE,SKY), (TEAL,MINT), (PURPLE,LAV)][i//2]
    category, description = title.split(' — ', 1)
    story.extend([P(escape(category), 'H2VN'), P(escape(description))])
    items = lines(body)
    rows = list(zip(['Mở bài', 'Body 1', 'Body 2', 'Kết luận'], templates[i]))
    alternatives = [
        'Nêu quan điểm: <b>In my view</b> / <b>I take the view that …</b> · Bổ sung: <b>In addition</b> / <b>A further reason is that …</b>',
        'Giới thiệu quan điểm: <b>Supporters argue that …</b> / <b>Proponents maintain that …</b> · Đánh giá: <b>more convincing</b> / <b>more persuasive</b>',
        'Nêu lợi ích: <b>One benefit is that …</b> · Nêu mặt hạn chế: <b>A notable drawback is that …</b> · Cân nhắc: <b>On balance, …</b>',
        'Nguyên nhân: <b>A contributing factor is …</b> · Giải pháp: <b>address the problem</b> (xử lý vấn đề) / <b>mitigate its effects</b> (giảm nhẹ hệ quả)',
        'Tác động: <b>have a beneficial effect on …</b> / <b>have a detrimental effect on …</b> · Mức độ dè dặt: <b>may</b> / <b>is likely to</b> (có khả năng cao)',
        'Giải thích: <b>One explanation is that …</b> · Minh họa: <b>For instance, …</b> / <b>To illustrate this point, …</b>',
    ]
    additional = [
        '<b>A compelling reason is that …</b> = Một lý do thuyết phục là …',
        '<b>Admittedly, …</b> = Phải thừa nhận rằng … (trước khi nêu quan điểm của mình).',
        '<b>Offset the drawback</b> = Bù đắp mặt bất lợi.',
        '<b>Address the root cause</b> = Xử lý nguyên nhân gốc rễ.',
        '<b>In the long run, …</b> = Về lâu dài, …',
        '<b>This can be explained by + danh từ</b> = Điều này có thể được giải thích bởi …',
    ]
    rows.append(('Cách viết khác', alternatives[i] + '<br/>' + additional[i]))
    story.extend([table(['Phần', 'Cách triển khai và câu mẫu'], rows, [29*mm, 143*mm], accent),
                  Spacer(1, 3*mm),
                  box('Lưu ý khi áp dụng', '<br/><br/>'.join(map(escape, items[4:])), tint, accent),
                  Spacer(1, 4*mm)])

checks = lines(review)
story.extend([PageBreak(), P('TỰ KIỂM TRA', 'H3VN'),
              P('Ba dòng ghi nháp trước khi viết', 'H1VN'), P(escape(checks[0]))])
for n, entry in enumerate(checks[1:4], 1):
    question, detail = entry[3:].split('? ', 1)
    story.extend([box(f'{n}. {question}?', escape(detail), SKY, BLUE), Spacer(1, 5*mm)])
story.append(box('Một dòng để ghi nhớ', escape(checks[-1].split(': ',1)[1]), MINT, TEAL))
story.extend([Spacer(1, 7*mm), P('Từ nối theo chức năng: trang 6–7', 'H2VN')])

def phrase_table(title, rows, accent):
    return [P(title, 'H2VN'), table(['Chức năng', 'Cụm tiếng Anh và cách dùng'], rows, [38*mm, 134*mm], accent), Spacer(1, 5*mm)]

story.extend([PageBreak(), P('TỪ NỐI VÀ CỤM DIỄN ĐẠT', 'H3VN'), P('Mở bài và triển khai lập luận', 'H1VN')])
story += phrase_table('1. Mở bài', [
    ('Viết lại đề', '<b>More people are choosing to …</b> = Ngày càng nhiều người chọn …<br/><b>There is debate over whether …</b> = Có ý kiến khác nhau về việc liệu …'),
    ('Giới thiệu hai luồng ý kiến', '<b>Some argue that …, while others believe that …</b> = Một số người cho rằng …, trong khi những người khác tin rằng …'),
    ('Nêu lập trường', '<b>I agree that … / I disagree with the view that …</b> = Tôi đồng ý rằng … / Tôi không đồng ý với quan điểm cho rằng …<br/><b>In my view, … / From my perspective, …</b> = Theo quan điểm của tôi, …'),
], BLUE)
story += [box('Viết mở bài cụ thể', 'Có thể đi thẳng vào xu hướng: <i>More employees are choosing to work from home.</i> Những cụm như <i>It is universally accepted that …</i> hàm ý mọi người đều đồng tình. Chỉ dùng khi có căn cứ.', SKY, BLUE), Spacer(1, 5*mm)]
story += phrase_table('2. Thân bài: sắp xếp và liên kết ý', [
    ('Thứ tự lập luận', '<b>First, … / Second, …</b> = Thứ nhất, … / Thứ hai, …<br/><b>To begin with, …</b> = Trước hết, …'),
    ('Trình tự thời gian', '<b>Initially, … / Then, … / After that, …</b> = Ban đầu … / Tiếp đó … / Sau đó …'),
    ('Bổ sung / tương đồng', '<b>In addition, … / Moreover, …</b> = Ngoài ra … / Hơn nữa …<br/><b>Similarly, …</b> = Tương tự, …'),
    ('Đối lập / nhượng bộ', '<b>However, … / By contrast, …</b> = Tuy nhiên … / Trái lại …<br/><b>On the one hand, … On the other hand, …</b> = Một mặt … Mặt khác …'),
], TEAL)

story.extend([PageBreak(), P('TỪ NỐI VÀ CỤM DIỄN ĐẠT', 'H3VN'), P('Dẫn ví dụ, nêu kết quả và kết bài', 'H1VN')])
story += phrase_table('3. Thân bài: làm rõ ý', [
    ('Dẫn ví dụ', '<b>For example, … / For instance, …</b> = Ví dụ, …<br/><b>To illustrate this point, …</b> = Để minh họa cho ý này, …'),
    ('Liệt kê / nhấn mạnh', '<b>such as + danh từ</b> = chẳng hạn như …<br/><b>In particular, … / especially + cụm từ</b> = đặc biệt là …'),
    ('Dẫn bằng chứng', '<b>The findings suggest that …</b> = Kết quả nghiên cứu cho thấy có khả năng …<br/>Khi có nguồn, dùng <b>According to [nguồn], …</b> = Theo [nguồn], …'),
    ('Giải thích / hệ quả', '<b>This is because …</b> = Điều này là do …<br/><b>As a result, … / Therefore, …</b> = Do đó, … / Vì vậy, …'),
], PURPLE)
story += [box('Ví dụ và bằng chứng', '<i>Schools could offer support such as weekly tutoring.</i> Sau <b>such as</b> là ví dụ cụ thể. Khi dẫn bằng chứng, viết <b>as evidence</b> hoặc <b>a piece of evidence</b>. <i>Evidence</i> thường là danh từ không đếm được.', LAV, PURPLE), Spacer(1, 5*mm)]
story += phrase_table('4. Kết bài', [
    ('Tóm tắt / chốt ý', '<b>Overall, … / In conclusion, … / To sum up, …</b> = Nhìn chung … / Tóm lại …<br/><b>In general</b> thường dùng để khái quát, ví dụ <i>In general, students benefit from regular feedback.</i>'),
    ('Cân nhắc hai mặt', '<b>All things considered, … / On balance, …</b> = Sau khi cân nhắc mọi mặt … / Xét chung cả hai mặt …<br/><b>On balance, the benefits outweigh the drawbacks because …</b>'),
], BLUE)
story += [box('Một câu kết cho dạng Outweigh', '<i>On balance, the benefits of remote work outweigh the drawbacks because the time saved on commuting can improve work–life balance.</i>', SKY, BLUE)]
story.extend([PageBreak(), P('TỪ VỰNG HỌC THUẬT', 'H3VN'),
              P('Chọn cụm từ theo ý muốn diễn đạt', 'H1VN'),
              P('Học theo cả cụm để biết từ nào đi với nhau. Chọn mức độ khẳng định phù hợp với lập luận.')])
story += phrase_table('Cụm thay thế theo ngữ cảnh', [
    ('help', '<b>enable someone to do something</b> = tạo điều kiện để ai làm gì.<br/><i>Flexible schedules enable students to balance work and study.</i>'),
    ('improve', '<b>enhance the quality of …</b> = nâng cao chất lượng; <b>expand access to …</b> = mở rộng khả năng tiếp cận.<br/><i>Online courses can expand access to education.</i>'),
    ('cause', '<b>lead to + danh từ</b> = dẫn đến; <b>contribute to + danh từ</b> = góp phần gây ra.<br/><i>Long commutes can contribute to stress.</i>'),
    ('reduce', '<b>lower costs</b> = giảm chi phí; <b>ease pressure</b> = giảm áp lực; <b>mitigate risks</b> = giảm thiểu rủi ro.<br/><i>Clear guidelines can mitigate privacy risks.</i>'),
    ('important', '<b>play a key role in + danh từ/V-ing</b> = đóng vai trò quan trọng trong …<br/><i>Feedback plays a key role in developing writing skills.</i>'),
    ('bad for', '<b>undermine + danh từ</b> = làm suy yếu dần; <b>have an adverse effect on …</b> = ảnh hưởng bất lợi đến …<br/><i>Excessive screen time may undermine concentration.</i>'),
], TEAL)
story += [box('Viết cụ thể hơn', '<i>Online learning is good for students.</i><br/>→ <i>Online learning can expand access to education for students who live far from campus.</i><br/>Câu sau nêu rõ lợi ích và nhóm được hưởng lợi.', MINT, TEAL)]
story.extend([PageBreak(), P('TỪ VỰNG HỌC THUẬT', 'H3VN'), P('Cụm từ theo chủ đề thường gặp', 'H1VN')])
story += phrase_table('Cụm từ, nghĩa và câu mẫu', [
    ('Giáo dục', '<b>bridge the gap between theory and practice</b> = thu hẹp khoảng cách giữa lý thuyết và thực hành.<br/><b>foster independent learning</b> = khuyến khích học tập tự chủ.<br/><i>Practical projects can bridge the gap between theory and practice.</i>'),
    ('Công nghệ', '<b>safeguard personal data</b> = bảo vệ dữ liệu cá nhân.<br/><b>rely heavily on automated tools</b> = phụ thuộc nhiều vào công cụ tự động.<br/><i>Clear privacy rules can help safeguard personal data.</i>'),
    ('Môi trường', '<b>curb carbon emissions</b> = kiềm chế lượng khí thải carbon.<br/><b>reduce reliance on private cars</b> = giảm sự phụ thuộc vào ô tô cá nhân.<br/><i>Better public transport may reduce reliance on private cars.</i>'),
    ('Việc làm', '<b>develop transferable skills</b> = phát triển kỹ năng dùng được trong nhiều công việc.<br/><b>improve employment prospects</b> = cải thiện triển vọng việc làm.<br/><i>Internships can help students develop transferable skills.</i>'),
    ('Sức khỏe', '<b>promote healthier habits</b> = khuyến khích thói quen lành mạnh hơn.<br/><b>reduce the risk of burnout</b> = giảm nguy cơ kiệt sức.<br/><i>Reasonable workloads can reduce the risk of burnout.</i>'),
    ('Xã hội', '<b>widen social inequalities</b> = làm gia tăng bất bình đẳng xã hội.<br/><b>remove barriers to participation</b> = gỡ bỏ rào cản tham gia.<br/><i>Lower course fees can remove financial barriers to participation.</i>'),
], PURPLE)
story += [box('Chọn mức độ khẳng định', '<b>may contribute to</b> = có thể góp phần gây ra. <b>is likely to lead to</b> = có khả năng cao sẽ dẫn đến. <b>necessarily leads to</b> = tất yếu dẫn đến. Chọn cụm phù hợp với bằng chứng bạn có.', LAV, PURPLE)]
bank = {
 'Giáo dục': 'acquire practical skills|tiếp thu kỹ năng thực hành;retain information|ghi nhớ kiến thức;improve academic performance|cải thiện kết quả học tập;provide constructive feedback|đưa ra phản hồi mang tính xây dựng;promote critical thinking|thúc đẩy tư duy phản biện;encourage active participation|khuyến khích tham gia tích cực;meet diverse learning needs|đáp ứng các nhu cầu học tập đa dạng;narrow achievement gaps|thu hẹp chênh lệch kết quả học tập;offer vocational training|cung cấp đào tạo nghề;make education more accessible|giúp việc tiếp cận giáo dục dễ hơn',
 'Công nghệ': 'automate routine tasks|tự động hóa công việc thường nhật;streamline workflows|đơn giản hóa quy trình làm việc;verify online information|xác minh thông tin trên mạng;combat misinformation|chống thông tin sai lệch;protect user privacy|bảo vệ quyền riêng tư của người dùng;close the digital divide|thu hẹp khoảng cách số;improve digital literacy|nâng cao kỹ năng sử dụng công nghệ số;expose users to security risks|khiến người dùng đối mặt với rủi ro bảo mật;reinforce existing biases|củng cố các định kiến sẵn có;enable real-time collaboration|cho phép cộng tác theo thời gian thực',
 'Môi trường': 'conserve natural resources|bảo tồn tài nguyên thiên nhiên;cut greenhouse gas emissions|cắt giảm khí thải nhà kính;shift to renewable energy|chuyển sang năng lượng tái tạo;improve energy efficiency|nâng cao hiệu suất sử dụng năng lượng;prevent habitat loss|ngăn mất môi trường sống;restore degraded ecosystems|phục hồi hệ sinh thái suy thoái;phase out single-use plastics|loại bỏ dần nhựa dùng một lần;reduce food waste|giảm lãng phí thực phẩm;promote sustainable consumption|khuyến khích tiêu dùng bền vững;enforce environmental regulations|thực thi quy định về môi trường',
 'Việc làm': 'gain hands-on experience|tích lũy kinh nghiệm thực tế;adapt to changing job requirements|thích ứng với yêu cầu công việc thay đổi;retain skilled workers|giữ chân lao động có tay nghề;offer flexible working arrangements|cung cấp hình thức làm việc linh hoạt;maintain work–life balance|duy trì cân bằng công việc và cuộc sống;boost employee morale|nâng cao tinh thần nhân viên;improve job satisfaction|tăng mức độ hài lòng với công việc;create employment opportunities|tạo cơ hội việc làm;ensure fair compensation|bảo đảm đãi ngộ công bằng;cope with job insecurity|ứng phó với tình trạng việc làm bấp bênh',
 'Sức khỏe': 'adopt a balanced diet|áp dụng chế độ ăn cân bằng;engage in regular physical activity|vận động thể chất thường xuyên;improve access to healthcare|cải thiện khả năng tiếp cận dịch vụ y tế;raise awareness of mental health|nâng cao nhận thức về sức khỏe tinh thần;manage chronic conditions|kiểm soát các bệnh mạn tính;detect health problems early|phát hiện sớm vấn đề sức khỏe;reduce pressure on hospitals|giảm áp lực cho bệnh viện;build healthy sleep habits|xây dựng thói quen ngủ lành mạnh;cope with stress|ứng phó với căng thẳng;improve quality of life|nâng cao chất lượng cuộc sống',
 'Xã hội': 'strengthen social ties|củng cố các mối quan hệ xã hội;promote equal opportunities|thúc đẩy bình đẳng về cơ hội;challenge harmful stereotypes|phản biện các định kiến có hại;encourage civic participation|khuyến khích người dân tham gia đời sống cộng đồng;support vulnerable groups|hỗ trợ các nhóm dễ bị tổn thương;reduce social isolation|giảm tình trạng cô lập xã hội;foster a sense of belonging|nuôi dưỡng cảm giác thuộc về cộng đồng;preserve cultural heritage|bảo tồn di sản văn hóa;increase public awareness|nâng cao nhận thức cộng đồng;improve access to public services|cải thiện khả năng tiếp cận dịch vụ công',
 'Đô thị và giao thông': 'ease traffic congestion|giảm ùn tắc giao thông;shorten commuting times|rút ngắn thời gian đi lại;expand public transport networks|mở rộng mạng lưới giao thông công cộng;improve road safety|cải thiện an toàn đường bộ;invest in cycling infrastructure|đầu tư vào hạ tầng cho xe đạp;create pedestrian-friendly streets|tạo đường phố thuận tiện cho người đi bộ;increase housing affordability|giúp nhà ở dễ chi trả hơn;revitalise neglected neighbourhoods|hồi sinh các khu dân cư xuống cấp;preserve urban green spaces|bảo tồn không gian xanh đô thị;meet growing demand for housing|đáp ứng nhu cầu nhà ở ngày càng tăng',
 'Kinh tế và chính sách': 'stimulate economic growth|thúc đẩy tăng trưởng kinh tế;support small businesses|hỗ trợ doanh nghiệp nhỏ;attract investment|thu hút đầu tư;allocate public funds|phân bổ ngân sách công;reduce household expenses|giảm chi tiêu hộ gia đình;ease financial burdens|giảm gánh nặng tài chính;provide targeted subsidies|cung cấp trợ cấp cho đúng đối tượng;strengthen consumer protection|tăng cường bảo vệ người tiêu dùng;evaluate policy outcomes|đánh giá kết quả chính sách;balance costs and benefits|cân nhắc chi phí và lợi ích',
 'Lập luận và đánh giá': 'draw a distinction between A and B|phân biệt A với B;support a claim with evidence|dùng bằng chứng để củng cố nhận định;acknowledge a limitation|thừa nhận một hạn chế;challenge an assumption|chất vấn một giả định;offer a plausible explanation|đưa ra lời giải thích hợp lý;take context into account|tính đến bối cảnh;weigh the trade-offs|cân nhắc những điểm được và mất;draw a justified conclusion|rút ra kết luận có căn cứ;assess the long-term impact|đánh giá ảnh hưởng dài hạn;remain open to alternative explanations|cân nhắc những cách giải thích khác',
 'Nguyên nhân và giải pháp': 'stem from + danh từ|bắt nguồn từ;play a part in + V-ing|góp phần vào;be associated with + danh từ|có liên hệ với;make the problem worse|làm vấn đề trầm trọng hơn;prevent the problem from recurring|ngăn vấn đề tái diễn;prioritise preventive measures|ưu tiên các biện pháp phòng ngừa;implement practical measures|triển khai biện pháp thiết thực;address underlying factors|xử lý các yếu tố sâu xa;monitor progress over time|theo dõi tiến triển theo thời gian;reduce unintended consequences|giảm hệ quả ngoài dự kiến',
}
examples = [
 'Regular feedback can narrow achievement gaps.', 'Schools can improve digital literacy by teaching students to verify online information.',
 'Cities can cut greenhouse gas emissions by investing in clean energy.', 'Flexible schedules may improve job satisfaction.',
 'Early diagnosis can reduce pressure on hospitals in the long run.', 'Community activities can foster a sense of belonging.',
 'More frequent buses could shorten commuting times.', 'Targeted subsidies can ease financial burdens for low-income households.',
 'A strong essay acknowledges a limitation and explains why it matters.', 'Schools should address underlying factors to prevent the problem from recurring.',
]
count = 0
for index, (topic, entries) in enumerate(bank.items()):
    if index % 2 == 0:
        story.extend([PageBreak(), P('100 TỪ VÀ CỤM TỪ CHO ENW WRITING', 'H3VN')])
    rows = []
    for entry in entries.split(';'):
        phrase, meaning = entry.split('|')
        count += 1
        rows.append((str(count), '<b>' + escape(phrase) + '</b>', escape(meaning)))
    accent = [BLUE, TEAL, PURPLE][(index//2)%3]
    story += [P(topic, 'H2VN'), table(['STT', 'Từ hoặc cụm từ', 'Nghĩa tiếng Việt'], rows,
              [12*mm, 82*mm, 78*mm], accent), Spacer(1, 2*mm), P('Ví dụ: <i>' + examples[index] + '</i>')]
assert count == 100
doc = SimpleDocTemplate(str(OUT), pagesize=A4, rightMargin=19*mm, leftMargin=19*mm,
                        topMargin=16*mm, bottomMargin=20*mm, title='ENW Writing | Khung viết 6 dạng bài luận')
doc.build(story, onFirstPage=footer, onLaterPages=footer)
