const test = require('node:test'),
  assert = require('node:assert/strict');
const Retention = require('../customer-retention'),
  Feedback = require('../feedback-service');
<<<<<<< HEAD
function db(row) {
=======
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Surveys = require('../survey-service');
const V = require('../crm-validation');

function accountRoleRoute(rows) {
  const source = fs.readFileSync(path.join(__dirname, '..', 'server.mysql.js'), 'utf8');
  const begin = source.indexOf('async function lockAccountAdministration');
  const end = source.indexOf('app.delete(', begin);
  const calls = [];
  const connection = {
    beginTransaction: async () => calls.push('begin'),
    commit: async () => calls.push('commit'),
    rollback: async () => calls.push('rollback'),
    release() {},
    async execute(sql, values) {
      calls.push({ sql, values });
      if (sql.startsWith('SELECT')) return [rows.filter((row) => row.role === 'ADMIN' || row.id === values[0])];
      rows.find((row) => row.id === values[1]).role = values[0];
    }
  };
  let handler;
  const admin = Symbol('admin middleware'), auth = Symbol('auth middleware');
  vm.runInNewContext(source.slice(begin, end), {
    Surveys, V, auth, admin, wrap: (fn) => fn, db: { getConnection: async () => connection },
    app: {
      patch(route, authMiddleware, adminMiddleware, fn) {
        assert.equal(route, '/api/admin/accounts/:id/role');
        assert.equal(authMiddleware, auth);
        assert.equal(adminMiddleware, admin);
        handler = fn;
      }
    }
  });
  return {
    calls,
    change: (actor, target, role) => handler({ user: { id: actor }, params: { id: target }, body: { role } }, { json: (result) => result })
  };
}

test('Admin can promote and demote staff while invalidating previous sessions on actual changes', async () => {
  const rows = [
    { id: 'a', role: 'ADMIN', account_status: 'ACTIVE' },
    { id: 'm', role: 'MANAGER', account_status: 'ACTIVE' }
  ];
  const route = accountRoleRoute(rows);
  await route.change('a', 'm', 'ADMIN');
  assert.equal(rows[1].role, 'ADMIN');
  await route.change('a', 'a', 'MANAGER');
  assert.equal(rows[0].role, 'MANAGER');
  await route.change('m', 'a', 'MANAGER');
  const updates = route.calls.filter((call) => call.sql?.startsWith('UPDATE'));
  assert.equal(updates.length, 2);
  for (const update of updates) assert.match(update.sql, /auth_version=auth_version\+1/);
  await assert.rejects(route.change('a', 'm', 'MANAGER'), (error) => error.status === 403);
});

test('Role changes reject customers and protect the last active Admin even with a locked Admin', async () => {
  const route = accountRoleRoute([
    { id: 'a', role: 'ADMIN', account_status: 'ACTIVE' },
    { id: 'locked', role: 'ADMIN', account_status: 'LOCKED' },
    { id: 'c', role: 'CUSTOMER', account_status: 'ACTIVE' }
  ]);
  await assert.rejects(route.change('a', 'a', 'MANAGER'), (error) => error.status === 409);
  await assert.rejects(route.change('a', 'c', 'ADMIN'), (error) => error.status === 409);
  await assert.rejects(route.change('a', 'locked', 'CUSTOMER'), (error) => error.status === 400);
  await assert.rejects(route.change('a', 'missing', 'MANAGER'), (error) => error.status === 404);
  assert.ok(!route.calls.some((call) => call.sql?.startsWith('UPDATE')));
});
function db(row, lastMessage) {
>>>>>>> fc8e87c (Last push before Close the Project)
  const calls = [];
  const connection = {
    beginTransaction: async () => calls.push('begin'),
    commit: async () => calls.push('commit'),
    rollback: async () => calls.push('rollback'),
    release: () => calls.push('release'),
    execute: async (sql, args) => {
      calls.push({ sql, args });
<<<<<<< HEAD
=======
      if (sql.startsWith('SELECT position,sender')) return [[lastMessage].filter(Boolean)];
>>>>>>> fc8e87c (Last push before Close the Project)
      return sql.startsWith('SELECT') ? [[row].filter(Boolean)] : [{ affectedRows: 1 }];
    }
  };
  return { calls, getConnection: async () => connection };
}
test('Customer erasure requires an already locked account and makes no changes on rejection', async () => {
  const c = db({ id: 'c', email: 'private@example.invalid', account_status: 'ACTIVE' });
  await assert.rejects(
    Retention.erase(c, 'c'),
    (e) => e.status === 409 && e.message.includes('khóa')
  );
  assert.ok(c.calls.includes('rollback'));
  assert.ok(!c.calls.some((x) => x.sql && /^(DELETE|UPDATE)/.test(x.sql)));
});
test('Admin may erase an active customer directly while the operation still invalidates access', async () => {
  const c = db({ id: 'c', email: 'private@example.invalid', account_status: 'ACTIVE' });
  await Retention.erase(c, 'c', { requireLocked: false });
  assert.ok(c.calls.includes('commit'));
  assert.ok(c.calls.some(x => x.sql?.includes("account_status='LOCKED'") && x.sql.includes('auth_version=auth_version+1')));
});

test('Erasure removes login, contacts and recovery data while preserving analytics and business history', async () => {
  const c = db({ id: 'c', email: 'private@example.invalid', account_status: 'LOCKED' });
  await Retention.erase(c, 'c');
  const mutations = c.calls.filter((x) => x.sql && /^(DELETE|UPDATE)/.test(x.sql));
  assert.equal(mutations.length, 3);
  assert.ok(mutations[0].sql.includes('password_recovery_requests'));
  assert.ok(mutations[1].sql.includes('customer_recovery_codes'));
  const update = mutations[2].sql;
  for (const field of ['email=NULL', 'phone=NULL', 'password_hash=NULL', "address=''"])
    assert.ok(update.includes(field));
  for (const field of ['full_name=', 'birth_date=', 'gender=', 'need='])
    assert.ok(!update.includes(field));
  assert.ok(
    !mutations.some((x) => /DELETE FROM (feedback|survey_|customer_interests)/.test(x.sql))
  );
  assert.ok(c.calls.includes('commit'));
});
test('Manager reply is mandatory and changes status automatically once, with stale revisions rejected', async () => {
  await assert.rejects(
    Feedback.reply(db(null), 'f', 'm', { reply: '   ', status: 'RESOLVED' }),
    (e) => e.status === 400
  );
  const c = db({ revision: 2, reply_content: null });
  await Feedback.reply(c, 'f', 'm', { revision: 2, reply: 'Đã hỗ trợ.', status: 'NEW' });
  assert.ok(c.calls.some((x) => x.sql && x.sql.includes("status='RESOLVED'")));
  await assert.rejects(
    Feedback.reply(db({ revision: 2, reply_content: null }), 'f', 'm', {
      revision: 1,
      reply: 'Sai phiên bản'
    }),
    (e) => e.status === 409
  );
  await assert.rejects(
<<<<<<< HEAD
    Feedback.reply(db({ revision: 2, reply_content: 'Đã trả lời' }), 'f', 'm', {
=======
    Feedback.reply(db({ revision: 2, status: 'RESOLVED', reply_content: 'Đã trả lời' }), 'f', 'm', {
>>>>>>> fc8e87c (Last push before Close the Project)
      revision: 2,
      reply: 'Lần hai'
    }),
    (e) => e.status === 409
  );
});
test('Manager can explicitly edit an existing reply, preserving resolved state and rejecting stale or missing replies', async () => {
<<<<<<< HEAD
  const c = db({ revision: 2, reply_content: 'Câu trả lời cũ' });
  await Feedback.reply(c, 'f', 'm', { revision: 2, reply: 'Đã chỉnh sửa', editReply: true });
  const update = c.calls.find(x => x.sql?.startsWith('UPDATE'));
=======
  const c = db({ revision: 2, status: 'RESOLVED', reply_content: 'Câu trả lời cũ' }, { position: 2, sender: 'MANAGER' });
  await Feedback.reply(c, 'f', 'm', { revision: 2, reply: 'Đã chỉnh sửa', editReply: true });
  const update = c.calls.find(x => x.sql?.startsWith('UPDATE feedback SET'));
>>>>>>> fc8e87c (Last push before Close the Project)
  assert.equal(update.args[0], 'Đã chỉnh sửa');
  assert.ok(update.sql.includes("status='RESOLVED'"));
  assert.ok(update.sql.includes('revision=revision+1'));
  for (const row of [{ revision: 3, reply_content: 'Mới' }, { revision: 2, reply_content: null }])
    await assert.rejects(Feedback.reply(db(row), 'f', 'm', { revision: 2, reply: 'Sửa', editReply: true }), e => e.status === 409);
});

<<<<<<< HEAD
=======
test('Customer follow-up reopens and unhides the same feedback, and manager adds another reply', async () => {
  const parent = { revision: 1, status: 'RESOLVED', reply_content: 'Đã kiểm tra' };
  const customer = db(parent, { position: 1, sender: 'MANAGER' });
  await Feedback.reply(customer, 'f', 'c', { revision: 1, reply: 'Lỗi vẫn còn' }, 'CUSTOMER');
  const insert = customer.calls.find((call) => call.sql?.startsWith('INSERT INTO feedback_messages'));
  assert.deepEqual(insert.args, ['f', 2, 'CUSTOMER', 'c', 'Lỗi vẫn còn']);
  const lookup = customer.calls.find((call) => call.sql?.startsWith('SELECT f.revision'));
  assert.match(lookup.sql, /f.customer_id=\? FOR UPDATE/);
  assert.deepEqual(lookup.args, ['f', 'c']);
  const reopened = customer.calls.find((call) => call.sql?.startsWith('UPDATE feedback SET'));
  assert.match(reopened.sql, /status='NEW',is_hidden=FALSE/);
  assert.doesNotMatch(reopened.sql, /reply_content/);

  const manager = db({ ...parent, revision: 2, status: 'NEW' }, { position: 2, sender: 'CUSTOMER' });
  await Feedback.reply(manager, 'f', 'm', { revision: 2, reply: 'Đã xử lý tiếp' });
  assert.deepEqual(manager.calls.find((call) => call.sql?.startsWith('INSERT INTO feedback_messages')).args,
    ['f', 3, 'MANAGER', 'm', 'Đã xử lý tiếp']);
  assert.ok(manager.calls.some((call) => call.sql?.includes("status='RESOLVED'")));

  const unanswered = db({ revision: 0, status: 'NEW', reply_content: null });
  await assert.rejects(Feedback.reply(unanswered, 'f', 'c', { revision: 0, reply: 'Tiếp' }, 'CUSTOMER'),
    (error) => error.status === 409);
  assert.ok(unanswered.calls.includes('rollback'));
});

test('Only quality feedback requires and stores a rating', () => {
  const body = { title: '', body: 'Nội dung' };
  assert.equal(Feedback.value({ ...body, type: 'Đánh giá Chất lượng', rate: 4 }).rate, 4);
  assert.throws(() => Feedback.value({ ...body, type: 'Đánh giá Chất lượng' }), V.InputError);
  assert.equal(Feedback.value({ ...body, type: 'Khiếu nại / Báo lỗi', rate: 5 }).rate, null);
  assert.equal(Feedback.value({ ...body, type: 'Câu hỏi' }).rate, null);
});

>>>>>>> fc8e87c (Last push before Close the Project)
test('Legacy feedback statuses are normalized before narrowing the database enum to two states', async () => {
  const calls = [];
  await Feedback.ensureSchema({
    query: async (sql) => {
      calls.push(sql);
      return [
        sql.includes('COLUMN_TYPE')
<<<<<<< HEAD
          ? [{ COLUMN_TYPE: "enum('NEW','IN_PROGRESS','RESOLVED')" }]
          : [{ COLUMN_NAME: 'revision' }]
      ];
    }
=======
          ? [{ COLUMN_NAME: 'status', COLUMN_TYPE: "enum('NEW','IN_PROGRESS','RESOLVED')" },
             { COLUMN_NAME: 'revision' }, { COLUMN_NAME: 'rating', IS_NULLABLE: 'NO' },
             { COLUMN_NAME: 'feedback_type', COLUMN_TYPE: "enum('Góp ý','Câu hỏi')" }]
          : []
      ];
    },
    execute: async (sql) => calls.push(sql)
>>>>>>> fc8e87c (Last push before Close the Project)
  });
  const normalize = calls.findIndex((x) => x.startsWith('UPDATE feedback')),
    alter = calls.findIndex((x) => x.startsWith('ALTER TABLE feedback MODIFY status'));
  assert.ok(normalize >= 0 && alter > normalize);
  assert.ok(calls[alter].includes("ENUM('NEW','RESOLVED')"));
<<<<<<< HEAD
=======
  assert.ok(calls.some((sql) => sql.includes('MODIFY rating TINYINT NULL')));
  assert.ok(calls.some((sql) => sql.includes('INSERT IGNORE INTO feedback_messages') && sql.includes('NOT EXISTS')));
>>>>>>> fc8e87c (Last push before Close the Project)
});
