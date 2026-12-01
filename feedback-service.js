const V = require('./crm-validation');
<<<<<<< HEAD
const { transaction } = require('./survey-service');
const types = ['Góp ý', 'Khen ngợi', 'Báo lỗi / Khiếu nại', 'Câu hỏi'];
async function ensureSchema(db) {
  const [columns] = await db.query(
    "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='feedback' AND COLUMN_NAME='revision'"
  );
  if (!columns.length)
    await db.query('ALTER TABLE feedback ADD COLUMN revision INT NOT NULL DEFAULT 0');
  await db.query(
    "UPDATE feedback SET status=CASE WHEN TRIM(COALESCE(reply_content,''))='' THEN 'NEW' ELSE 'RESOLVED' END WHERE status='IN_PROGRESS' OR (status='RESOLVED' AND TRIM(COALESCE(reply_content,''))='') OR (status='NEW' AND TRIM(COALESCE(reply_content,''))<>'')"
  );
  const [status] = await db.query(
    "SELECT COLUMN_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='feedback' AND COLUMN_NAME='status'"
  );
  if (status.some((c) => c.COLUMN_TYPE.includes('IN_PROGRESS')))
    await db.query(
      "ALTER TABLE feedback MODIFY status ENUM('NEW','RESOLVED') NOT NULL DEFAULT 'NEW'"
    );
=======
const Domain = require('./crm-domain');
const { transaction } = require('./survey-service');
async function ensureSchema(db) {
  const [columns] = await db.query(
    "SELECT COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='feedback'"
  );
  if (!columns.some((c) => c.COLUMN_NAME === 'revision'))
    await db.query('ALTER TABLE feedback ADD COLUMN revision INT NOT NULL DEFAULT 0');
  if (columns.some((c) => c.COLUMN_NAME === 'status' && c.COLUMN_TYPE.includes('IN_PROGRESS'))) {
    await db.query(
      "UPDATE feedback SET status=CASE WHEN TRIM(COALESCE(reply_content,''))='' THEN 'NEW' ELSE 'RESOLVED' END WHERE status='IN_PROGRESS' OR (status='RESOLVED' AND TRIM(COALESCE(reply_content,''))='') OR (status='NEW' AND TRIM(COALESCE(reply_content,''))<>'')"
    );
    await db.query(
      "ALTER TABLE feedback MODIFY status ENUM('NEW','RESOLVED') NOT NULL DEFAULT 'NEW'"
    );
  }
  if (columns.some((c) => c.COLUMN_NAME === 'feedback_type' && c.COLUMN_TYPE.startsWith('enum(')))
    await db.query('ALTER TABLE feedback MODIFY feedback_type VARCHAR(40) NOT NULL');
  if (columns.some((c) => c.COLUMN_NAME === 'rating' && c.IS_NULLABLE === 'NO'))
    await db.query('ALTER TABLE feedback MODIFY rating TINYINT NULL');
  await db.execute(
    "UPDATE feedback SET rating=CASE WHEN feedback_type IN ('Góp ý','Khen ngợi',?) THEN rating ELSE NULL END, feedback_type=CASE WHEN feedback_type IN ('Góp ý','Khen ngợi') THEN ? WHEN feedback_type='Báo lỗi / Khiếu nại' THEN ? ELSE feedback_type END, updated_at=updated_at WHERE feedback_type IN ('Góp ý','Khen ngợi','Báo lỗi / Khiếu nại') OR (feedback_type<>? AND rating IS NOT NULL)",
    [
      Domain.qualityFeedback,
      Domain.qualityFeedback,
      Domain.complaintFeedback,
      Domain.qualityFeedback
    ]
  );
  await db.query(`CREATE TABLE IF NOT EXISTS feedback_messages (
    feedback_id CHAR(36) NOT NULL,
    position INT NOT NULL,
    sender ENUM('CUSTOMER','MANAGER') NOT NULL,
    actor_id CHAR(36) NULL,
    body TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (feedback_id, position),
    FOREIGN KEY (feedback_id) REFERENCES feedback(id) ON DELETE CASCADE,
    FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
  ) ENGINE=InnoDB`);
  await db.query(`INSERT IGNORE INTO feedback_messages (feedback_id,position,sender,actor_id,body,created_at)
    SELECT f.id,1,'MANAGER',f.replied_by,f.reply_content,COALESCE(f.replied_at,f.updated_at)
    FROM feedback f WHERE TRIM(COALESCE(f.reply_content,''))<>''
      AND NOT EXISTS (SELECT 1 FROM feedback_messages m WHERE m.feedback_id=f.id)`);
>>>>>>> fc8e87c (Last push before Close the Project)
}
function value(body) {
  const title = String(body.title || '').trim(),
    text = String(body.body || '').trim();
<<<<<<< HEAD
  if (
    !types.includes(body.type) ||
    !Number.isInteger(body.rate) ||
    body.rate < 1 ||
    body.rate > 5 ||
    !text ||
    text.length > 5000 ||
    title.length > 80
  )
    V.fail('Sản phẩm, loại, đánh giá hoặc nội dung phản hồi không hợp lệ.');
  return { title, text };
=======
  if (!Domain.feedbackTypes.includes(body.type)) V.fail('Loại phản hồi không hợp lệ.');
  const rate = body.type === Domain.qualityFeedback ? body.rate : null;
  if (body.type === Domain.qualityFeedback && (!Number.isInteger(rate) || rate < 1 || rate > 5))
    V.fail('Vui lòng chọn từ 1 đến 5 sao cho đánh giá chất lượng.');
  if (!text || text.length > 5000 || title.length > 80)
    V.fail('Nội dung cần từ 1 đến 5.000 ký tự; tiêu đề tối đa 80 ký tự.');
  return { title, text, rate };
}
async function attachThreads(db, rows) {
  if (!rows.length) return;
  const threads = new Map(rows.map((row) => [row.id, (row.messages = [])]));
  const [messages] = await db.query(
    'SELECT feedback_id,sender,body,created_at FROM feedback_messages WHERE feedback_id IN (?) ORDER BY position',
    [[...threads.keys()]]
  );
  for (const { feedback_id, ...message } of messages) threads.get(feedback_id).push(message);
>>>>>>> fc8e87c (Last push before Close the Project)
}
async function edit(db, id, customer, body) {
  const v = value(body);
  return transaction(db, async (c) => {
    const [[f]] = await c.execute(
      'SELECT id,revision FROM feedback WHERE id=? AND customer_id=? FOR UPDATE',
      [id, customer]
    );
    if (!f) V.fail('Không tìm thấy phản hồi của bạn.', 404);
    if (body.revision !== f.revision)
      V.fail('Phản hồi đã thay đổi. Hãy tải lại trước khi chỉnh sửa.', 409);
    const [[product]] = await c.execute('SELECT id FROM products WHERE name=?', [body.prod]);
    if (!product) V.fail('Sản phẩm không hợp lệ.');
    await c.execute(
<<<<<<< HEAD
      "UPDATE feedback SET product_id=?,feedback_type=?,rating=?,title=?,body=?,status='NEW',reply_content=NULL,replied_by=NULL,replied_at=NULL,is_hidden=FALSE,hidden_at=NULL,revision=revision+1 WHERE id=?",
      [product.id, body.type, body.rate, v.title, v.text, id]
    );
  });
}
async function reply(db, id, actor, body) {
  const reply = String(body.reply || '').trim();
  if (!reply || reply.length > 5000) V.fail('Cần nhập câu trả lời từ 1 đến 5000 ký tự.');
  return transaction(db, async (c) => {
    const [[f]] = await c.execute(
      'SELECT f.revision,f.reply_content FROM feedback f JOIN users u ON u.id=f.customer_id WHERE f.id=? AND u.erased_at IS NULL FOR UPDATE',
      [id]
=======
      "UPDATE feedback SET product_id=?,feedback_type=?,rating=?,title=?,body=?,status='NEW',is_hidden=FALSE,hidden_at=NULL,revision=revision+1 WHERE id=?",
      [product.id, body.type, v.rate, v.title, v.text, id]
    );
  });
}
async function reply(db, id, actor, body, sender = 'MANAGER') {
  const reply = String(body.reply || '').trim();
  if (!reply || reply.length > 5000) V.fail('Cần nhập câu trả lời từ 1 đến 5000 ký tự.');
  return transaction(db, async (c) => {
    const customer = sender === 'CUSTOMER';
    const [[f]] = await c.execute(
      `SELECT f.revision,f.status,f.reply_content FROM feedback f JOIN users u ON u.id=f.customer_id WHERE f.id=? AND u.erased_at IS NULL${customer ? ' AND f.customer_id=?' : ''} FOR UPDATE`,
      customer ? [id, actor] : [id]
>>>>>>> fc8e87c (Last push before Close the Project)
    );
    if (!f) V.fail('Không tìm thấy phản hồi.', 404);
    if (body.revision !== f.revision)
      V.fail('Phản hồi hoặc câu trả lời đã thay đổi. Hãy tải lại trước khi lưu.', 409);
<<<<<<< HEAD
    if (body.editReply === true && !f.reply_content)
      V.fail('Chưa có câu trả lời để chỉnh sửa. Hãy tải lại phản hồi.', 409);
    if (f.reply_content && body.editReply !== true)
      V.fail('Phản hồi đã được trả lời. Hãy chọn Chỉnh sửa để cập nhật câu trả lời.', 409);
=======
    const [[last]] = await c.execute(
      'SELECT position,sender FROM feedback_messages WHERE feedback_id=? ORDER BY position DESC LIMIT 1 FOR UPDATE',
      [id]
    );
    const editing = !customer && body.editReply === true;
    if (customer && !f.reply_content)
      V.fail('Vui lòng chờ Quản lý trả lời trước khi gửi tiếp.', 409);
    if (editing && (f.status !== 'RESOLVED' || last?.sender !== 'MANAGER'))
      V.fail('Chỉ có thể sửa câu trả lời mới nhất của phản hồi đã giải quyết.', 409);
    if (!customer && !editing && f.status === 'RESOLVED')
      V.fail('Phản hồi đã được trả lời. Hãy chọn Chỉnh sửa để cập nhật câu trả lời.', 409);
    if (editing) {
      await c.execute('UPDATE feedback_messages SET body=? WHERE feedback_id=? AND position=?', [
        reply,
        id,
        last.position
      ]);
    } else {
      await c.execute(
        'INSERT INTO feedback_messages (feedback_id,position,sender,actor_id,body) VALUES (?,?,?,?,?)',
        [id, (last?.position || 0) + 1, sender, actor, reply]
      );
    }
    if (customer) {
      await c.execute(
        "UPDATE feedback SET status='NEW',is_hidden=FALSE,hidden_at=NULL,revision=revision+1 WHERE id=?",
        [id]
      );
      return;
    }
>>>>>>> fc8e87c (Last push before Close the Project)
    await c.execute(
      "UPDATE feedback SET reply_content=?,status='RESOLVED',replied_by=?,replied_at=NOW(),revision=revision+1 WHERE id=?",
      [reply, actor, id]
    );
  });
}
function register(app, db, auth, wrap) {
  const customer = (req, res, next) =>
    req.user.role === 'CUSTOMER'
      ? next()
      : res.status(403).json({ error: 'Chỉ dành cho khách hàng.' });
  app.patch(
    '/api/feedback/:id',
    auth,
    customer,
    wrap(async (req, res) => {
      await edit(db, req.params.id, req.user.id, req.body);
<<<<<<< HEAD
      res.json({ message: 'Đã sửa phản hồi. Câu trả lời cũ được xóa; phản hồi trở về Tiếp nhận.' });
=======
      res.json({ message: 'Đã sửa phản hồi và chuyển về Tiếp nhận.' });
>>>>>>> fc8e87c (Last push before Close the Project)
    })
  );
  app.delete(
    '/api/feedback/:id',
    auth,
    customer,
    wrap(async (req, res) => {
      const [r] = await db.execute('DELETE FROM feedback WHERE id=? AND customer_id=?', [
        req.params.id,
        req.user.id
      ]);
      if (!r.affectedRows) V.fail('Không tìm thấy phản hồi của bạn.', 404);
<<<<<<< HEAD
      res.json({ message: 'Đã xóa phản hồi và câu trả lời của Quản lý.' });
    })
  );
}
module.exports = { ensureSchema, value, edit, reply, register };
=======
      res.json({ message: 'Đã xóa phản hồi và lịch sử trao đổi.' });
    })
  );
  app.post(
    '/api/feedback/:id/messages',
    auth,
    customer,
    wrap(async (req, res) => {
      await reply(db, req.params.id, req.user.id, req.body, 'CUSTOMER');
      res.status(201).json({ message: 'Đã gửi tin nhắn. Phản hồi trở về Tiếp nhận.' });
    })
  );
}
module.exports = { ensureSchema, value, edit, reply, register, attachThreads };
>>>>>>> fc8e87c (Last push before Close the Project)
