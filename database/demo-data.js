/* Synthetic, reproducible business fixtures. No real customer information is exported.
 * Dates are relative to installation; data is inserted into MySQL, never used as a UI fallback.
 */
const { randomUUID } = require('node:crypto');
const catalog = require('./catalog');
const definitions = require('./real-surveys');
const DATASET = 'backline-demo-v2';
const Domain = require('../crm-domain');
const credentials = [
  { role: 'ADMIN', email: 'admin@backline.vn', password: 'Admin@123' },
  { role: 'MANAGER', email: 'manager@demo.vn', password: 'Manager@123' },
  { role: 'CUSTOMER', email: 'khach@demo.vn', password: '123456' }
];
const dateAt = (now, offset) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).format(new Date(now.getTime() + offset * 86400000));
function buildDemo(now = new Date(), uuid = randomUUID, { completeCustomers = false } = {}) {
  const users = [];
  const staff = [
    ['ADMIN', 'Quản trị viên Demo', 'admin@backline.vn', '0900000000'],
    ['MANAGER', 'Quản lý Demo', 'manager@demo.vn', '0900000001'],
    ['MANAGER', 'Quản lý hỗ trợ Demo', 'manager2@demo.vn', '0900000002']
  ];
  for (const [role, name, email, phone] of staff)
    users.push({
      id: uuid(),
      role,
      full_name: name,
      email,
      phone,
      password: role === 'ADMIN' ? 'Admin@123' : 'Manager@123',
      account_status: 'ACTIVE',
      address: 'Văn phòng demo',
      birth_date: '1990-01-15',
      gender: 'Khác',
      need: 'Chưa xác định',
      created_at: dateAt(now, -200)
    });
  const names = [
    'Nguyễn Minh Anh',
    'Trần Hoàng Nam',
    'Lê Thu Hà',
    'Phạm Gia Huy',
    'Võ Ngọc Lan',
    'Đặng Quốc Bảo',
    'Bùi Thanh Mai',
    'Đỗ Đức Minh',
    'Hồ Bảo Ngọc',
    'Ngô Tuấn Kiệt',
    'Dương Thảo Vy',
    'Đinh Văn An',
    'Phan Nhật Huy',
    'Trịnh Ngọc Ánh',
    'Nguyễn Hải Đăng',
    'Trần Minh Châu',
    'Vũ Thảo Nguyên',
    'Lâm Gia Bảo'
  ];
  const asOf = dateAt(now, 0).slice(0, 10);
  const birthAt = (age, delta = 0) => {
    const d = new Date(asOf + 'T12:00:00Z'),
      month = d.getUTCMonth();
    d.setUTCFullYear(d.getUTCFullYear() - age);
    if (d.getUTCMonth() !== month) d.setUTCDate(0);
    d.setUTCDate(d.getUTCDate() + delta);
    return d.toISOString().slice(0, 10);
  };
  const customerSpecs = [
      { birth: birthAt(18), interests: ['gaming', 'programming'] },
      { birth: birthAt(15, 1), interests: ['gaming', 'design'] },
      { birth: birthAt(15), interests: ['design', 'learning'] },
      { birth: birthAt(16), interests: ['design', 'office'] },
      { birth: birthAt(17), interests: ['gaming', 'design'] },
      { birth: birthAt(20), interests: ['gaming', 'learning'] },
      { birth: birthAt(21, 1), interests: ['design', 'office'] },
      { birth: birthAt(21), interests: ['gaming', 'programming'] },
      { birth: birthAt(25), interests: ['design', 'office'] },
      { birth: birthAt(35), interests: ['office', 'learning'] },
      { birth: birthAt(19), interests: ['gaming', 'design'] },
      { birth: birthAt(27), interests: ['learning', 'other'] },
      { birth: birthAt(16), interests: ['learning', 'office'] },
      { birth: birthAt(19), interests: ['gaming', 'office'] },
      { birth: birthAt(45), interests: ['other'] },
      { birth: birthAt(52), interests: ['office'] },
      { birth: null, interests: [] },
      { birth: birthAt(24), interests: ['design', 'programming'] }
    ],
    needs = Domain.needs;
  for (let i = 0; i < names.length; i++) {
    const spec = customerSpecs[i],
      birth = spec.birth || (completeCustomers ? birthAt(22) : null);
    users.push({
      id: uuid(),
      role: 'CUSTOMER',
      full_name: names[i] + ' (Demo)',
      email: i ? 'khach' + (i + 1) + '@demo.vn' : 'khach@demo.vn',
      phone: '09100000' + String(i + 1).padStart(2, '0'),
      password: '123456',
      account_status: completeCustomers || i !== 10 ? 'ACTIVE' : 'LOCKED',
      address:
        !completeCustomers && i === 11
          ? ''
          : 'Địa chỉ giả lập ' + (i + 1) + ', khu dân cư Demo, TP.HCM',
      birth_date: birth,
      interests:
        completeCustomers && !spec.interests.length ? ['learning', 'office'] : spec.interests,
      gender: ['Nữ', 'Nam', 'Khác'][i % 3],
      need: completeCustomers ? needs[i % 3] : i === 11 ? 'Chưa xác định' : needs[i % 4],
      ...(completeCustomers ? { need_confirmed: true } : {}),
      created_at: dateAt(now, i === 17 ? -1 : -170 + i * 6)
    });
  }
  // The primary demo customer can immediately use surveys without the profile-completion gate.
  users[3].phone = '0901234567';
  users[3].need = 'Gaming';
  const customers = users.filter((u) => u.role === 'CUSTOMER'),
    active = customers.filter((u) => u.account_status === 'ACTIVE');
  const customerInterests = customers.flatMap((u) =>
    u.interests.map((interest_id) => ({ customer_id: u.id, interest_id }))
  );
  const products = catalog.map((name) => ({
    id: uuid(),
    name,
    category: name.startsWith('PC') ? 'PC' : 'Laptop'
  }));
  const feedback = [];
<<<<<<< HEAD
  const types = ['Góp ý', 'Khen ngợi', 'Báo lỗi / Khiếu nại', 'Câu hỏi'];
=======
  const { feedbackTypes: types, qualityFeedback } = require('../crm-domain');
>>>>>>> fc8e87c (Last push before Close the Project)
  const bodies = [
    'Tôi mong cửa hàng bổ sung hướng dẫn chọn cấu hình và so sánh sản phẩm rõ hơn.',
    'Sản phẩm hoạt động ổn định, nhân viên tư vấn nhiệt tình và giao hàng đúng hẹn.',
    'Máy có hiện tượng nóng khi chạy tác vụ nặng, mong cửa hàng kiểm tra và hướng dẫn xử lý.',
    'Tôi muốn được tư vấn nâng cấp RAM và thời hạn bảo hành của sản phẩm này.'
  ];
  for (let i = 0; i < 54; i++) {
    const status = ['NEW', 'NEW', 'RESOLVED'][i % 3],
      resolved = status === 'RESOLVED';
    const createdAt = [dateAt(now, -85 + i), customers[i % customers.length].created_at]
      .sort()
      .at(-1);
    const repliedAt = [
      dateAt(new Date(createdAt.replace(' ', 'T') + '+07:00'), 2),
      dateAt(now, 0)
    ].sort()[0];
    feedback.push({
      id: uuid(),
      customer_id: customers[i % customers.length].id,
      product_id: products[i % products.length].id,
<<<<<<< HEAD
      feedback_type: types[i % 4],
      rating: [5, 4, 3, 2, 1][i % 5],
=======
      feedback_type: types[i % types.length],
      rating: types[i % types.length] === qualityFeedback ? [5, 4, 3, 2, 1][i % 5] : null,
>>>>>>> fc8e87c (Last push before Close the Project)
      title: [
        'Đề xuất cải thiện',
        'Đánh giá trải nghiệm',
        'Cần hỗ trợ kỹ thuật',
        'Tư vấn nâng cấp'
      ][i % 4],
      body: bodies[i % 4] + ' [Dữ liệu demo]',
      status,
      reply_content: resolved
        ? 'Cửa hàng đã tiếp nhận và hỗ trợ khách hàng hoàn tất. [Demo]'
        : null,
      replied_by: resolved ? users[1].id : null,
      replied_at: resolved ? repliedAt : null,
      is_hidden: resolved && i % 4 === 2,
      hidden_at: resolved && i % 4 === 2 ? repliedAt : null,
      created_at: createdAt
    });
  }
  const specs = [
    {
      ...definitions[0],
      status: 'OPEN',
      created: -15,
      due: 30,
      respondents: [],
      scope: { mode: 'ALL' }
    },
    {
      ...definitions[1],
      status: 'OPEN',
      created: -40,
      due: 45,
      respondents: [0, 2, 3, 4],
      scope: { mode: 'ALL' }
    },
    {
      ...definitions[2],
      scope: { mode: 'ALL' },
      hidden: true,
      status: 'CLOSED',
      created: -70,
      due: -7,
      respondents: [0, 1, 2, 3, 4, 5, 6, 7]
    },
    {
      title: 'Khảo sát ý tưởng ưu đãi thành viên',
      scope: {
        mode: 'FILTER',
        filters: { interests: ['gaming', 'design'], minAge: 15, maxAge: 20 }
      },
      description: 'Bản nháp để thử chỉnh sửa toàn bộ câu hỏi trước khi gửi.',
      status: 'DRAFT',
      created: -2,
      due: null,
      respondents: [],
      questions: [
        {
          type: 'MULTI',
          text: 'Bạn mong muốn ưu đãi nào?',
          required: true,
          options: ['Giảm giá linh kiện', 'Vệ sinh máy miễn phí', 'Tặng phụ kiện']
        },
        { type: 'TEXT', text: 'Ý tưởng khác của bạn?', required: false }
      ]
    },
    {
      title: 'Đánh giá trải nghiệm mua hàng tháng trước',
      scope: { mode: 'ALL' },
      description: 'Khảo sát đã hết hạn, dùng để xem mục quá hạn chưa trả lời.',
      status: 'OPEN',
      created: -35,
      due: -1,
      respondents: [1, 2, 3],
      questions: [
        {
          type: 'RATING',
          text: 'Bạn đánh giá trải nghiệm đặt hàng bao nhiêu sao?',
          required: true
        },
        { type: 'TEXT', text: 'Góp ý về quá trình mua hàng?', required: false }
      ]
    },
    {
      title: 'Khảo sát chương trình chăm sóc khách hàng',
      scope: { mode: 'SELECTED', customerIds: [customers[0].id, customers[2].id, customers[4].id] },
      description: 'Khảo sát đã đóng và chưa có câu trả lời để thử trạng thái dữ liệu rỗng.',
      status: 'CLOSED',
      created: -10,
      due: -2,
      respondents: [],
      questions: [
        {
          type: 'ONE',
          text: 'Bạn muốn nhận thông tin qua kênh nào?',
          required: true,
          options: ['Điện thoại', 'Email', 'Tại cửa hàng']
        }
      ]
    },
    {
      title: 'Khảo sát Gaming/Đồ họa 15–20 tuổi',
      description: 'Chỉ người đủ 15 đến hết 20 tuổi và có Gaming hoặc Đồ họa được nhận.',
      status: 'OPEN',
      created: -1,
      due: 20,
      respondents: [2, 4],
      scope: {
        mode: 'FILTER',
        filters: { interests: ['gaming', 'design'], minAge: 15, maxAge: 20 }
      },
      questions: [
        {
          type: 'MULTI',
          text: 'Bạn quan tâm trải nghiệm nào?',
          required: true,
          options: ['Chơi game', 'Thiết kế', 'Dựng video']
        },
        { type: 'TEXT', text: 'Góp ý thêm?', required: false }
      ]
    },
    {
      title: 'Khảo sát khách được chọn riêng',
      description: 'Chỉ ba khách đã chọn, không tự gửi khách mới hoặc khách khác.',
      status: 'OPEN',
      created: -6,
      due: 21,
      respondents: [5],
      scope: {
        mode: 'SELECTED',
        customerIds: [customers[0].id, customers[5].id, customers[13].id]
      },
      questions: [
        { type: 'RATING', text: 'Bạn đánh giá buổi tư vấn thế nào?', required: true },
        { type: 'TEXT', text: 'Cửa hàng nên cải thiện điều gì?', required: false }
      ]
    },
    {
      title: '[Bản nháp] Chưa thiết lập phạm vi',
      description: 'Thử nút mở bị chặn cho đến khi chọn phạm vi.',
      status: 'DRAFT',
      created: -1,
      due: null,
      respondents: [],
      questions: [{ type: 'TEXT', text: 'Bạn muốn chia sẻ điều gì?', required: false }]
    },
    {
      title: '[Bản nháp] Đã chọn Tất cả',
      description: 'Đã lưu phạm vi, có thể mở ngay từ danh sách.',
      status: 'DRAFT',
      created: -2,
      due: 30,
      respondents: [],
      scope: { mode: 'ALL' },
      questions: [{ type: 'RATING', text: 'Mức độ quan tâm của bạn?', required: true }]
    },
    {
      title: '[Bản nháp] Đã chọn từng khách',
      description: 'Mở lại form sẽ giữ đúng ba người đã chọn.',
      status: 'DRAFT',
      created: -2,
      due: 14,
      respondents: [],
      scope: {
        mode: 'SELECTED',
        customerIds: [customers[2].id, customers[4].id, customers[13].id]
      },
      questions: [
        {
          type: 'ONE',
          text: 'Bạn muốn nhận hỗ trợ qua kênh nào?',
          required: true,
          options: ['Email', 'Điện thoại']
        },
        { type: 'TEXT', text: 'Góp ý khác?', required: false }
      ]
    },
    {
      title: 'Khảo sát khách hàng 25–45 tuổi',
      description: 'Phiếu mới có phạm vi từ lúc tạo, chỉ gửi người đủ 25 đến hết 45 tuổi.',
      status: 'OPEN',
      created: -1,
      due: 15,
      respondents: [],
      scope: { mode: 'FILTER', filters: { minAge: 25, maxAge: 45 } },
      questions: [{ type: 'TEXT', text: 'Góp ý dịch vụ?', required: false }]
    }
  ];
  const surveys = [],
    questions = [],
    options = [],
    recipients = [],
    responses = [],
    details = [];
  for (let si = 0; si < specs.length; si++) {
    const spec = specs[si],
      scope = spec.scope ? require('../survey-audience').normalize(spec.scope) : null,
      s = {
        id: uuid(),
        title: spec.title,
        description: spec.description,
        status: spec.status,
        audience_config: scope ? JSON.stringify(scope) : null,
        accept_new_customers: spec.status === 'OPEN' && scope?.mode === 'ALL',
        is_hidden: Boolean(spec.hidden),
        hidden_at: spec.hidden ? dateAt(now, -1) : null,
        created_by: users[1].id,
        created_at: dateAt(now, spec.created),
        due_date: spec.due === null ? null : dateAt(now, spec.due).slice(0, 10)
      };
    surveys.push(s);
    const qs = spec.questions.map((definition, qi) => {
      const q = {
        id: uuid(),
        survey_id: s.id,
        question_text: definition.text,
        question_type: definition.type,
        is_required: !!definition.required,
        display_order: qi + 1
      };
      questions.push(q);
      const opts = (definition.options || []).map((text, oi) => ({
        id: uuid(),
        question_id: q.id,
        option_text: text,
        display_order: oi + 1
      }));
      options.push(...opts);
      return { ...q, options: opts };
    });
    const published = dateAt(now, spec.created + 1);
    let targets = [];
    if (s.status !== 'DRAFT') {
      targets =
        scope.mode === 'ALL'
          ? active
          : scope.mode === 'SELECTED'
            ? active.filter((u) => scope.customerIds.includes(u.id))
            : active.filter((u) => Domain.matches(u, scope.filters, published.slice(0, 10)));
      if (!(scope?.mode === 'ALL' && s.status === 'OPEN' && (!s.due_date || s.due_date >= asOf)))
        targets = targets.filter((u) => u.created_at <= published);
      for (const user of targets)
        recipients.push({
          survey_id: s.id,
          customer_id: user.id,
          sent_at: [published, user.created_at].sort().at(-1)
        });
    }
    for (const [position, index] of spec.respondents.entries()) {
      if (!targets.some((u) => u.id === customers[index].id))
        throw Error('Demo respondent outside recipient scope');
      const response = {
        id: uuid(),
        survey_id: s.id,
        customer_id: customers[index].id,
        submitted_at: [dateAt(now, Math.min(-1, spec.created + 3 + position)), published]
          .sort()
          .at(-1)
      };
      responses.push(response);
      for (const q of qs) {
        if (q.question_type === 'TEXT' && !q.is_required && (index + q.display_order) % 3 === 0)
          continue;
        const base = {
          response_id: response.id,
          question_id: q.id,
          option_id: null,
          text_answer: null,
          rating_value: null
        };
        if (q.question_type === 'RATING')
          details.push({ id: uuid(), ...base, rating_value: 3 + (index % 3) });
        else if (q.question_type === 'TEXT')
          details.push({
            id: uuid(),
            ...base,
            text_answer:
              [
                'Tư vấn rõ ràng, tôi hài lòng với trải nghiệm.',
                'Mong cửa hàng cải thiện thời gian hỗ trợ.',
                'Sẽ giới thiệu cửa hàng đến bạn bè.'
              ][index % 3] + ' [Demo]'
          });
        else {
          const chosen =
            q.question_type === 'MULTI'
              ? [q.options[index % q.options.length], q.options[(index + 1) % q.options.length]]
              : [q.options[index % q.options.length]];
          for (const option of chosen) details.push({ id: uuid(), ...base, option_id: option.id });
        }
      }
    }
  }
  const recovery = ['COMPLETED', 'REJECTED'].map((status, i) => ({
    id: uuid(),
    customer_id: customers[i].id,
    email: customers[i].email,
    status,
    reason: 'Lịch sử yêu cầu khôi phục mật khẩu giả lập để trình diễn.',
    verification_note: '[DEMO] Bản ghi lịch sử giả lập, không có mã khôi phục có thể sử dụng.',
    reviewed_by: users[0].id,
    reviewer_name: users[0].full_name,
    created_at: dateAt(now, -6 + i),
    expires_at: dateAt(now, -5 + i),
    reviewed_at: dateAt(now, -5 + i),
    completed_at: status === 'COMPLETED' ? dateAt(now, -4) : null,
    completion_seen: false
  }));
  return {
    users,
    customerInterests,
    products,
    feedback,
    surveys,
    questions,
    options,
    recipients,
    responses,
    details,
    recovery
  };
}
module.exports = { DATASET, credentials, buildDemo, dateAt };
