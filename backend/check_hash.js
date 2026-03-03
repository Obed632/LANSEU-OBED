const bcrypt = require('bcryptjs');
const hash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
bcrypt.compare('password', hash, (err, res) => {
    if (res) {
        console.log('✅ Matches "password"');
    } else {
        console.log('❌ Does not match "password"');
        bcrypt.compare('admin123', hash, (err2, res2) => {
            if (res2) console.log('✅ Matches "admin123"');
            else console.log('❌ Does not match "admin123" either');
        });
    }
});
