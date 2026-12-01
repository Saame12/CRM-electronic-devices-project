const mysql = require('mysql2/promise');
const { connectionOptions, databaseName } = require('./setup-database');
const Interests = require('../customer-interests');
async function main() {
  const c = await mysql.createConnection({
    ...connectionOptions(),
    database: databaseName(),
    multipleStatements: false
  });
  try {
    await require('../birth-date-schema').ensureSchema(c);
    await Interests.ensureSchema(c);
    await require('../survey-enrollment').ensureSchema(c);
    await require('../survey-audience').ensureSchema(c);
    await require('../survey-expiry').ensureSchema(c);
    await require('../survey-lifecycle').ensureSchema(c);
    await require('../feedback-service').ensureSchema(c);
    await require('../customer-retention').ensureSchema(c);
    await require('../customer-need').ensureSchema(c);
    console.log(
<<<<<<< HEAD
      'Đã kiểm tra sở thích, cấu hình nhận khách mới và phạm vi khảo sát; giữ nguyên các bản ghi nghiệp vụ.'
=======
      'Đã cập nhật cấu trúc CRM, chuẩn hóa loại phản hồi và lưu câu trả lời cũ vào lịch sử trao đổi.'
>>>>>>> fc8e87c (Last push before Close the Project)
    );
  } finally {
    await c.end();
  }
}
if (require.main === module)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
